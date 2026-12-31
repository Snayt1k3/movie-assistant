from typing import Annotated

from fastapi import Depends
from services.feed import FeedService

from common.db import session_factory
from common.uow import SqlAlchemyUnitOfWork

_feed_service = FeedService(lambda: SqlAlchemyUnitOfWork(session_factory))


def get_feed_service() -> FeedService:
    return _feed_service


FeedServiceDep = Annotated[FeedService, Depends(get_feed_service)]
