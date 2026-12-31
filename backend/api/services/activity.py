import datetime
import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from sqlalchemy.exc import DBAPIError

from common.interfaces import AbstractUow
from common.models import ActivityEvent, Episode
from common.models.enums import ActivityType, Visibility

logger = logging.getLogger(__name__)

# действия за один вечер — одно событие, а не десять подряд
SESSION = datetime.timedelta(hours=12)
# карточки этих событий сами показывают оценку
SHOW_RATING = (ActivityType.completed, ActivityType.reviewed)


class ActivityRecorder:
    """
    Записывает события ленты в транзакции самого действия.

    Лента — дополнение: если событие не записалось, действие всё равно сохраняется.
    """

    def __init__(self, uow: AbstractUow, actor_id: int):
        self.uow = uow
        self.events = uow.activity_events
        self.actor_id = actor_id

    async def watched(self, title_id: int, first: Episode, last: Episode) -> None:
        async with self._safely():
            recent = await self.events.find_recent(
                self.actor_id, [ActivityType.watched_episode], title_id, _session_start()
            )
            start = recent.payload["first"] if recent else _episode_ref(first)
            payload = {"first": start, "last": _episode_ref(last)}
            await self._save(recent, ActivityType.watched_episode, payload, title_id=title_id)

    async def unwatched(self, title_id: int, last: Episode | None) -> None:
        """Отметки сняты; last — последняя оставшаяся просмотренная серия."""
        async with self._safely():
            rank = last.rank if last else 0
            events = await self.events.find_many(
                actor_id=self.actor_id, title_id=title_id, type=ActivityType.watched_episode
            )
            for event in events:
                if event.payload["last"]["rank"] <= rank:
                    continue
                if last is None or event.payload["first"]["rank"] > rank:
                    await self.events.delete_one(event.id)
                else:
                    payload = event.payload | {"last": _episode_ref(last)}
                    await self.events.update_one(event.id, payload=payload)

    async def completed(self, title_id: int) -> None:
        async with self._safely():
            await self.events.delete_for_title(self.actor_id, title_id, [ActivityType.completed])
            await self.events.delete_for_title(
                self.actor_id, title_id, [ActivityType.rated], since=_session_start()
            )
            await self._save(None, ActivityType.completed, {}, title_id=title_id)

    async def rated(self, title_id: int) -> None:
        async with self._safely():
            # новая оценка заменяет прежнюю
            await self.events.delete_for_title(self.actor_id, title_id, [ActivityType.rated])
            shown = await self.events.find_recent(
                self.actor_id, SHOW_RATING, title_id, _session_start()
            )
            if shown is None:
                await self._save(None, ActivityType.rated, {}, title_id=title_id)

    async def reviewed(self, title_id: int, review_id: int, visibility: Visibility) -> None:
        """Рецензия сохранена. Правка нового события не создаёт."""
        if visibility == Visibility.private:
            return
        async with self._safely():
            if await self.events.count(
                actor_id=self.actor_id, type=ActivityType.reviewed, subject_id=review_id
            ):
                return
            await self.events.delete_for_title(
                self.actor_id, title_id, [ActivityType.rated], since=_session_start()
            )
            await self._save(
                None, ActivityType.reviewed, {}, title_id=title_id, subject_id=review_id
            )

    async def planned(self, title_id: int) -> None:
        async with self._safely():
            recent = await self.events.find_recent(
                self.actor_id, [ActivityType.planned], None, _session_start()
            )
            earlier = recent.payload["title_ids"] if recent else []
            title_ids = [title_id, *(id_ for id_ in earlier if id_ != title_id)]
            await self._save(recent, ActivityType.planned, {"title_ids": title_ids})

    async def removed(self, title_id: int) -> None:
        """Тайтл убран из библиотеки. Рецензия остаётся, и событие о ней тоже."""
        async with self._safely():
            await self.events.delete_for_title(
                self.actor_id,
                title_id,
                [ActivityType.watched_episode, ActivityType.completed, ActivityType.rated],
            )

    async def _save(
        self, recent: ActivityEvent | None, type_: ActivityType, payload: dict, **values: int
    ) -> None:
        """Дополнить недавнее событие и поднять его наверх ленты или создать новое."""
        if recent is None:
            await self.events.add_one(actor_id=self.actor_id, type=type_, payload=payload, **values)
            return
        now = datetime.datetime.now(datetime.UTC)
        await self.events.update_one(recent.id, payload=payload, created_at=now)

    @asynccontextmanager
    async def _safely(self) -> AsyncIterator[None]:
        try:
            async with self.uow.savepoint():
                yield
        except DBAPIError:
            logger.exception("activity: event of user %d not saved", self.actor_id)


def _session_start() -> datetime.datetime:
    return datetime.datetime.now(datetime.UTC) - SESSION


def _episode_ref(episode: Episode) -> dict:
    return {"season": episode.season, "number": episode.number, "rank": episode.rank}
