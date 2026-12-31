import datetime
import random
import time

from redis.asyncio import Redis
from schemas.tmdb import TMDBKind

SKIPPED_KEY = "tmdb:skipped:{kind}"
REJECTED_KEY = "tmdb:rejected:{kind}"
CHANGES_CURSOR_KEY = "tmdb:changes:last_date"

# Непрошедший отбор тайтл проверяем снова: у него могли появиться постер, оценки, перевод.
# Срок случайный, чтобы сотни тысяч проверок не пришлись на один день
RECHECK_DAYS = (30, 60)
DAY_SEC = 24 * 60 * 60


class TMDBSyncState:
    """
    Служебное состояние синхронизации с TMDB.

    - отсеянные тайтлы (новости, ток-шоу), чтобы не запрашивать их каждый день заново;
      если список отсеиваемых типов поменяется, ключ нужно удалить руками;
    - тайтлы, не прошедшие отбор, и время, когда их проверить снова;
    - дата, с которой job по changes продолжит в следующий раз.
    """

    def __init__(self, redis: Redis):
        self.redis = redis

    async def skipped_ids(self, kind: TMDBKind) -> set[int]:
        members = await self.redis.smembers(SKIPPED_KEY.format(kind=kind))
        return {int(m) for m in members}

    async def add_skipped(self, kind: TMDBKind, tmdb_id: int) -> None:
        await self.redis.sadd(SKIPPED_KEY.format(kind=kind), tmdb_id)

    async def rejected_ids(self, kind: TMDBKind) -> set[int]:
        """Не прошедшие отбор, которым ещё рано на повторную проверку."""
        members = await self.redis.zrangebyscore(
            REJECTED_KEY.format(kind=kind), time.time(), "+inf"
        )
        return {int(m) for m in members}

    async def add_rejected(self, kind: TMDBKind, tmdb_id: int) -> None:
        recheck_at = time.time() + random.uniform(*RECHECK_DAYS) * DAY_SEC
        await self.redis.zadd(REJECTED_KEY.format(kind=kind), {str(tmdb_id): recheck_at})

    async def changes_cursor(self) -> datetime.date | None:
        value = await self.redis.get(CHANGES_CURSOR_KEY)
        return datetime.date.fromisoformat(value.decode()) if value else None

    async def set_changes_cursor(self, day: datetime.date) -> None:
        await self.redis.set(CHANGES_CURSOR_KEY, day.isoformat())
