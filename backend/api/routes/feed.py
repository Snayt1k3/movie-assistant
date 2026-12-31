from typing import Annotated

from deps import CurrentUser, FeedServiceDep
from fastapi import APIRouter, Query
from schemas.feed import FeedPage, FeedParams

router = APIRouter(prefix="/users/me/feed", tags=["feed"])


@router.get("")
async def feed(
    params: Annotated[FeedParams, Query()], user: CurrentUser, feed: FeedServiceDep
) -> FeedPage:
    """События других людей или только тех, на кого подписан пользователь, новые первыми."""
    return await feed.get_page(user.id, params)
