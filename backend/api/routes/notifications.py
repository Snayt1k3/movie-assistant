from typing import Annotated

from deps import CurrentUser, NotificationServiceDep
from fastapi import APIRouter, Query
from schemas.notification import NotificationPage, NotificationsReadIn, UnreadCount
from schemas.pagination import PageParams

router = APIRouter(prefix="/users/me/notifications", tags=["notifications"])


@router.get("")
async def list_notifications(
    params: Annotated[PageParams, Query()], user: CurrentUser, notifications: NotificationServiceDep
) -> NotificationPage:
    """Уведомления, новые первыми."""
    return await notifications.list(user.id, params)


@router.get("/unread")
async def unread(user: CurrentUser, notifications: NotificationServiceDep) -> UnreadCount:
    """Сколько непрочитанных — для колокольчика в шапке."""
    return UnreadCount(unread=await notifications.unread(user.id))


@router.post("/read")
async def mark_read(
    body: NotificationsReadIn, user: CurrentUser, notifications: NotificationServiceDep
) -> UnreadCount:
    """Отметить прочитанными up_to_id и всё, что пришло раньше."""
    return UnreadCount(unread=await notifications.mark_read(user.id, body.up_to_id))
