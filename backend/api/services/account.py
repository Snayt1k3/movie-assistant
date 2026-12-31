import datetime
import logging
from collections.abc import Callable

from adapters.email_tokens import EmailTokenStore, TokenPurpose
from adapters.mailer import Mailer
from config import Settings
from exceptions import InvalidEmailTokenError, WrongPasswordError
from schemas.auth import TokenPair
from utils import security
from utils.emails import password_reset_email, verification_email

from common.interfaces import AbstractUow
from common.models import User
from services.auth import AuthService

logger = logging.getLogger(__name__)


class AccountService:
    """Подтверждение почты, сброс и смена пароля, удаление аккаунта."""

    def __init__(
        self,
        uow: Callable[[], AbstractUow],
        settings: Settings,
        auth: AuthService,
        tokens: EmailTokenStore,
        mailer: Mailer,
    ):
        self.uow = uow
        self.settings = settings
        self.auth = auth
        self.tokens = tokens
        self.mailer = mailer

    async def send_verification(self, email: str) -> None:
        """Отправить ссылку для подтверждения. Вызывается в фоне, ошибки только в лог."""
        try:
            user = await self._find(email)
            if user is None or user.email_verified_at is not None:
                return
            ttl = self.settings.verify_email_ttl
            token = await self.tokens.create(TokenPurpose.verify_email, user.id, ttl)
            await self.mailer.send(
                user.email, verification_email(self._link("verify-email", token), ttl)
            )
        except Exception:
            logger.exception("verification mail: failed")

    async def send_password_reset(self, email: str) -> None:
        """
        Отправить ссылку для сброса пароля, если такой пользователь есть.

        Вызывается в фоне: ни ответ, ни его скорость не выдают, зарегистрирован ли адрес.
        """
        try:
            user = await self._find(email)
            if user is None:
                return
            ttl = self.settings.reset_password_ttl
            token = await self.tokens.create(TokenPurpose.reset_password, user.id, ttl)
            await self.mailer.send(
                user.email, password_reset_email(self._link("reset-password", token), ttl)
            )
        except Exception:
            logger.exception("password reset mail: failed")

    async def verify_email(self, token: str) -> None:
        user_id = await self.tokens.consume(TokenPurpose.verify_email, token)
        if user_id is None:
            raise InvalidEmailTokenError
        async with self.uow() as uow:
            await uow.users.update_many(
                {"id": user_id, "email_verified_at": None},
                email_verified_at=datetime.datetime.now(datetime.UTC),
            )

    async def reset_password(self, token: str, password: str, user_agent: str | None) -> TokenPair:
        user_id = await self.tokens.consume(TokenPurpose.reset_password, token)
        if user_id is None:
            raise InvalidEmailTokenError
        return await self.auth.reset_password(user_id, password, user_agent)

    async def change_password(
        self, user: User, current: str, new: str, user_agent: str | None
    ) -> TokenPair:
        if not security.verify_password(current, user.password_hash):
            raise WrongPasswordError
        tokens = await self.auth.change_password(user.id, new, user_agent)
        # ссылка из старого письма больше не должна менять пароль
        await self.tokens.revoke(TokenPurpose.reset_password, user.id)
        return tokens

    async def delete(self, user: User, password: str) -> None:
        """Удалить аккаунт и всё, что с ним связано: остальные таблицы чистит on delete cascade."""
        if not security.verify_password(password, user.password_hash):
            raise WrongPasswordError
        async with self.uow() as uow:
            await uow.users.delete_one(user.id)

    async def _find(self, email: str) -> User | None:
        async with self.uow() as uow:
            return await uow.users.find_one(email=email, deleted_at=None)

    def _link(self, page: str, token: str) -> str:
        # после # — чтобы токен не попадал в логи серверов и в Referer
        return f"{self.settings.app_url.rstrip('/')}/{page}#{token}"
