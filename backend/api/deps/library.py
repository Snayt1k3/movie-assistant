from typing import Annotated

from fastapi import Depends
from services.library import LibraryService

from common.db import session_factory
from common.uow import SqlAlchemyUnitOfWork

_library_service = LibraryService(lambda: SqlAlchemyUnitOfWork(session_factory))


def get_library_service() -> LibraryService:
    return _library_service


LibraryServiceDep = Annotated[LibraryService, Depends(get_library_service)]
