import datetime
from collections.abc import Callable

from exceptions import (
    EpisodeNotAiredError,
    EpisodeNotFoundError,
    NoEpisodeError,
    NotInLibraryError,
    TitleNotFoundError,
)
from schemas.library import LibraryItemOut

from common.interfaces import AbstractUow
from common.models import Episode, Title, UserTitle
from common.models.enums import FINISHED_STATUSES, LibraryStatus
from services.activity import ActivityRecorder


class LibraryService:
    """Изменение своей библиотеки."""

    def __init__(self, uow: Callable[[], AbstractUow]):
        self.uow = uow

    async def put(self, user_id: int, title_id: int, status: LibraryStatus) -> LibraryItemOut:
        """Добавить тайтл с этим статусом; у уже добавленного поменять только статус."""
        async with self.uow() as uow:
            if await uow.titles.find_one(id=title_id) is None:
                raise TitleNotFoundError
            added = await uow.user_titles.add_ignore_conflict(user_id, title_id)
            entry, title = await self._lock(uow, user_id, title_id)
            before = entry.status
            saved = await self._save(uow, entry, title, self._status_values(entry, status))

            activity = ActivityRecorder(uow, user_id)
            if added and status == LibraryStatus.planned:
                await activity.planned(title_id)
            if self._just_completed(before, saved):
                await activity.completed(title_id)
            return saved

    async def update(self, user_id: int, title_id: int, values: dict) -> LibraryItemOut:
        """Поменять статус, оценку или избранное. Отметки серий статус не трогает."""
        async with self.uow() as uow:
            entry, title = await self._lock(uow, user_id, title_id)
            if "status" in values:
                values = values | self._status_values(entry, values["status"])
            before, rating_before = entry.status, entry.rating
            saved = await self._save(uow, entry, title, values)

            activity = ActivityRecorder(uow, user_id)
            if self._just_completed(before, saved):
                await activity.completed(title_id)
            if saved.rating is not None and saved.rating != rating_before:
                await activity.rated(title_id)
            return saved

    async def remove(self, user_id: int, title_id: int) -> None:
        """Убрать тайтл из библиотеки вместе с отметками серий."""
        async with self.uow() as uow:
            await self._lock(uow, user_id, title_id)
            await uow.user_episodes.delete_many(user_id=user_id, title_id=title_id)
            await uow.user_titles.delete_many(user_id=user_id, title_id=title_id)
            await ActivityRecorder(uow, user_id).removed(title_id)

    async def mark_next_episode(self, user_id: int, title_id: int) -> LibraryItemOut:
        """
        Отметить следующую вышедшую серию.

        Последняя серия завершённого тайтла переводит его в «просмотрено», любая другая —
        в «смотрю».
        """
        async with self.uow() as uow:
            entry, title = await self._lock(uow, user_id, title_id)
            finished = title.status in FINISHED_STATUSES
            # у завершённых серия без даты — пробел в данных, у выходящих — ещё не вышла
            episode = await uow.episodes.next_aired(
                title_id, entry.progress_rank, include_undated=finished
            )
            if episode is None:
                raise NoEpisodeError

            await uow.user_episodes.add_one(
                user_id=user_id, episode_id=episode.id, title_id=title_id
            )
            status = await self._status_after(uow, title, episode.rank)
            before = entry.status
            saved = await self._save_progress(uow, entry, title, episode.rank, status)
            await self._record_watched(uow, user_id, before, saved, episode, episode)
            return saved

    async def mark_up_to(self, user_id: int, title_id: int, episode_id: int) -> LibraryItemOut:
        """
        Отметить серию и все вышедшие до неё. Тайтл не из библиотеки добавится.

        Статус меняется так же, как в mark_next_episode.
        """
        async with self.uow() as uow:
            episode = await self._episode(uow, title_id, episode_id)
            await uow.user_titles.add_ignore_conflict(user_id, title_id)
            entry, title = await self._lock(uow, user_id, title_id)
            if not self._is_aired(episode, title):
                raise EpisodeNotAiredError

            await uow.user_episodes.add_up_to(user_id, title_id, episode.rank)
            # с какой серии продолжили
            first = await uow.episodes.next_aired(
                title_id, entry.progress_rank, include_undated=True
            )
            advanced = episode.rank > entry.progress_rank
            rank = max(entry.progress_rank, episode.rank)
            status = await self._status_after(uow, title, rank)
            before = entry.status
            saved = await self._save_progress(uow, entry, title, rank, status)
            if advanced:
                await self._record_watched(uow, user_id, before, saved, first or episode, episode)
            return saved

    async def unmark_from(self, user_id: int, title_id: int, episode_id: int) -> LibraryItemOut:
        """Снять отметки с серии и всех после неё; «просмотрено» станет «смотрю»."""
        async with self.uow() as uow:
            episode = await self._episode(uow, title_id, episode_id)
            entry, title = await self._lock(uow, user_id, title_id)
            await uow.user_episodes.delete_from(user_id, title_id, episode.rank)
            return await self._save_unmarked(uow, entry, title)

    async def unmark_last_episode(self, user_id: int, title_id: int) -> LibraryItemOut:
        """Снять отметку с последней просмотренной серии; «просмотрено» станет «смотрю»."""
        async with self.uow() as uow:
            entry, title = await self._lock(uow, user_id, title_id)
            last = await uow.user_episodes.list_last(user_id, title_id, limit=1)
            if not last:
                raise NoEpisodeError

            await uow.user_episodes.delete_many(user_id=user_id, episode_id=last[0].id)
            return await self._save_unmarked(uow, entry, title)

    async def _lock(self, uow: AbstractUow, user_id: int, title_id: int) -> tuple[UserTitle, Title]:
        # блокировка строки: двойной клик по «+1» отметит две разные серии, а не упадёт
        row = await uow.user_titles.find_with_title_for_update(user_id, title_id)
        if row is None:
            raise NotInLibraryError
        return row

    @staticmethod
    async def _episode(uow: AbstractUow, title_id: int, episode_id: int) -> Episode:
        episode = await uow.episodes.find_one(id=episode_id, title_id=title_id)
        if episode is None:
            raise EpisodeNotFoundError
        return episode

    @staticmethod
    def _is_aired(episode: Episode, title: Title) -> bool:
        if episode.air_date is None:
            return title.status in FINISHED_STATUSES
        return episode.air_date <= datetime.datetime.now(datetime.UTC)

    @staticmethod
    async def _status_after(uow: AbstractUow, title: Title, rank: int) -> LibraryStatus:
        """Статус, когда просмотрено до серии rank."""
        if title.status in FINISHED_STATUSES and not await uow.episodes.exists_after(
            title.id, rank
        ):
            return LibraryStatus.completed
        return LibraryStatus.watching

    async def _save_unmarked(
        self, uow: AbstractUow, entry: UserTitle, title: Title
    ) -> LibraryItemOut:
        """Сохранить прогресс после снятия отметок."""
        last = await uow.user_episodes.list_last(entry.user_id, entry.title_id, limit=1)
        rank = last[0].rank if last else 0
        status = entry.status
        if status == LibraryStatus.completed:
            status = LibraryStatus.watching
        saved = await self._save_progress(uow, entry, title, rank, status)
        await ActivityRecorder(uow, entry.user_id).unwatched(
            entry.title_id, last[0] if last else None
        )
        return saved

    @staticmethod
    def _just_completed(before: LibraryStatus, saved: LibraryItemOut) -> bool:
        return saved.status == LibraryStatus.completed and before != LibraryStatus.completed

    async def _record_watched(
        self,
        uow: AbstractUow,
        user_id: int,
        before: LibraryStatus,
        saved: LibraryItemOut,
        first: Episode,
        last: Episode,
    ) -> None:
        """Событие ленты об отмеченных сериях; последняя серия — «досмотрено»."""
        activity = ActivityRecorder(uow, user_id)
        if self._just_completed(before, saved):
            await activity.completed(saved.title.id)
        else:
            await activity.watched(saved.title.id, first, last)

    async def _save_progress(
        self, uow: AbstractUow, entry: UserTitle, title: Title, rank: int, status: LibraryStatus
    ) -> LibraryItemOut:
        watched = await uow.user_episodes.count(user_id=entry.user_id, title_id=entry.title_id)
        values = {"episodes_watched": watched, "progress_rank": rank}
        return await self._save(uow, entry, title, values | self._status_values(entry, status))

    @staticmethod
    async def _save(
        uow: AbstractUow, entry: UserTitle, title: Title, values: dict
    ) -> LibraryItemOut:
        if values:
            entry = await uow.user_titles.update_entry(entry.user_id, entry.title_id, **values)
        return LibraryItemOut.from_entry(entry, title)

    @staticmethod
    def _status_values(entry: UserTitle, status: LibraryStatus) -> dict:
        """Новый статус вместе с датами начала и конца просмотра."""
        if status == entry.status:
            return {}
        now = datetime.datetime.now(datetime.UTC)
        started = status in (LibraryStatus.watching, LibraryStatus.completed)
        return {
            "status": status,
            "started_at": entry.started_at or (now if started else None),
            "finished_at": now if status == LibraryStatus.completed else None,
        }
