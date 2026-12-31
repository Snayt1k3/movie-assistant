import datetime
import enum
from collections.abc import Sequence
from dataclasses import dataclass
from typing import Any, Literal

from sqlalchemy import (
    Date,
    and_,
    case,
    cast,
    delete,
    func,
    literal,
    or_,
    select,
    true,
    union_all,
    update,
)
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import aliased

from common.models import Episode, Title, UserEpisode, UserTitle
from common.models.enums import FINISHED_STATUSES, LibraryStatus, TitleType
from common.repositories.base import SQLAlchemyRepository


class LibrarySort(enum.StrEnum):
    # недавно изменённые первыми
    updated = "updated"
    # своя оценка, высокие первыми
    rating = "rating"
    title = "title"
    # новые первыми
    year = "year"


@dataclass(frozen=True, slots=True)
class LibraryStats:
    by_status: dict[LibraryStatus, int]
    favorites: int
    rated: int
    avg_rating: float | None


@dataclass(frozen=True, slots=True)
class UpNext:
    entry: UserTitle
    title: Title
    # следующая непросмотренная серия из вышедших
    episode: Episode
    # сколько вышедших серий не просмотрено, вместе с episode
    episodes_left: int


@dataclass(frozen=True, slots=True)
class Watched:
    """Сколько просмотрено за день или месяц."""

    # день; у месяца — первое число
    date: datetime.date
    minutes: int
    episodes: int
    movies: int


class UserTitleRepo(SQLAlchemyRepository[UserTitle]):
    model = UserTitle

    async def stats(self, user_id: int) -> LibraryStats:
        """Сводка по библиотеке пользователя для профиля."""
        by_status = await self.session.execute(
            select(self.model.status, func.count())
            .where(self.model.user_id == user_id)
            .group_by(self.model.status)
        )
        totals = await self.session.execute(
            select(
                func.count().filter(self.model.is_favorite),
                func.count(self.model.rating),
                func.avg(self.model.rating),
            ).where(self.model.user_id == user_id)
        )
        favorites, rated, avg_rating = totals.one()
        return LibraryStats(
            by_status=dict(by_status.tuples().all()),
            favorites=favorites,
            rated=rated,
            avg_rating=round(float(avg_rating), 2) if avg_rating is not None else None,
        )

    async def list_with_titles(
        self,
        user_id: int,
        *,
        status: LibraryStatus | None = None,
        favorite: bool | None = None,
        sort: LibrarySort = LibrarySort.updated,
        limit: int,
        offset: int,
    ) -> list[tuple[UserTitle, Title]]:
        """Записи библиотеки вместе с тайтлами. При равенстве свежие изменения первыми."""
        stmt = (
            select(self.model, Title)
            .join(Title, Title.id == self.model.title_id)
            .where(self.model.user_id == user_id)
        )
        match sort:
            case LibrarySort.updated:
                pass
            case LibrarySort.rating:
                stmt = stmt.order_by(self.model.rating.desc().nulls_last())
            case LibrarySort.title:
                # правила русского алфавита: «ё» рядом с «е», регистр и кавычки не важны
                stmt = stmt.order_by(Title.title_ru.collate("ru-x-icu"))
            case LibrarySort.year:
                stmt = stmt.order_by(Title.year.desc().nulls_last())
        stmt = (
            stmt.order_by(self.model.updated_at.desc(), self.model.title_id.desc())
            .limit(limit)
            .offset(offset)
        )
        if status is not None:
            stmt = stmt.where(self.model.status == status)
        if favorite is not None:
            stmt = stmt.where(self.model.is_favorite == favorite)
        res = await self.session.execute(stmt)
        return list(res.tuples().all())

    async def list_up_next(
        self,
        user_id: int,
        *,
        new_since: datetime.datetime,
        limit: int,
        title_ids: Sequence[int] | None = None,
    ) -> list[UpNext]:
        """
        Сериалы из «смотрю», у которых есть что посмотреть, вместе со следующей серией.

        Сначала те, чья следующая серия вышла не раньше new_since, самые свежие первыми;
        за ними остальные, недавно изменённые первыми. title_ids оставляет только эти сериалы.
        """
        # те же правила, что у отметки «+1 серия»: см. EpisodeRepo.next_aired
        available = or_(
            Episode.air_date <= func.now(),
            and_(Episode.air_date.is_(None), Title.status.in_(FINISHED_STATUSES)),
        )
        unwatched = (
            select(Episode, func.count().over().label("episodes_left"))
            .where(
                Episode.title_id == self.model.title_id,
                Episode.rank > self.model.progress_rank,
                available,
            )
            .order_by(Episode.rank)
            .limit(1)
            .lateral()
        )
        episode = aliased(Episode, unwatched)
        new_air_date = case((episode.air_date >= new_since, episode.air_date))
        stmt = (
            select(self.model, Title, episode, unwatched.c.episodes_left)
            .join(Title, Title.id == self.model.title_id)
            .join(unwatched, true())
            .where(self.model.user_id == user_id, self.model.status == LibraryStatus.watching)
            .order_by(
                new_air_date.desc().nulls_last(),
                self.model.updated_at.desc(),
                self.model.title_id.desc(),
            )
            .limit(limit)
        )
        if title_ids is not None:
            stmt = stmt.where(self.model.title_id.in_(title_ids))
        res = await self.session.execute(stmt)
        return [UpNext(*row) for row in res.tuples()]

    async def add_ignore_conflict(self, user_id: int, title_id: int) -> bool:
        """Добавить тайтл в «запланировано». False — он уже был в библиотеке."""
        res = await self.session.execute(
            insert(self.model)
            .values(user_id=user_id, title_id=title_id, status=LibraryStatus.planned)
            .on_conflict_do_nothing()
        )
        return res.rowcount > 0

    async def find_with_title_for_update(
        self, user_id: int, title_id: int
    ) -> tuple[UserTitle, Title] | None:
        """Запись с тайтлом; строка записи заблокирована до конца транзакции."""
        stmt = (
            select(self.model, Title)
            .join(Title, Title.id == self.model.title_id)
            .where(self.model.user_id == user_id, self.model.title_id == title_id)
            .with_for_update(of=self.model)
        )
        res = await self.session.execute(stmt)
        return res.tuples().one_or_none()

    async def update_entry(self, user_id: int, title_id: int, **values: Any) -> UserTitle:
        stmt = (
            update(self.model)
            .where(self.model.user_id == user_id, self.model.title_id == title_id)
            .values(**values)
            .returning(self.model)
            # запись уже загружена в сессию, без этого вернулись бы старые значения
            .execution_options(populate_existing=True)
        )
        res = await self.session.execute(stmt)
        return res.scalar_one()


