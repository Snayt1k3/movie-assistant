from typing import Annotated

from deps import CurrentUser, HomeServiceDep
from fastapi import APIRouter, Query
from schemas.home import (
    CalendarItem,
    CalendarParams,
    Releases,
    UpNextItem,
    UpNextParams,
    WatchStats,
    WatchStatsParams,
)

router = APIRouter(prefix="/users/me", tags=["home"])


@router.get("/up-next")
async def up_next(
    params: Annotated[UpNextParams, Query()], user: CurrentUser, home: HomeServiceDep
) -> list[UpNextItem]:
    """Что смотреть дальше: следующая вышедшая серия каждого сериала из «смотрю»."""
    return await home.up_next(user.id, params.limit)


@router.get("/calendar")
async def calendar(
    params: Annotated[CalendarParams, Query()], user: CurrentUser, home: HomeServiceDep
) -> list[CalendarItem]:
    """Выход серий по дням, от ранних к поздним."""
    return await home.calendar(user.id, params.date_from, params.date_to)


@router.get("/releases")
async def releases(user: CurrentUser, home: HomeServiceDep) -> Releases:
    """Популярные премьеры каталога: вышедшие недавно и ближайшие."""
    return await home.releases(user.id, user.timezone)


@router.get("/watch-stats")
async def watch_stats(
    params: Annotated[WatchStatsParams, Query()], user: CurrentUser, home: HomeServiceDep
) -> WatchStats:
    """Сколько просмотрено за период и график по дням или месяцам."""
    return await home.watch_stats(user.id, user.timezone, params.period)
