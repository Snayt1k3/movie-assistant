from typing import Annotated

from fastapi import Depends
from services.reviews import ReviewService

from common.db import session_factory
from common.uow import SqlAlchemyUnitOfWork

_review_service = ReviewService(lambda: SqlAlchemyUnitOfWork(session_factory))


def get_review_service() -> ReviewService:
    return _review_service


ReviewServiceDep = Annotated[ReviewService, Depends(get_review_service)]
