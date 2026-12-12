import datetime
import logging

from services.tmdb_sync import format_stats

from jobs.tmdb_deps import tmdb_sync_service

logger = logging.getLogger(__name__)


async def fill_release_dates(limit: int | None = None) -> None:
    """
    Записать день премьеры фильмам, загруженным до появления этой колонки.

    Только этого и прошлого года: по дате показываются лишь недавние и будущие премьеры.
    """
    since_year = datetime.datetime.now(datetime.UTC).year - 1
    async with tmdb_sync_service() as sync:
        ids = (await sync.catalog.movies_without_date(since_year))[:limit]
        logger.info("tmdb release dates: %d movies", len(ids))
        stats = await sync.sync_many("movie", ids)
        logger.info("tmdb release dates: done, %s", format_stats(stats))
