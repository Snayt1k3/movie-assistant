from typing import Annotated

from fastapi import Depends
from services.comments import CommentService

from common.db import session_factory
from common.uow import SqlAlchemyUnitOfWork

_comment_service = CommentService(lambda: SqlAlchemyUnitOfWork(session_factory))


def get_comment_service() -> CommentService:
    return _comment_service


CommentServiceDep = Annotated[CommentService, Depends(get_comment_service)]
