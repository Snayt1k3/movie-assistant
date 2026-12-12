import datetime
from collections.abc import Sequence

from sqlalchemy import ColumnElement, and_, exists, func, literal, or_, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import aliased

from common.models import Episode, Title, TitleExternalId, UserEpisode, UserTitle
from common.models.enums import LibraryStatus, TitleStatus, TitleType
from common.repositories.base import SQLAlchemyRepository

UPSERT_CHUNK = 1000

# Мыльные оперы и шоу выходят без перерыва, и новый «сезон» у них — просто новый год:
# каждый январь они вытеснили бы из премьер всё остальное
ENDLESS_GENRES = ["Мыльная опера", "Реалити-шоу", "Ток-шоу", "Новости"]


class TitleRepo(SQLAlchemyRepository[Title]):
    model = Title

    async def search(self, query: str, *, limit: int) -> list[Title]:
        """
        Поиск по русскому и оригинальному названию.

        Находит часть названия («прест»), другую форму слова («игры престолов»)
        и опечатки («sherlok»). Сначала названия, начинающиеся с запроса, затем похожие.
        """
        names = (self.model.title_ru, self.model.title_orig)
        similarity = func.greatest(*(func.word_similarity(query, name) for name in names))
        starts = or_(*(name.istartswith(query, autoescape=True) for name in names))
        stmt = (
            select(self.model)
            .where(
                or_(
                    *(name.icontains(query, autoescape=True) for name in names),
                    # query <% name: похоже на часть названия, порог pg_trgm 0.6
                    *(literal(query).op("<%")(name) for name in names),
                    self.model.search_vector.op("@@")(func.websearch_to_tsquery("russian", query)),
                )
            )
            # у title_orig бывает null, тогда starts тоже может стать null
            .order_by(
                func.coalesce(starts, False).desc(),
                similarity.desc(),
                self.model.popularity.desc(),
                self.model.id,
            )
            .limit(limit)
        )
        res = await self.session.execute(stmt)
        return list(res.scalars().all())

    async def list_movie_releases(
        self, start: datetime.date, end: datetime.date, *, limit: int
    ) -> list[Title]:
        """Самые популярные фильмы с премьерой с start по end включительно."""
        stmt = (
            select(self.model)
            .where(
                self.model.type == TitleType.movie,
                self.model.release_date.between(start, end),
                self.model.status != TitleStatus.canceled,
                *_showcase_filters(),
            )
            .order_by(self.model.popularity.desc(), self.model.id)
            .limit(limit)
        )
        res = await self.session.execute(stmt)
        return list(res.scalars().all())

    async def list_season_premieres(
        self, start: datetime.datetime, end: datetime.datetime, *, latest: bool, limit: int
    ) -> list[tuple[Title, Episode]]:
        """
        Самые популярные сериалы, у которых с start до end (не включая end) выходит первая
        серия сезона, вместе с этой серией.

        Если таких сезонов несколько, latest выбирает последний, иначе берётся ближайший.
        """
        air_date = Episode.air_date.desc() if latest else Episode.air_date
        premieres = (
            select(Episode)
            .distinct(Episode.title_id)
            .where(Episode.number == 1, Episode.air_date >= start, Episode.air_date < end)
            .order_by(Episode.title_id, air_date, Episode.rank)
            .subquery()
        )
        episode = aliased(Episode, premieres)
        stmt = (
            select(self.model, episode)
            .join(episode, episode.title_id == self.model.id)
            .where(~self.model.genres.overlap(ENDLESS_GENRES), *_showcase_filters())
            .order_by(self.model.popularity.desc(), self.model.id)
            .limit(limit)
        )
        res = await self.session.execute(stmt)
        return list(res.tuples().all())


def _showcase_filters() -> tuple[ColumnElement[bool], ...]:
    """Что можно показать тем, кто тайтл не искал: есть постер и название можно прочесть."""
    return (
        Title.poster_path.is_not(None),
        # без перевода название остаётся на языке оригинала, например иероглифами
        Title.title_ru.regexp_match("[a-zа-яё]", flags="i"),
    )


