from typing import Annotated

from fastapi import Depends
from services.titles import TitleService

from common.db import session_factory
from common.uow import SqlAlchemyUnitOfWork

_title_service = TitleService(lambda: SqlAlchemyUnitOfWork(session_factory))


def get_title_service() -> TitleService:
    return _title_service


TitleServiceDep = Annotated[TitleService, Depends(get_title_service)]
