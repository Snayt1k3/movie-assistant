from redis.asyncio import Redis

from common.config import settings

redis = Redis.from_url(settings.redis_url)
