import logging

from common.db import session_factory
from common.uow import SqlAlchemyUnitOfWork

logger = logging.getLogger(__name__)

# запас на случай, если cron долго не работал: без партиции месяца лента перестанет пополняться
MONTHS_AHEAD = 3


async def ensure_event_partitions(limit: int | None = None) -> None:
    """Создать партиции activity_events на ближайшие месяцы. Готовые не трогает."""
    async with SqlAlchemyUnitOfWork(session_factory) as uow:
        await uow.activity_events.ensure_partitions(MONTHS_AHEAD)
    logger.info("event partitions: ready for %d months ahead", MONTHS_AHEAD)
