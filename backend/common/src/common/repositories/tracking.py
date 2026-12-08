from dataclasses import dataclass
from typing import Any

from sqlalchemy import func, select, update
from sqlalchemy.dialects.postgresql import insert

from common.models import Episode, Title, UserEpisode, UserTitle
from common.models.enums import LibraryStatus
from common.repositories.base import SQLAlchemyRepository


@dataclass(frozen=True, slots=True)
class LibraryStats:
    by_status: dict[LibraryStatus, int]
    favorites: int
    rated: int
    avg_rating: float | None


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
        limit: int,
        offset: int,
    ) -> list[tuple[UserTitle, Title]]:
        """Записи библиотеки вместе с тайтлами, свежие изменения первыми."""
        stmt = (
            select(self.model, Title)
            .join(Title, Title.id == self.model.title_id)
            .where(self.model.user_id == user_id)
            .order_by(self.model.updated_at.desc(), self.model.title_id.desc())
            .limit(limit)
            .offset(offset)
        )
        if status is not None:
            stmt = stmt.where(self.model.status == status)
        if favorite is not None:
            stmt = stmt.where(self.model.is_favorite == favorite)
        res = await self.session.execute(stmt)
        return list(res.tuples().all())

    async def add_ignore_conflict(self, user_id: int, title_id: int) -> None:
        """Добавить тайтл в «запланировано», если его ещё нет в библиотеке."""
        await self.session.execute(
            insert(self.model)
            .values(user_id=user_id, title_id=title_id, status=LibraryStatus.planned)
            .on_conflict_do_nothing()
        )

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
