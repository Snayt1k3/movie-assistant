from typing import Annotated

from fastapi import Depends
from services.notifications import NotificationService

from common.db import session_factory
from common.uow import SqlAlchemyUnitOfWork

_notification_service = NotificationService(lambda: SqlAlchemyUnitOfWork(session_factory))


def get_notification_service() -> NotificationService:
    return _notification_service


NotificationServiceDep = Annotated[NotificationService, Depends(get_notification_service)]
