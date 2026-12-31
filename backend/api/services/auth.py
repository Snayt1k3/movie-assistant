import datetime
import uuid
from collections.abc import Callable

from config import Settings
from exceptions import (
    AuthError,
    EmailTakenError,
    InvalidAccessTokenError,
    InvalidEmailTokenError,
)
from schemas.auth import TokenPair
from sqlalchemy.exc import IntegrityError
from utils import security

from common.interfaces import AbstractUow
from common.models import RefreshToken, User


class AuthService:
    def __init__(self, uow: Callable[[], AbstractUow], settings: Settings):
        self.uow = uow
        self.settings = settings
        # сверяем пароль и для несуществующего email, чтобы по времени ответа
        # нельзя было узнать, зарегистрирован ли адрес
        self._dummy_hash = security.hash_password("dummy-password")

    async def register(
        self, email: str, password: str, display_name: str, user_agent: str | None
    ) -> TokenPair:
        async with self.uow() as uow:
            if await uow.users.find_one(email=email):
                raise EmailTakenError
            try:
                user = await uow.users.add_one(
                    email=email,
                    password_hash=security.hash_password(password),
                    display_name=display_name,
                )
            except IntegrityError as e:
                raise EmailTakenError from e
            return await self._issue_tokens(uow, user.id, user_agent)

    async def login(self, email: str, password: str, user_agent: str | None) -> TokenPair:
        async with self.uow() as uow:
            user = await uow.users.find_one(email=email)
            password_hash = user.password_hash if user else self._dummy_hash
            password_ok = security.verify_password(password, password_hash)
            if not user or not password_ok or user.deleted_at:
                raise AuthError
            return await self._issue_tokens(uow, user.id, user_agent)

    async def reset_password(
        self, user_id: int, password: str, user_agent: str | None
    ) -> TokenPair:
        """
        Задать новый пароль и войти. Остальные сессии отзываются: пароль могли сбросить
        как раз потому, что его узнал кто-то ещё.
        """
        now = datetime.datetime.now(datetime.UTC)
        async with self.uow() as uow:
            user = await uow.users.find_one(id=user_id, deleted_at=None)
            if user is None:
                raise InvalidEmailTokenError
            await uow.users.update_one(
                user_id,
                password_hash=security.hash_password(password),
                # ссылка пришла на почту, значит, адрес принадлежит пользователю
                email_verified_at=user.email_verified_at or now,
            )
            return await self._restart_sessions(uow, user_id, user_agent, now)

    async def change_password(
        self, user_id: int, password: str, user_agent: str | None
    ) -> TokenPair:
        """Сменить пароль вошедшего пользователя. Остаётся только сессия этого устройства."""
        async with self.uow() as uow:
            await uow.users.update_one(user_id, password_hash=security.hash_password(password))
            return await self._restart_sessions(
                uow, user_id, user_agent, datetime.datetime.now(datetime.UTC)
            )

    async def refresh(self, refresh_token: str, user_agent: str | None) -> TokenPair:
        """
        Обменять refresh-токен на новую пару, старый отзывается.

        Повторное предъявление отозванного токена значит, что его украли: тогда отзываем
        сессию этого устройства, и вору, и владельцу придётся войти заново. Другие
        устройства не трогаем.
        """
        token_hash = security.hash_refresh_token(refresh_token)
        now = datetime.datetime.now(datetime.UTC)
        async with self.uow() as uow:
            # отзываем одним UPDATE, чтобы два параллельных refresh не получили по паре
            claimed = await uow.refresh_tokens.update_many(
                {"token_hash": token_hash, "revoked_at": None}, revoked_at=now
            )
            if not claimed:
                stored = await uow.refresh_tokens.find_one(token_hash=token_hash)
                if stored is not None:
                    await self._revoke_session(uow, stored, now)
                    await uow.commit()
                raise AuthError

            token = claimed[0]
            user: User | None = await uow.users.find_one(id=token.user_id)
            if token.expires_at <= now or user is None or user.deleted_at:
                raise AuthError
            return await self._issue_tokens(uow, user.id, user_agent, token.session_id)

    async def logout(self, refresh_token: str) -> None:
        async with self.uow() as uow:
            await uow.refresh_tokens.update_many(
                {"token_hash": security.hash_refresh_token(refresh_token), "revoked_at": None},
                revoked_at=datetime.datetime.now(datetime.UTC),
            )

    async def authenticate(self, access_token: str) -> User:
        """Пользователь по access-токену из заголовка Authorization."""
        try:
            user_id = security.decode_access_token(
                access_token, self.settings.jwt_secret, self.settings.jwt_algorithm
            )
        except InvalidAccessTokenError as e:
            raise AuthError from e
        async with self.uow() as uow:
            user = await uow.users.find_one(id=user_id)
        if user is None or user.deleted_at:
            raise AuthError
        return user

    async def _issue_tokens(
        self,
        uow: AbstractUow,
        user_id: int,
        user_agent: str | None,
        session_id: uuid.UUID | None = None,
    ) -> TokenPair:
        """Выдать пару токенов; без session_id начинается новая сессия."""
        refresh_token = security.new_refresh_token()
        await uow.refresh_tokens.add_one(
            user_id=user_id,
            session_id=session_id or uuid.uuid4(),
            token_hash=security.hash_refresh_token(refresh_token),
            user_agent=user_agent,
            expires_at=datetime.datetime.now(datetime.UTC) + self.settings.refresh_token_ttl,
        )
        access_token = security.create_access_token(
            user_id,
            self.settings.jwt_secret,
            self.settings.jwt_algorithm,
            self.settings.access_token_ttl,
        )
        return TokenPair(
            access_token=access_token,
            refresh_token=refresh_token,
            expires_in=int(self.settings.access_token_ttl.total_seconds()),
        )

    async def _restart_sessions(
        self, uow: AbstractUow, user_id: int, user_agent: str | None, now: datetime.datetime
    ) -> TokenPair:
        """Завершить все сессии пользователя и начать новую."""
        await uow.refresh_tokens.update_many(
            {"user_id": user_id, "revoked_at": None}, revoked_at=now
        )
        return await self._issue_tokens(uow, user_id, user_agent)

    async def _revoke_session(
        self, uow: AbstractUow, token: RefreshToken, now: datetime.datetime
    ) -> None:
        # user_id — ради индекса по живым токенам пользователя
        await uow.refresh_tokens.update_many(
            {"user_id": token.user_id, "session_id": token.session_id, "revoked_at": None},
            revoked_at=now,
        )
