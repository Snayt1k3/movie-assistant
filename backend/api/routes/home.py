from typing import Annotated

from deps import CurrentUser, HomeServiceDep
from fastapi import APIRouter, Query
from schemas.home import CalendarItem, CalendarParams, UpNextItem, UpNextParams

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
