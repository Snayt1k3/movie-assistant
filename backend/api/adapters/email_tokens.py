import datetime
import enum
import hashlib
import secrets

from redis.asyncio import Redis

# сравнить и удалить одной операцией, чтобы ссылка сработала только один раз
_CONSUME = """
if redis.call('get', KEYS[1]) == ARGV[1] then
    return redis.call('del', KEYS[1])
end
return 0
"""


class TokenPurpose(enum.StrEnum):
    verify_email = "verify_email"
    reset_password = "reset_password"


class EmailTokenStore:
    """
    Одноразовые токены для ссылок в письмах.

    У пользователя один действующий токен на каждую цель: новый отменяет прежний.
    В Redis лежит только хеш, по нему ссылку не восстановить.
    """

    def __init__(self, redis: Redis):
        self.redis = redis

    async def create(self, purpose: TokenPurpose, user_id: int, ttl: datetime.timedelta) -> str:
        token = f"{user_id}.{secrets.token_urlsafe(32)}"
        await self.redis.set(_key(purpose, user_id), _hash(token), ex=ttl)
        return token

    async def consume(self, purpose: TokenPurpose, token: str) -> int | None:
        """Погасить токен. Возвращает id пользователя или None, если токен не действует."""
        user_id, _, _ = token.partition(".")
        # isdecimal пропускает и нелатинские цифры
        if not (user_id.isascii() and user_id.isdecimal()):
            return None
        deleted = await self.redis.eval(_CONSUME, 1, _key(purpose, user_id), _hash(token))
        return int(user_id) if deleted else None

    async def revoke(self, purpose: TokenPurpose, user_id: int) -> None:
        """Отменить действующий токен, если он есть."""
        await self.redis.delete(_key(purpose, user_id))


def _key(purpose: TokenPurpose, user_id: int | str) -> str:
    return f"email_token:{purpose}:{user_id}"


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()
