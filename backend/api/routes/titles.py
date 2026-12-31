from typing import Annotated

from deps import OptionalUser, ReviewServiceDep, TitleServiceDep
from exceptions import TitleNotFoundError
from fastapi import APIRouter, HTTPException, Query, status
from schemas.episode import SeasonEpisode, SeasonOut
from schemas.pagination import Page, PageParams
from schemas.review import ReviewOut
from schemas.title import (
    CatalogItem,
    CatalogParams,
    SeasonNumber,
    TitleId,
    TitlePageOut,
    TitleSearchItem,
    TitleSearchParams,
)

router = APIRouter(prefix="/titles", tags=["titles"])


@router.get("")
async def catalog(
    params: Annotated[CatalogParams, Query()], viewer: OptionalUser, titles: TitleServiceDep
) -> Page[CatalogItem]:
    """Каталог с фильтрами. Тайтлы без постера или перевода видны только в поиске по названию."""
    return await titles.catalog(params, viewer)


@router.get("/search")
async def search(
    params: Annotated[TitleSearchParams, Query()], viewer: OptionalUser, titles: TitleServiceDep
) -> list[TitleSearchItem]:
    return await titles.search(params, viewer)


@router.get("/{title_id}")
async def title_page(
    title_id: TitleId, viewer: OptionalUser, titles: TitleServiceDep
) -> TitlePageOut:
    try:
        return await titles.get_page(title_id, viewer)
    except TitleNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Title not found") from e


@router.get("/{title_id}/seasons")
async def seasons(
    title_id: TitleId, viewer: OptionalUser, titles: TitleServiceDep
) -> list[SeasonOut]:
    """Сезоны с прогрессом зрителя. У фильма список пустой."""
    try:
        return await titles.seasons(title_id, viewer)
    except TitleNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Title not found") from e


@router.get("/{title_id}/seasons/{season}")
async def season_episodes(
    title_id: TitleId, season: SeasonNumber, viewer: OptionalUser, titles: TitleServiceDep
) -> list[SeasonEpisode]:
    """Все серии сезона по порядку."""
    try:
        return await titles.season_episodes(title_id, season, viewer)
    except TitleNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Title not found") from e


@router.get("/{title_id}/reviews")
async def title_reviews(
    title_id: TitleId,
    params: Annotated[PageParams, Query()],
    viewer: OptionalUser,
    reviews: ReviewServiceDep,
) -> Page[ReviewOut]:
    """Рецензии других людей, которые зрителю можно читать, новые первыми."""
    try:
        return await reviews.list_for_title(title_id, viewer, params)
    except TitleNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Title not found") from e
