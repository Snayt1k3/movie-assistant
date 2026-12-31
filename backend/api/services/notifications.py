import datetime
from collections.abc import Callable

from schemas.library import TitleShort
from schemas.notification import NotificationOut, NotificationPage
from schemas.pagination import PageParams

from common.interfaces import AbstractUow
from common.models import Episode, Notification, Title


class NotificationService:
    def __init__(self, uow: Callable[[], AbstractUow]):
        self.uow = uow

    async def list(self, user_id: int, params: PageParams) -> NotificationPage:
        async with self.uow() as uow:
            rows = await uow.notifications.list_for_user(
                user_id, limit=params.limit + 1, offset=params.offset
            )
            unread = await uow.notifications.count(user_id=user_id, read_at=None)
            shown = rows[: params.limit]

            title_ids = list({row.payload["title_id"] for row in shown})
            titles = {t.id: t for t in await uow.titles.find_many(id__in=title_ids)}
            up_next = await uow.user_titles.list_up_next(
                user_id,
                new_since=datetime.datetime.now(datetime.UTC),
                limit=params.limit,
                title_ids=title_ids,
            )

        next_episodes = {row.title.id: row.episode for row in up_next}
        items = [
            _to_out(row, titles[title_id], next_episodes.get(title_id))
            for row in shown
            # тайтл могли удалить из каталога
            if (title_id := row.payload["title_id"]) in titles
        ]
        return NotificationPage(items=items, has_more=len(rows) > params.limit, unread=unread)

    async def unread(self, user_id: int) -> int:
        async with self.uow() as uow:
            return await uow.notifications.count(user_id=user_id, read_at=None)

    async def mark_read(self, user_id: int, up_to_id: int) -> int:
        """Отметить прочитанными всё по up_to_id включительно. Возвращает, сколько осталось."""
        async with self.uow() as uow:
            await uow.notifications.mark_read(user_id, up_to_id=up_to_id)
            return await uow.notifications.count(user_id=user_id, read_at=None)


def _to_out(row: Notification, title: Title, next_episode: Episode | None) -> NotificationOut:
    season = row.payload.get("season")
    first = row.payload.get("first")
    last = row.payload.get("last")
    is_next = (
        next_episode is not None
        and next_episode.season == season
        and first <= next_episode.number <= last
    )
    return NotificationOut(
        id=row.id,
        kind=row.kind,
        title=TitleShort.model_validate(title),
        date=row.payload["date"],
        season=season,
        first_episode=first,
        last_episode=last,
        next_episode=next_episode.number if is_next else None,
        is_read=row.read_at is not None,
    )