class TitleExternalIdRepo(SQLAlchemyRepository[TitleExternalId]):
    model = TitleExternalId

    async def find_title_ids(self, provider: str, external_ids: list[str]) -> dict[str, int]:
        """Вернуть {external_id: title_id} для уже известных внешних идентификаторов."""
        stmt = select(self.model.external_id, self.model.title_id).where(
            self.model.provider == provider,
            self.model.external_id.in_(external_ids),
        )
        res = await self.session.execute(stmt)
        return dict(res.tuples().all())

    async def list_external_ids(self, provider: str, prefix: str = "") -> list[str]:
        stmt = select(self.model.external_id).where(
            self.model.provider == provider,
            self.model.external_id.startswith(prefix),
        )
        res = await self.session.execute(stmt)
        return list(res.scalars().all())

    async def list_movies_without_date(self, provider: str, since_year: int) -> list[str]:
        """Внешние id фильмов не старше since_year, у которых не записан день премьеры."""
        stmt = (
            select(self.model.external_id)
            .join(Title, Title.id == self.model.title_id)
            .where(
                self.model.provider == provider,
                Title.type == TitleType.movie,
                Title.year >= since_year,
                Title.release_date.is_(None),
            )
        )
        res = await self.session.execute(stmt)
        return list(res.scalars().all())

    async def add_many_ignore_conflicts(self, objs: list[dict]) -> None:
        """Добавить связки, пропуская уже занятые (provider, external_id)."""
        if objs:
            await self.session.execute(insert(self.model).values(objs).on_conflict_do_nothing())


class EpisodeRepo(SQLAlchemyRepository[Episode]):
    model = Episode

    async def next_aired(
        self, title_id: int, after_rank: int, *, include_undated: bool
    ) -> Episode | None:
        """Первая вышедшая серия после after_rank."""
        aired = self.model.air_date <= func.now()
        if include_undated:
            aired = or_(aired, self.model.air_date.is_(None))
        stmt = (
            select(self.model)
            .where(self.model.title_id == title_id, self.model.rank > after_rank, aired)
            .order_by(self.model.rank)
            .limit(1)
        )
        res = await self.session.execute(stmt)
        return res.scalar_one_or_none()

    async def exists_after(self, title_id: int, rank: int) -> bool:
        """Есть ли серии после rank, включая ещё не вышедшие."""
        stmt = select(exists().where(self.model.title_id == title_id, self.model.rank > rank))
        res = await self.session.execute(stmt)
        return res.scalar_one()

    async def list_calendar(
        self,
        user_id: int,
        statuses: Sequence[LibraryStatus],
        *,
        start: datetime.datetime,
        end: datetime.datetime,
    ) -> list[tuple[Episode, Title, bool]]:
        """
        Серии тайтлов из библиотеки, которые выходят с start до end (не включая end).

        Третье значение — отмечена ли серия пользователем.
        """
        stmt = (
            select(self.model, Title, UserEpisode.episode_id.is_not(None))
            .join(Title, Title.id == self.model.title_id)
            .join(UserTitle, UserTitle.title_id == Title.id)
            .outerjoin(
                UserEpisode,
                and_(UserEpisode.episode_id == self.model.id, UserEpisode.user_id == user_id),
            )
            .where(
                UserTitle.user_id == user_id,
                UserTitle.status.in_(statuses),
                self.model.air_date >= start,
                self.model.air_date < end,
            )
            .order_by(self.model.air_date, Title.title_ru, Title.id, self.model.rank)
        )
        res = await self.session.execute(stmt)
        return list(res.tuples().all())

    async def upsert_many(self, objs: list[dict]) -> None:
        """Создать серии или обновить существующие по (title_id, season, number)."""
        # одна серия дважды в одном insert ломает on conflict, оставляем последнюю
        unique = {(o["title_id"], o["season"], o["number"]): o for o in objs}
        rows = list(unique.values())
        # у ежедневных шоу тысячи серий, а asyncpg держит максимум 32767 параметров
        for i in range(0, len(rows), UPSERT_CHUNK):
            stmt = insert(self.model).values(rows[i : i + UPSERT_CHUNK])
            stmt = stmt.on_conflict_do_update(
                index_elements=["title_id", "season", "number"],
                set_={
                    "name": stmt.excluded.name,
                    "air_date": stmt.excluded.air_date,
                    "runtime_min": stmt.excluded.runtime_min,
                },
            )
            await self.session.execute(stmt)
