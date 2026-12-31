from collections.abc import Callable

from exceptions import TitleNotFoundError
from schemas.episode import EpisodeOut, EpisodeState, SeasonEpisode, SeasonOut
from schemas.library import LibraryItemOut, TitleShort
from schemas.pagination import Page
from schemas.review import ReviewOut
from schemas.title import (
    CatalogItem,
    CatalogParams,
    TitleFull,
    TitlePageOut,
    TitleSearchItem,
    TitleSearchParams,
)
from utils.genres import GENRE_NAMES

from common.interfaces import AbstractUow
from common.models import Title, User
from common.models.enums import FINISHED_STATUSES
from common.repositories.catalog import TitleFilters


class TitleService:
    """Каталог тайтлов."""

    def __init__(self, uow: Callable[[], AbstractUow]):
        self.uow = uow

    async def search(self, params: TitleSearchParams, viewer: User | None) -> list[TitleSearchItem]:
        async with self.uow() as uow:
            titles = await uow.titles.search(params.q, limit=params.limit)
            entries = await _find_entries(uow, titles, viewer)
        return [
            TitleSearchItem(title=TitleShort.model_validate(title), entry=entries.get(title.id))
            for title in titles
        ]

    async def catalog(self, params: CatalogParams, viewer: User | None) -> Page[CatalogItem]:
        filters = TitleFilters(
            category=params.category,
            genres=[GENRE_NAMES[genre] for genre in params.genre],
            country=params.country,
            year_from=params.year_from,
            year_to=params.year_to,
            rating_from=params.rating_from,
        )
        # на один больше, чтобы узнать, есть ли продолжение
        limit = params.limit + 1
        async with self.uow() as uow:
            if params.q is not None:
                titles = await uow.titles.search(
                    params.q, filters=filters, limit=limit, offset=params.offset
                )
            else:
                titles = await uow.titles.list_catalog(
                    filters, sort=params.sort, limit=limit, offset=params.offset
                )
            entries = await _find_entries(uow, titles, viewer)

        return Page(
            items=[
                CatalogItem(
                    title=TitleShort.model_validate(title),
                    entry=entries.get(title.id),
                    ext_rating=title.ext_rating,
                )
                for title in titles[: params.limit]
            ],
            has_more=len(titles) > params.limit,
        )

    async def get_page(self, title_id: int, viewer: User | None) -> TitlePageOut:
        async with self.uow() as uow:
            title = await self._find(uow, title_id)
            entry = review = None
            if viewer is not None:
                entry = await uow.user_titles.find_one(user_id=viewer.id, title_id=title_id)
                review = await uow.reviews.find_row(viewer.id, title_id)

        return TitlePageOut(
            title=TitleFull.model_validate(title),
            entry=LibraryItemOut.from_entry(entry, title) if entry else None,
            review=ReviewOut.from_row(review) if review else None,
        )

    async def seasons(self, title_id: int, viewer: User | None) -> list[SeasonOut]:
        async with self.uow() as uow:
            title = await self._find(uow, title_id)
            seasons = await uow.episodes.list_seasons(
                title_id,
                viewer.id if viewer else None,
                include_undated=title.status in FINISHED_STATUSES,
            )
        return [
            SeasonOut(season=s.season, episodes=s.episodes, aired=s.aired, watched=s.watched)
            for s in seasons
        ]

    async def season_episodes(
        self, title_id: int, season: int, viewer: User | None
    ) -> list[SeasonEpisode]:
        async with self.uow() as uow:
            title = await self._find(uow, title_id)
            rows = await uow.episodes.list_season(
                title_id,
                season,
                viewer.id if viewer else None,
                include_undated=title.status in FINISHED_STATUSES,
            )
        return [
            SeasonEpisode(episode=EpisodeOut.from_episode(episode), state=_state(aired, watched))
            for episode, aired, watched in rows
        ]

    @staticmethod
    async def _find(uow: AbstractUow, title_id: int) -> Title:
        title = await uow.titles.find_one(id=title_id)
        if title is None:
            raise TitleNotFoundError
        return title


def _state(aired: bool, watched: bool) -> EpisodeState:
    if watched:
        return EpisodeState.watched
    return EpisodeState.aired if aired else EpisodeState.upcoming


async def _find_entries(
    uow: AbstractUow, titles: list[Title], viewer: User | None
) -> dict[int, LibraryItemOut]:
    """Записи этих тайтлов в библиотеке зрителя: {title_id: запись}."""
    if viewer is None or not titles:
        return {}
    by_id = {title.id: title for title in titles}
    found = await uow.user_titles.find_many(user_id=viewer.id, title_id__in=list(by_id))
    return {
        entry.title_id: LibraryItemOut.from_entry(entry, by_id[entry.title_id]) for entry in found
    }
