from typing import Annotated

from adapters.email_tokens import EmailTokenStore
from adapters.mailer import Mailer
from config import settings
from fastapi import Depends
from services.account import AccountService

from common.db import session_factory
from common.uow import SqlAlchemyUnitOfWork
from deps.auth import get_auth_service
from deps.redis import redis

_account_service = AccountService(
    uow=lambda: SqlAlchemyUnitOfWork(session_factory),
    settings=settings,
    auth=get_auth_service(),
    tokens=EmailTokenStore(redis),
    mailer=Mailer(settings),
)


def get_account_service() -> AccountService:
    return _account_service


AccountServiceDep = Annotated[AccountService, Depends(get_account_service)]