class UserEpisodeRepo(SQLAlchemyRepository[UserEpisode]):
    model = UserEpisode

    async def add_up_to(self, user_id: int, title_id: int, rank: int) -> None:
        """Отметить все серии до rank включительно, кроме ещё не вышедших и уже отмеченных."""
        episodes = select(literal(user_id), Episode.id, Episode.title_id).where(
            Episode.title_id == title_id,
            Episode.rank <= rank,
            # раз вышла более поздняя серия, вышла и серия без даты
            or_(Episode.air_date <= func.now(), Episode.air_date.is_(None)),
        )
        await self.session.execute(
            insert(self.model)
            .from_select(["user_id", "episode_id", "title_id"], episodes)
            .on_conflict_do_nothing()
        )

    async def delete_from(self, user_id: int, title_id: int, rank: int) -> None:
        """Снять отметки с серии rank и всех после неё."""
        episodes = select(Episode.id).where(Episode.title_id == title_id, Episode.rank >= rank)
        await self.session.execute(
            delete(self.model).where(
                self.model.user_id == user_id, self.model.episode_id.in_(episodes)
            )
        )

    async def list_last(self, user_id: int, title_id: int, *, limit: int) -> list[Episode]:
        """Просмотренные серии тайтла, начиная с самой поздней по порядку."""
        stmt = (
            select(Episode)
            .join(self.model, self.model.episode_id == Episode.id)
            .where(self.model.user_id == user_id, self.model.title_id == title_id)
            .order_by(Episode.rank.desc())
            .limit(limit)
        )
        res = await self.session.execute(stmt)
        return list(res.scalars().all())

    async def watched_by(
        self, unit: Literal["day", "month"], user_id: int, *, since: datetime.datetime, tz: str
    ) -> list[Watched]:
        """
        Просмотренное с момента since по дням или месяцам в поясе tz. Пустых промежутков в
        ответе нет.

        Серии считаются по дате отметки, фильмы — по дате перевода в «просмотрено».
        """
        episodes = (
            select(
                self.model.watched_at.label("at"),
                # у части серий длины нет, тогда берём обычную для сериала
                func.coalesce(Episode.runtime_min, Title.runtime_min, 0).label("minutes"),
                literal(1).label("episodes"),
                literal(0).label("movies"),
            )
            .join(Episode, Episode.id == self.model.episode_id)
            .join(Title, Title.id == self.model.title_id)
            .where(self.model.user_id == user_id, self.model.watched_at >= since)
        )
        movies = (
            select(
                UserTitle.finished_at,
                func.coalesce(Title.runtime_min, 0),
                literal(0),
                literal(1),
            )
            .join(Title, Title.id == UserTitle.title_id)
            .where(
                UserTitle.user_id == user_id,
                UserTitle.status == LibraryStatus.completed,
                UserTitle.finished_at >= since,
                Title.type == TitleType.movie,
            )
        )
        watched = union_all(episodes, movies).subquery()
        # дата — в отдельном подзапросе: группировать прямо по выражению с параметрами
        # PostgreSQL не даёт
        dated = select(
            cast(func.date_trunc(unit, func.timezone(tz, watched.c.at)), Date).label("date"),
            watched.c.minutes,
            watched.c.episodes,
            watched.c.movies,
        ).subquery()
        stmt = (
            select(
                dated.c.date,
                func.sum(dated.c.minutes),
                func.sum(dated.c.episodes),
                func.sum(dated.c.movies),
            )
            .group_by(dated.c.date)
            .order_by(dated.c.date)
        )
        res = await self.session.execute(stmt)
        return [Watched(*row) for row in res.tuples()]
