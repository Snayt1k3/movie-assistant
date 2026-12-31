import datetime
import logging
from zoneinfo import ZoneInfo

from common.db import session_factory
from common.uow import SqlAlchemyUnitOfWork

logger = logging.getLogger(__name__)

# со скольких часов по местному времени сообщаем о сегодняшних выходах
MORNING_HOUR = 10
# за сколько прошлых дней догоняем: cron мог стоять, а TMDB — узнать о серии с опозданием
CATCH_UP_DAYS = 2


async def notify_releases(limit: int | None = None) -> None:
    """
    Создать уведомления о сериях и фильмах, которые выходят сегодня.

    Заранее не создаём: дату выхода в TMDB часто переносят.
    """
    now = datetime.datetime.now(datetime.UTC)

    async with SqlAlchemyUnitOfWork(session_factory) as uow:
        timezones = await uow.users.list_timezones()

    for timezone in timezones[:limit]:
        try:
            today = release_day(now, timezone)
            async with SqlAlchemyUnitOfWork(session_factory) as uow:
                added = await uow.notifications.add_releases(
                    timezone, today - datetime.timedelta(days=CATCH_UP_DAYS), today
                )
        except Exception:
            # один неизвестный пояс не должен оставить без уведомлений остальных
            logger.exception("notify releases %s: failed", timezone)
            continue
        if added:
            logger.info("notify releases %s: %d added", timezone, added)


def release_day(now: datetime.datetime, timezone: str) -> datetime.date:
    """День, о выходах которого уже пора сообщить: до утра это ещё вчера."""
    local = now.astimezone(ZoneInfo(timezone))
    if local.hour < MORNING_HOUR:
        return local.date() - datetime.timedelta(days=1)
    return local.date()
