from typing import Annotated

from deps import OptionalUser, TitleServiceDep
from exceptions import TitleNotFoundError
from fastapi import APIRouter, HTTPException, Query, status
from schemas.pagination import Page
from schemas.title import (
    CatalogItem,
    CatalogParams,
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
