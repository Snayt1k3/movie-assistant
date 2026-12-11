import datetime
from collections.abc import Callable

from schemas.home import CalendarItem, EpisodeOut, EpisodeState, UpNextItem
from schemas.library import LibraryItemOut, TitleShort

from common.interfaces import AbstractUow
from common.models import Episode
from common.models.enums import LibraryStatus

# сколько дней вышедшая серия считается новой
NEW_EPISODE_DAYS = 7
CALENDAR_STATUSES = (LibraryStatus.watching, LibraryStatus.planned)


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


def _episode_state(episode: Episode, watched: bool, now: datetime.datetime) -> EpisodeState:
    if watched:
        return EpisodeState.watched
    return EpisodeState.aired if episode.air_date <= now else EpisodeState.upcoming


def _midnight(day: datetime.date) -> datetime.datetime:
    # даты выхода лежат в базе как полночь UTC
    return datetime.datetime.combine(day, datetime.time.min, tzinfo=datetime.UTC)


def _now() -> datetime.datetime:
    return datetime.datetime.now(datetime.UTC)
