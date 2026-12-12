import functools
import logging

from config import settings
from schemas.tmdb import TMDBKind
from services.tmdb_sync import TMDBSyncService, format_stats
from utils.tmdb_filter import is_worth_keeping

from jobs.tmdb_deps import tmdb_sync_service

logger = logging.getLogger(__name__)


async def import_tmdb_catalog(limit: int | None = None) -> None:
    """
    Докачать из TMDB тайтлы, которых ещё нет в каталоге.

    Берёт ежедневную выгрузку id, оставляет тайтлы с popularity не ниже порога,
    выкидывает уже импортированные и отсеянные, остальные запрашивает, самые популярные первыми,
    и сохраняет прошедшие отбор is_worth_keeping. Прерванный импорт продолжится в следующий раз.
    Обновление уже импортированных делает sync_tmdb_changes.
    """
    async with tmdb_sync_service() as sync:
        # сериалы первыми: ради них сюда и приходят, а фильмов впятеро больше
        for kind in ("tv", "movie"):
            await _import_kind(sync, kind, limit)


async def _import_kind(sync: TMDBSyncService, kind: TMDBKind, limit: int | None) -> None:
    export = await sync.tmdb.daily_export(kind, settings.tmdb_min_popularity[kind])
    exclude = await sync.catalog.known_ids(kind) | await sync.state.skipped_ids(kind)
    rejected = await sync.state.rejected_ids(kind)

    candidates = sorted(
        (
            item
            for item in export
            if not item.adult
            and not item.video
            and item.id not in exclude
            # ставший популярным проверяем сразу, не дожидаясь срока
            and (item.id not in rejected or item.popularity >= settings.tmdb_popular)
        ),
        key=lambda item: item.popularity,
        reverse=True,
    )

    ids = [item.id for item in candidates][:limit]

    logger.info(
        "tmdb import %s: %d in export, %d known or skipped, %d rejected, %d to check",
        kind,
        len(export),
        len(exclude),
        len(rejected),
        len(ids),
    )

    keep = functools.partial(
        is_worth_keeping, popular=settings.tmdb_popular, min_votes=settings.tmdb_min_votes
    )
    stats = await sync.sync_many(kind, ids, keep=keep)
    logger.info("tmdb import %s: done, %s", kind, format_stats(stats))
