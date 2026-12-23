from dataclasses import dataclass

from sqlalchemy import ColumnElement, Select, and_, exists, func, or_, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import InstrumentedAttribute

from common.models import (
    ActivityEvent,
    Collection,
    CollectionItem,
    Comment,
    Follow,
    Reaction,
    Review,
    Title,
    User,
    UserTitle,
)
from common.models.enums import Visibility
from common.repositories.base import SQLAlchemyRepository


class FollowRepo(SQLAlchemyRepository[Follow]):
    model = Follow

    async def add_ignore_conflict(self, follower_id: int, followee_id: int) -> None:
        """Подписаться; повторная подписка ничего не меняет."""
        stmt = insert(self.model).values(follower_id=follower_id, followee_id=followee_id)
        await self.session.execute(stmt.on_conflict_do_nothing())

    async def counts(self, user_id: int) -> tuple[int, int]:
        """Число подписчиков и подписок без удалённых аккаунтов."""
        followers = await self._count_users(self.model.follower_id, self.model.followee_id, user_id)
        following = await self._count_users(self.model.followee_id, self.model.follower_id, user_id)
        return followers, following

    async def list_followers(self, user_id: int, *, limit: int, offset: int) -> list[User]:
        return await self._list_users(
            self.model.follower_id, self.model.followee_id, user_id, limit, offset
        )

    async def list_following(self, user_id: int, *, limit: int, offset: int) -> list[User]:
        return await self._list_users(
            self.model.followee_id, self.model.follower_id, user_id, limit, offset
        )

    async def _count_users(
        self,
        other_col: InstrumentedAttribute[int],
        own_col: InstrumentedAttribute[int],
        user_id: int,
    ) -> int:
        stmt = (
            select(func.count())
            .select_from(self.model)
            .join(User, User.id == other_col)
            .where(own_col == user_id, User.deleted_at.is_(None))
        )
        res = await self.session.execute(stmt)
        return res.scalar_one()

    async def _list_users(
        self,
        other_col: InstrumentedAttribute[int],
        own_col: InstrumentedAttribute[int],
        user_id: int,
        limit: int,
        offset: int,
    ) -> list[User]:
        stmt = (
            select(User)
            .join(self.model, User.id == other_col)
            .where(own_col == user_id, User.deleted_at.is_(None))
            .order_by(self.model.created_at.desc(), User.id.desc())
            .limit(limit)
            .offset(offset)
        )
        res = await self.session.execute(stmt)
        return list(res.scalars().all())


@dataclass(frozen=True, slots=True)
class ReviewRow:
    review: Review
    author: User
    title: Title
    # оценка автора в его библиотеке: своей оценки у рецензии нет
    rating: int | None


class ReviewRepo(SQLAlchemyRepository[Review]):
    model = Review

    async def upsert(self, user_id: int, title_id: int, **values: object) -> Review:
        """Написать рецензию или переписать существующую (одна живая на тайтл)."""
        stmt = (
            insert(self.model)
            .values(user_id=user_id, title_id=title_id, **values)
            .on_conflict_do_update(
                index_elements=[self.model.user_id, self.model.title_id],
                index_where=self.model.deleted_at.is_(None),
                set_={**values, "edited_at": func.now()},
            )
            .returning(self.model)
            .execution_options(populate_existing=True)
        )
        res = await self.session.execute(stmt)
        return res.scalar_one()

    async def find_row(self, user_id: int, title_id: int) -> ReviewRow | None:
        stmt = self._rows().where(self.model.user_id == user_id, self.model.title_id == title_id)
        res = await self.session.execute(stmt)
        row = res.tuples().one_or_none()
        return ReviewRow(*row) if row else None

    async def list_for_title(
        self, title_id: int, viewer_id: int | None, *, limit: int, offset: int
    ) -> list[ReviewRow]:
        """Рецензии на тайтл, которые зрителю можно читать, кроме его собственной."""
        stmt = self._rows().where(self.model.title_id == title_id, self._visible_to(viewer_id))
        if viewer_id is not None:
            stmt = stmt.where(self.model.user_id != viewer_id)
        return await self._list(stmt, limit, offset)

    async def list_for_user(
        self, user_id: int, audience: list[Visibility], *, limit: int, offset: int
    ) -> list[ReviewRow]:
        """Рецензии автора с видимостью из audience (её считает вызывающий по подписке)."""
        stmt = self._rows().where(
            self.model.user_id == user_id, self.model.visibility.in_(audience)
        )
        return await self._list(stmt, limit, offset)

    def _rows(self) -> Select:
        return (
            select(self.model, User, Title, UserTitle.rating)
            .join(User, User.id == self.model.user_id)
            .join(Title, Title.id == self.model.title_id)
            .outerjoin(
                UserTitle,
                and_(
                    UserTitle.user_id == self.model.user_id,
                    UserTitle.title_id == self.model.title_id,
                ),
            )
            .where(self.model.deleted_at.is_(None), User.deleted_at.is_(None))
        )

    async def _list(self, stmt: Select, limit: int, offset: int) -> list[ReviewRow]:
        stmt = (
            stmt.order_by(self.model.created_at.desc(), self.model.id.desc())
            .limit(limit)
            .offset(offset)
        )
        res = await self.session.execute(stmt)
        return [ReviewRow(*row) for row in res.tuples()]

    def _visible_to(self, viewer_id: int | None) -> ColumnElement[bool]:
        """
        Видна ли рецензия зрителю: открыты и сама рецензия, и профиль автора.

        Подписчику открыто «для подписчиков», остальным — только «для всех».
        """
        public = and_(
            self.model.visibility == Visibility.public,
            User.profile_visibility == Visibility.public,
        )
        if viewer_id is None:
            return public

        for_followers = [Visibility.public, Visibility.followers]
        follows = exists().where(
            Follow.follower_id == viewer_id, Follow.followee_id == self.model.user_id
        )
        return or_(
            public,
            and_(
                follows,
                self.model.visibility.in_(for_followers),
                User.profile_visibility.in_(for_followers),
            ),
        )


class CommentRepo(SQLAlchemyRepository[Comment]):
    model = Comment


class ReactionRepo(SQLAlchemyRepository[Reaction]):
    model = Reaction


class CollectionRepo(SQLAlchemyRepository[Collection]):
    model = Collection


class CollectionItemRepo(SQLAlchemyRepository[CollectionItem]):
    model = CollectionItem


class ActivityEventRepo(SQLAlchemyRepository[ActivityEvent]):
    model = ActivityEvent
