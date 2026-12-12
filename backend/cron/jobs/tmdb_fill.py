import logging

from services.tmdb_sync import format_stats

from jobs.tmdb_deps import tmdb_sync_service

logger = logging.getLogger(__name__)


async def fill_new_columns(limit: int | None = None) -> None:
    """
    Скачать заново тайтлы, сохранённые до появления колонок vote_count и release_date.

    Популярные первыми. Прерванную задачу можно просто запустить ещё раз.
    """
    async with tmdb_sync_service() as sync:
        for kind in ("movie", "tv"):
            ids = (await sync.catalog.ids_without_votes(kind))[:limit]
            logger.info("tmdb fill %s: %d titles", kind, len(ids))
            stats = await sync.sync_many(kind, ids)
            logger.info("tmdb fill %s: done, %s", kind, format_stats(stats))
