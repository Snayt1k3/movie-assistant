import datetime
from collections.abc import Callable

from exceptions import NoEpisodeError, NotInLibraryError, TitleNotFoundError
from schemas.library import LibraryItemOut

from common.interfaces import AbstractUow
from common.models import Title, UserTitle
from common.models.enums import LibraryStatus, TitleStatus

# новых серий у таких тайтлов уже не будет
FINISHED = (TitleStatus.ended, TitleStatus.canceled)


class LibraryService:
    """Изменение своей библиотеки."""

    def __init__(self, uow: Callable[[], AbstractUow]):
        self.uow = uow

    async def put(self, user_id: int, title_id: int, status: LibraryStatus) -> LibraryItemOut:
        """Добавить тайтл с этим статусом; у уже добавленного поменять только статус."""
        async with self.uow() as uow:
            if await uow.titles.find_one(id=title_id) is None:
                raise TitleNotFoundError
            await uow.user_titles.add_ignore_conflict(user_id, title_id)
            entry, title = await self._lock(uow, user_id, title_id)
            return await self._save(uow, entry, title, self._status_values(entry, status))

    async def update(self, user_id: int, title_id: int, values: dict) -> LibraryItemOut:
        """Поменять статус, оценку или избранное. Отметки серий статус не трогает."""
        async with self.uow() as uow:
            entry, title = await self._lock(uow, user_id, title_id)
            if "status" in values:
                values = values | self._status_values(entry, values["status"])
            return await self._save(uow, entry, title, values)

    async def remove(self, user_id: int, title_id: int) -> None:
        """Убрать тайтл из библиотеки вместе с отметками серий."""
        async with self.uow() as uow:
            await self._lock(uow, user_id, title_id)
            await uow.user_episodes.delete_many(user_id=user_id, title_id=title_id)
            await uow.user_titles.delete_many(user_id=user_id, title_id=title_id)

    async def mark_next_episode(self, user_id: int, title_id: int) -> LibraryItemOut:
        """
        Отметить следующую вышедшую серию.

        Последняя серия завершённого тайтла переводит его в «просмотрено», любая другая —
        в «смотрю».
        """
        async with self.uow() as uow:
            entry, title = await self._lock(uow, user_id, title_id)
            finished = title.status in FINISHED
            # у завершённых серия без даты — пробел в данных, у выходящих — ещё не вышла
            episode = await uow.episodes.next_aired(
                title_id, entry.progress_rank, include_undated=finished
            )
            if episode is None:
                raise NoEpisodeError

            await uow.user_episodes.add_one(
                user_id=user_id, episode_id=episode.id, title_id=title_id
            )
            is_last = finished and not await uow.episodes.exists_after(title_id, episode.rank)
            status = LibraryStatus.completed if is_last else LibraryStatus.watching
            return await self._save_progress(uow, entry, title, episode.rank, status)

    async def unmark_last_episode(self, user_id: int, title_id: int) -> LibraryItemOut:
        """Снять отметку с последней просмотренной серии; «просмотрено» станет «смотрю»."""
        async with self.uow() as uow:
            entry, title = await self._lock(uow, user_id, title_id)
            watched = await uow.user_episodes.list_last(user_id, title_id, limit=2)
            if not watched:
                raise NoEpisodeError

            await uow.user_episodes.delete_many(user_id=user_id, episode_id=watched[0].id)
            rank = watched[1].rank if len(watched) > 1 else 0
            status = entry.status
            if status == LibraryStatus.completed:
                status = LibraryStatus.watching
            return await self._save_progress(uow, entry, title, rank, status)

    async def _lock(self, uow: AbstractUow, user_id: int, title_id: int) -> tuple[UserTitle, Title]:
        # блокировка строки: двойной клик по «+1» отметит две разные серии, а не упадёт
        row = await uow.user_titles.find_with_title_for_update(user_id, title_id)
        if row is None:
            raise NotInLibraryError
        return row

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
