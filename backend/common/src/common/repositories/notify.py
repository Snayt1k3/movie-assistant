import datetime

from sqlalchemy import Select, and_, case, func, literal, or_, select, update
from sqlalchemy.dialects.postgresql import insert

from common.models import Episode, Notification, Title, User, UserTitle
from common.models.enums import LibraryStatus, NotificationKind, TitleStatus, TitleType
from common.repositories.base import SQLAlchemyRepository


class NotificationRepo(SQLAlchemyRepository[Notification]):
    model = Notification

    async def list_for_user(self, user_id: int, *, limit: int, offset: int) -> list[Notification]:
        """Уведомления пользователя, новые первыми."""
        stmt = (
            select(self.model)
            .where(self.model.user_id == user_id)
            .order_by(self.model.id.desc())
            .limit(limit)
            .offset(offset)
        )
        res = await self.session.execute(stmt)
        return list(res.scalars().all())

    async def mark_read(self, user_id: int, *, up_to_id: int) -> None:
        """Отметить прочитанными уведомления по up_to_id включительно."""
        await self.session.execute(
            update(self.model)
            .where(
                self.model.user_id == user_id,
                self.model.id <= up_to_id,
                self.model.read_at.is_(None),
            )
            .values(read_at=func.now())
        )

    async def add_releases(self, timezone: str, start: datetime.date, end: datetime.date) -> int:
        """
        Создать уведомления о том, что вышло с start по end включительно, всем пользователям
        с этим часовым поясом. Уже созданные пропускаются. Возвращает число новых.
        """
        added = 0
        for releases in (_episodes(timezone, start, end), _movies(timezone, start, end)):
            stmt = (
                insert(self.model)
                .from_select(["user_id", "kind", "payload", "dedup_key"], releases)
                .on_conflict_do_nothing(index_elements=["dedup_key"])
            )
            res = await self.session.execute(stmt)
            added += res.rowcount
        return added


def _episodes(timezone: str, start: datetime.date, end: datetime.date) -> Select:
    """
    Непросмотренные серии из «смотрю» и первые серии сезонов из «запланировано».

    Серии сезона, вышедшие в один день, — одно уведомление.
    """
    released = (
        select(
            UserTitle.user_id,
            UserTitle.title_id,
            UserTitle.status,
            Episode.air_date,
            Episode.season,
            func.min(Episode.number).label("first"),
            func.max(Episode.number).label("last"),
        )
        .join(User, User.id == UserTitle.user_id)
        .join(Episode, Episode.title_id == UserTitle.title_id)
        .where(
            *_recipients(timezone),
            Episode.air_date >= _midnight(start),
            Episode.air_date < _midnight(end + datetime.timedelta(days=1)),
            Episode.rank > UserTitle.progress_rank,
            or_(
                UserTitle.status == LibraryStatus.watching,
                and_(UserTitle.status == LibraryStatus.planned, Episode.number == 1),
            ),
        )
        .group_by(
            UserTitle.user_id,
            UserTitle.title_id,
            UserTitle.status,
            Episode.air_date,
            Episode.season,
        )
        .subquery()
    )
    r = released.c
    # даты выхода лежат в базе как полночь UTC
    day = func.to_char(func.timezone("UTC", r.air_date), "YYYY-MM-DD")
    return select(
        r.user_id,
        case(
            (r.status == LibraryStatus.planned, NotificationKind.season_premiere.value),
            else_=NotificationKind.episode_release.value,
        ),
        func.jsonb_build_object(
            "title_id",
            r.title_id,
            "date",
            day,
            "season",
            r.season,
            "first",
            r.first,
            "last",
            r.last,
        ),
        func.concat_ws(":", "release", r.user_id, r.title_id, day, r.season),
    ).order_by(r.air_date, r.title_id, r.season)


def _movies(timezone: str, start: datetime.date, end: datetime.date) -> Select:
    """Премьеры фильмов из «запланировано»."""
    day = func.to_char(Title.release_date, "YYYY-MM-DD")
    return (
        select(
            UserTitle.user_id,
            literal(NotificationKind.movie_release.value),
            func.jsonb_build_object("title_id", UserTitle.title_id, "date", day),
            func.concat_ws(":", "release", UserTitle.user_id, UserTitle.title_id, day),
        )
        .join(User, User.id == UserTitle.user_id)
        .join(Title, Title.id == UserTitle.title_id)
        .where(
            *_recipients(timezone),
            UserTitle.status == LibraryStatus.planned,
            Title.type == TitleType.movie,
            Title.status != TitleStatus.canceled,
            Title.release_date.between(start, end),
        )
        .order_by(Title.release_date, Title.id)
    )


def _recipients(timezone: str) -> tuple:
    return (User.timezone == timezone, User.notify_releases, User.deleted_at.is_(None))


def _midnight(day: datetime.date) -> datetime.datetime:
    return datetime.datetime.combine(day, datetime.time.min, tzinfo=datetime.UTC)
