import datetime
import logging
from dataclasses import dataclass

from exceptions import TooManyRequestsError
from redis.asyncio import Redis
from redis.exceptions import RedisError

logger = logging.getLogger(__name__)


@dataclass(frozen=True, slots=True)
class Limit:
    """Не больше count запросов с одним ключом за window."""

    name: str
    count: int
    window: datetime.timedelta


class RateLimiter:
    def __init__(self, redis: Redis):
        self.redis = redis

    async def hit(self, limit: Limit, key: str) -> None:
        """Засчитать запрос. Сверх лимита — TooManyRequestsError."""
        redis_key = f"limit:{limit.name}:{key}"
        try:
            async with self.redis.pipeline(transaction=True) as pipe:
                pipe.incr(redis_key)
                # nx: срок ставит первый запрос, остальные окно не продлевают
                pipe.expire(redis_key, limit.window, nx=True)
                pipe.ttl(redis_key)
                hits, _, ttl = await pipe.execute()
        except RedisError:
            # без Redis лучше пускать без лимита, чем не пускать никого
            logger.exception("rate limit %s: redis is unavailable", limit.name)
            return
        if hits > limit.count:
            raise TooManyRequestsError(retry_after=max(ttl, 1))
