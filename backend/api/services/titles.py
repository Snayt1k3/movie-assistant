from collections.abc import Callable

from exceptions import TitleNotFoundError
from schemas.library import LibraryItemOut, TitleShort
from schemas.title import TitleFull, TitlePageOut, TitleSearchItem, TitleSearchParams

from common.interfaces import AbstractUow
from common.models import User


class TitleService:
    """Каталог тайтлов."""

    def __init__(self, uow: Callable[[], AbstractUow]):
        self.uow = uow

    async def search(self, params: TitleSearchParams, viewer: User | None) -> list[TitleSearchItem]:
        async with self.uow() as uow:
            titles = await uow.titles.search(params.q, limit=params.limit)
            entries = {}
            if viewer is not None and titles:
                found = await uow.user_titles.find_many(
                    user_id=viewer.id, title_id__in=[title.id for title in titles]
                )
                entries = {entry.title_id: entry for entry in found}

        return [
            TitleSearchItem(
                title=TitleShort.model_validate(title),
                entry=LibraryItemOut.from_entry(entries[title.id], title)
                if title.id in entries
                else None,
            )
            for title in titles
        ]

    async def get_page(self, title_id: int, viewer: User | None) -> TitlePageOut:
        async with self.uow() as uow:
            title = await uow.titles.find_one(id=title_id)
            if title is None:
                raise TitleNotFoundError
            entry = None
            if viewer is not None:
                entry = await uow.user_titles.find_one(user_id=viewer.id, title_id=title_id)

        return TitlePageOut(
            title=TitleFull.model_validate(title),
            entry=LibraryItemOut.from_entry(entry, title) if entry else None,
        )
