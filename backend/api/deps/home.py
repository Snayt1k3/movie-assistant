from typing import Annotated

from fastapi import Depends
from services.home import HomeService

from common.db import session_factory
from common.uow import SqlAlchemyUnitOfWork

_home_service = HomeService(lambda: SqlAlchemyUnitOfWork(session_factory))


def get_home_service() -> HomeService:
    return _home_service


HomeServiceDep = Annotated[HomeService, Depends(get_home_service)]
