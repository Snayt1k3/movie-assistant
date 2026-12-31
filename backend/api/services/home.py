import datetime
from collections.abc import Callable
from zoneinfo import ZoneInfo

from schemas.episode import EpisodeOut, EpisodeState
from schemas.home import (
    CalendarItem,
    ReleaseItem,
    Releases,
    UpNextItem,
    WatchBucket,
    WatchPeriod,
    WatchStats,
    WatchTotals,
)
from schemas.library import LibraryItemOut, TitleShort

from common.interfaces import AbstractUow
from common.models import Episode, Title
from common.models.enums import LibraryStatus

# сколько дней вышедшая серия считается новой
NEW_EPISODE_DAYS = 7
CALENDAR_STATUSES = (LibraryStatus.watching, LibraryStatus.planned)
# за сколько дней показываем премьеры: вышедшие и будущие
RECENT_DAYS = 30
UPCOMING_DAYS = 90
# фильмов и сериалов поровну: популярность у сериалов выше, и общий список заняли бы они
RELEASES_PER_TYPE = 10
PERIOD_DAYS = {WatchPeriod.week: 7, WatchPeriod.month: 30}

# тайтл, день премьеры, номер сезона (у фильма — None)
type Premiere = tuple[Title, datetime.date, int | None]


class HomeService:
    """Данные главной страницы."""

    def __init__(self, uow: Callable[[], AbstractUow]):
        self.uow = uow

    async def up_next(self, user_id: int, limit: int) -> list[UpNextItem]:
        """Следующая серия каждого сериала из «смотрю»: сначала новые, потом недавно тронутые."""
        new_since = _now() - datetime.timedelta(days=NEW_EPISODE_DAYS)
        async with self.uow() as uow:
            rows = await uow.user_titles.list_up_next(user_id, new_since=new_since, limit=limit)

        return [
            UpNextItem(
                entry=LibraryItemOut.from_entry(row.entry, row.title),
                backdrop_path=row.title.backdrop_path,
                episode=EpisodeOut.from_episode(row.episode),
                episodes_left=row.episodes_left,
                is_new=row.episode.air_date is not None and row.episode.air_date >= new_since,
            )
            for row in rows
        ]

    async def calendar(
        self, user_id: int, date_from: datetime.date, date_to: datetime.date
    ) -> list[CalendarItem]:
        """Серии сериалов из «смотрю» и «запланировано», которые выходят в эти дни."""
        async with self.uow() as uow:
            rows = await uow.episodes.list_calendar(
                user_id,
                CALENDAR_STATUSES,
                start=_midnight(date_from),
                end=_midnight(date_to + datetime.timedelta(days=1)),
            )

        now = _now()
        return [
            CalendarItem(
                title=TitleShort.model_validate(title),
                episode=EpisodeOut.from_episode(episode),
                state=_episode_state(episode, watched, now),
            )
            for episode, title, watched in rows
        ]

    async def releases(self, user_id: int, timezone: str) -> Releases:
        """Популярные фильмы и новые сезоны, которые недавно вышли или скоро выйдут."""
        today = _now().astimezone(ZoneInfo(timezone)).date()
        async with self.uow() as uow:
            recent = await _premieres(
                uow, today - datetime.timedelta(days=RECENT_DAYS), today, latest=True
            )
            upcoming = await _premieres(
                uow,
                today + datetime.timedelta(days=1),
                today + datetime.timedelta(days=UPCOMING_DAYS),
                latest=False,
            )
            entries = await uow.user_titles.find_many(
                user_id=user_id, title_id__in=[title.id for title, _, _ in recent + upcoming]
            )

        statuses = {entry.title_id: entry.status for entry in entries}

        def items(premieres: list[Premiere]) -> list[ReleaseItem]:
            return [
                ReleaseItem(
                    title=TitleShort.model_validate(title),
                    date=date,
                    season=season,
                    library_status=statuses.get(title.id),
                )
                for title, date, season in premieres
            ]

        return Releases(
            recent=items(sorted(recent, key=lambda p: p[1], reverse=True)),
            upcoming=items(sorted(upcoming, key=lambda p: p[1])),
        )

    async def watch_stats(self, user_id: int, timezone: str, period: WatchPeriod) -> WatchStats:
        """Сколько просмотрено за период: всего и по дням, за год — по месяцам."""
        zone = ZoneInfo(timezone)
        dates = _period_dates(period, _now().astimezone(zone).date())
        since = datetime.datetime.combine(dates[0], datetime.time.min, tzinfo=zone)
        unit = "month" if period == WatchPeriod.year else "day"
        async with self.uow() as uow:
            rows = await uow.user_episodes.watched_by(unit, user_id, since=since, tz=timezone)

        by_date = {row.date: row for row in rows}
        buckets = []
        for date in dates:
            row = by_date.get(date)
            buckets.append(
                WatchBucket(
                    date=date,
                    minutes=row.minutes if row else 0,
                    episodes=row.episodes if row else 0,
                    movies=row.movies if row else 0,
                )
            )
        return WatchStats(
            period=period,
            total=WatchTotals(
                minutes=sum(b.minutes for b in buckets),
                episodes=sum(b.episodes for b in buckets),
                movies=sum(b.movies for b in buckets),
            ),
            buckets=buckets,
        )


async def _premieres(
    uow: AbstractUow, start: datetime.date, end: datetime.date, *, latest: bool
) -> list[Premiere]:
    """Премьеры с start по end включительно, самые популярные первыми."""
    movies = await uow.titles.list_movie_releases(start, end, limit=RELEASES_PER_TYPE)
    seasons = await uow.titles.list_season_premieres(
        _midnight(start),
        _midnight(end + datetime.timedelta(days=1)),
        latest=latest,
        limit=RELEASES_PER_TYPE,
    )
    premieres: list[Premiere] = [(title, title.release_date, None) for title in movies]
    premieres += [
        (title, episode.air_date.astimezone(datetime.UTC).date(), episode.season)
        for title, episode in seasons
    ]
    return sorted(premieres, key=lambda p: p[0].popularity, reverse=True)


def _period_dates(period: WatchPeriod, today: datetime.date) -> list[datetime.date]:
    """Дни периода, для года — первые числа месяцев; последний — сегодня или текущий месяц."""
    if period == WatchPeriod.year:
        # месяцы одним числом, чтобы отнимать через границу года
        current = today.year * 12 + today.month - 1
        months = range(current - 11, current + 1)
        return [datetime.date(m // 12, m % 12 + 1, 1) for m in months]
    days = PERIOD_DAYS[period]
    return [today - datetime.timedelta(days=n) for n in reversed(range(days))]


def _episode_state(episode: Episode, watched: bool, now: datetime.datetime) -> EpisodeState:
    if watched:
        return EpisodeState.watched
    return EpisodeState.aired if episode.air_date <= now else EpisodeState.upcoming


def _midnight(day: datetime.date) -> datetime.datetime:
    # даты выхода лежат в базе как полночь UTC
    return datetime.datetime.combine(day, datetime.time.min, tzinfo=datetime.UTC)


def _now() -> datetime.datetime:
    return datetime.datetime.now(datetime.UTC)
