import datetime
from collections.abc import Sequence
from dataclasses import dataclass

from sqlalchemy import (
    ColumnElement,
    Select,
    and_,
    case,
    delete,
    exists,
    false,
    func,
    or_,
    select,
    text,
    tuple_,
)
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import InstrumentedAttribute, aliased

from common.models import (
    ActivityEvent,
    Comment,
    Follow,
    Reaction,
    Review,
    Title,
    User,
    UserTitle,
)
from common.models.enums import ActivityType, FeedKind, LibraryStatus, SubjectType, Visibility
from common.repositories.base import SQLAlchemyRepository
from common.repositories.identity import UserRow, followed_by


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

    async def list_followers(
        self, user_id: int, viewer_id: int | None, *, limit: int, offset: int
    ) -> list[UserRow]:
        return await self._list_users(
            self.model.follower_id, self.model.followee_id, user_id, viewer_id, limit, offset
        )

    async def list_following(
        self, user_id: int, viewer_id: int | None, *, limit: int, offset: int
    ) -> list[UserRow]:
        return await self._list_users(
            self.model.followee_id, self.model.follower_id, user_id, viewer_id, limit, offset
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
        viewer_id: int | None,
        limit: int,
        offset: int,
    ) -> list[UserRow]:
        stmt = (
            select(User, followed_by(viewer_id, User.id))
            .join(self.model, User.id == other_col)
            .where(own_col == user_id, User.deleted_at.is_(None))
            .order_by(self.model.created_at.desc(), User.id.desc())
            .limit(limit)
            .offset(offset)
        )
        res = await self.session.execute(stmt)
        return [UserRow(*row) for row in res.tuples()]


@dataclass(frozen=True, slots=True)
class ReviewRow:
    review: Review
    author: User
    title: Title
    # оценка автора в его библиотеке: своей оценки у рецензии нет
    rating: int | None
    likes: int
    comments: int
    is_liked: bool


def _likes(subject: SubjectType, subject_id: InstrumentedAttribute[int]) -> ColumnElement[int]:
    return (
        select(func.count())
        .select_from(Reaction)
        .where(Reaction.subject_type == subject, Reaction.subject_id == subject_id)
        .scalar_subquery()
    )


def _liked_by(
    viewer_id: int | None, subject: SubjectType, subject_id: InstrumentedAttribute[int]
) -> ColumnElement[bool]:
    if viewer_id is None:
        return false()
    return exists().where(
        Reaction.user_id == viewer_id,
        Reaction.subject_type == subject,
        Reaction.subject_id == subject_id,
    )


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
        """Своя рецензия пользователя на тайтл."""
        stmt = self._rows(user_id).where(
            self.model.user_id == user_id, self.model.title_id == title_id
        )
        res = await self.session.execute(stmt)
        row = res.tuples().one_or_none()
        return ReviewRow(*row) if row else None

    async def find_visible(self, review_id: int, viewer_id: int | None) -> Review | None:
        """Рецензия, если зрителю можно её читать."""
        stmt = (
            select(self.model)
            .join(User, User.id == self.model.user_id)
            .where(self.model.id == review_id, *self._alive(), self.visible_to(viewer_id))
        )
        res = await self.session.execute(stmt)
        return res.scalar_one_or_none()

    async def list_visible(self, review_ids: Sequence[int], viewer_id: int) -> list[ReviewRow]:
        """Те из рецензий, которые зрителю можно читать. Порядок любой."""
        if not review_ids:
            return []
        stmt = self._rows(viewer_id).where(
            self.model.id.in_(review_ids), self.visible_to(viewer_id)
        )
        res = await self.session.execute(stmt)
        return [ReviewRow(*row) for row in res.tuples()]

    async def list_for_title(
        self, title_id: int, viewer_id: int | None, *, limit: int, offset: int
    ) -> list[ReviewRow]:
        """Рецензии на тайтл, которые зрителю можно читать, кроме его собственной."""
        stmt = self._rows(viewer_id).where(
            self.model.title_id == title_id, self.visible_to(viewer_id)
        )
        if viewer_id is not None:
            stmt = stmt.where(self.model.user_id != viewer_id)
        return await self._list(stmt, limit, offset)

    async def list_for_user(
        self,
        user_id: int,
        viewer_id: int | None,
        audience: list[Visibility],
        *,
        limit: int,
        offset: int,
    ) -> list[ReviewRow]:
        """Рецензии автора с видимостью из audience (её считает вызывающий по подписке)."""
        stmt = self._rows(viewer_id).where(
            self.model.user_id == user_id, self.model.visibility.in_(audience)
        )
        return await self._list(stmt, limit, offset)

    def _rows(self, viewer_id: int | None) -> Select:
        comments = (
            select(func.count())
            .select_from(Comment)
            .where(
                Comment.subject_type == SubjectType.review,
                Comment.subject_id == self.model.id,
                Comment.deleted_at.is_(None),
            )
            .scalar_subquery()
        )
        return (
            select(
                self.model,
                User,
                Title,
                UserTitle.rating,
                _likes(SubjectType.review, self.model.id),
                comments,
                _liked_by(viewer_id, SubjectType.review, self.model.id),
            )
            .join(User, User.id == self.model.user_id)
            .join(Title, Title.id == self.model.title_id)
            .outerjoin(
                UserTitle,
                and_(
                    UserTitle.user_id == self.model.user_id,
                    UserTitle.title_id == self.model.title_id,
                ),
            )
            .where(*self._alive())
        )

    def _alive(self) -> tuple[ColumnElement[bool], ...]:
        return (self.model.deleted_at.is_(None), User.deleted_at.is_(None))

    async def _list(self, stmt: Select, limit: int, offset: int) -> list[ReviewRow]:
        stmt = (
            stmt.order_by(self.model.created_at.desc(), self.model.id.desc())
            .limit(limit)
            .offset(offset)
        )
        res = await self.session.execute(stmt)
        return [ReviewRow(*row) for row in res.tuples()]

    def visible_to(self, viewer_id: int | None) -> ColumnElement[bool]:
        """
        Видна ли рецензия зрителю: открыты и сама рецензия, и профиль автора. Своя видна всегда.
        В запросе должны быть Review и User — её автор.

        Подписчику открыто «для подписчиков», остальным — только «для всех».
        """
        public = and_(
            self.model.visibility == Visibility.public,
            User.profile_visibility == Visibility.public,
        )
        if viewer_id is None:
            return public

        for_followers = [Visibility.public, Visibility.followers]
        return or_(
            self.model.user_id == viewer_id,
            public,
            and_(
                followed_by(viewer_id, self.model.user_id),
                self.model.visibility.in_(for_followers),
                User.profile_visibility.in_(for_followers),
            ),
        )


@dataclass(frozen=True, slots=True)
class CommentRow:
    comment: Comment
    author: User
    # на чей комментарий это ответ; None — не ответ или тот комментарий удалён
    reply_to: User | None
    likes: int
    is_liked: bool


class CommentRepo(SQLAlchemyRepository[Comment]):
    model = Comment

    async def list_for_review(
        self, review_id: int, viewer_id: int | None, *, limit: int, offset: int
    ) -> list[CommentRow]:
        """Комментарии к рецензии, старые первыми."""
        stmt = (
            self._rows(viewer_id)
            .where(
                self.model.subject_type == SubjectType.review,
                self.model.subject_id == review_id,
            )
            .order_by(self.model.created_at, self.model.id)
            .limit(limit)
            .offset(offset)
        )
        res = await self.session.execute(stmt)
        return [CommentRow(*row) for row in res.tuples()]

    async def find_row(self, comment_id: int, viewer_id: int) -> CommentRow | None:
        res = await self.session.execute(self._rows(viewer_id).where(self.model.id == comment_id))
        row = res.tuples().one_or_none()
        return CommentRow(*row) if row else None

    def _rows(self, viewer_id: int | None) -> Select:
        parent = aliased(Comment)
        parent_author = aliased(User)
        return (
            select(
                self.model,
                User,
                parent_author,
                _likes(SubjectType.comment, self.model.id),
                _liked_by(viewer_id, SubjectType.comment, self.model.id),
            )
            .join(User, User.id == self.model.user_id)
            .outerjoin(parent, and_(parent.id == self.model.parent_id, parent.deleted_at.is_(None)))
            .outerjoin(parent_author, parent_author.id == parent.user_id)
            .where(self.model.deleted_at.is_(None), User.deleted_at.is_(None))
        )


class ReactionRepo(SQLAlchemyRepository[Reaction]):
    model = Reaction

    async def add_ignore_conflict(
        self, user_id: int, subject: SubjectType, subject_id: int
    ) -> None:
        """Поставить лайк; повторный ничего не меняет."""
        await self.session.execute(
            insert(self.model)
            .values(user_id=user_id, subject_type=subject, subject_id=subject_id)
            .on_conflict_do_nothing()
        )


@dataclass(frozen=True, slots=True)
class FeedRow:
    event: ActivityEvent
    actor: User
    # тайтл события и текущая оценка автора; None — событие не про один тайтл
    title: Title | None
    rating: int | None


def _actor_filters(viewer_id: int, following_only: bool) -> tuple[ColumnElement[bool], ...]:
    public = User.profile_visibility == Visibility.public
    for_followers = User.profile_visibility == Visibility.followers
    if following_only:
        followees = select(Follow.followee_id).where(Follow.follower_id == viewer_id)
        return ActivityEvent.actor_id.in_(followees), or_(public, for_followers)
    return (or_(public, and_(for_followers, followed_by(viewer_id, User.id))),)


def _kind_filters(kind: FeedKind | None) -> tuple[ColumnElement[bool], ...]:
    e = ActivityEvent
    match kind:
        case None:
            return ()
        case FeedKind.watched:
            return (e.type.in_([ActivityType.watched_episode, ActivityType.completed]),)
        case FeedKind.rated:
            # отдельного события об оценке нет, если её показывает карточка просмотра или рецензии
            shows_rating = [ActivityType.rated, ActivityType.completed, ActivityType.reviewed]
            return e.type.in_(shows_rating), UserTitle.rating.is_not(None)
        case FeedKind.reviewed:
            return (e.type == ActivityType.reviewed,)
        case FeedKind.planned:
            return (e.type == ActivityType.planned,)


class ActivityEventRepo(SQLAlchemyRepository[ActivityEvent]):
    model = ActivityEvent

    async def ensure_partitions(self, months_ahead: int) -> None:
        """Создать недостающие партиции: на текущий месяц и months_ahead следующих."""
        await self.session.execute(
            text(
                "select ensure_activity_events_partition("
                "(date_trunc('month', now()) + make_interval(months => n))::date) "
                "from generate_series(0, :months_ahead) n"
            ),
            {"months_ahead": months_ahead},
        )

    async def find_recent(
        self,
        actor_id: int,
        types: Sequence[ActivityType],
        title_id: int | None,
        since: datetime.datetime,
    ) -> ActivityEvent | None:
        """Последнее из таких событий не старше since; строка заблокирована."""
        stmt = (
            select(self.model)
            .where(
                self.model.actor_id == actor_id,
                self.model.type.in_(types),
                self.model.title_id.is_not_distinct_from(title_id),
                self.model.created_at >= since,
            )
            .order_by(self.model.created_at.desc(), self.model.id.desc())
            .limit(1)
            .with_for_update()
        )
        res = await self.session.execute(stmt)
        return res.scalar_one_or_none()

    async def delete_for_title(
        self,
        actor_id: int,
        title_id: int,
        types: Sequence[ActivityType],
        since: datetime.datetime | None = None,
    ) -> None:
        stmt = delete(self.model).where(
            self.model.actor_id == actor_id,
            self.model.title_id == title_id,
            self.model.type.in_(types),
        )
        if since is not None:
            stmt = stmt.where(self.model.created_at >= since)
        await self.session.execute(stmt)

    async def list_feed(
        self,
        viewer_id: int,
        *,
        following_only: bool,
        kind: FeedKind | None,
        before: tuple[datetime.datetime, int] | None,
        limit: int,
    ) -> list[FeedRow]:
        """
        События других людей, которые зрителю можно видеть, новые первыми.

        Событие, которое больше не соответствует правде (оценку стёрли, рецензию скрыли),
        в ленту не попадает.
        """
        e = self.model
        review_visible = exists().where(
            Review.id == e.subject_id,
            Review.deleted_at.is_(None),
            ReviewRepo(self.session).visible_to(viewer_id),
        )
        # отдельный псевдоним: UserTitle во внешнем запросе — про тайтл самого события
        plan = aliased(UserTitle)
        still_planned = exists().where(
            plan.user_id == e.actor_id,
            plan.status == LibraryStatus.planned,
            e.payload["title_ids"].contains(func.to_jsonb(plan.title_id)),
        )
        stmt = (
            select(e, User, Title, UserTitle.rating)
            .join(User, User.id == e.actor_id)
            .outerjoin(Title, Title.id == e.title_id)
            .outerjoin(
                UserTitle,
                and_(UserTitle.user_id == e.actor_id, UserTitle.title_id == e.title_id),
            )
            .where(
                e.actor_id != viewer_id,
                e.hidden_at.is_(None),
                User.deleted_at.is_(None),
                *_actor_filters(viewer_id, following_only),
                *_kind_filters(kind),
                case(
                    (e.type == ActivityType.watched_episode, UserTitle.title_id.is_not(None)),
                    (e.type == ActivityType.completed, UserTitle.status == LibraryStatus.completed),
                    (e.type == ActivityType.rated, UserTitle.rating.is_not(None)),
                    (e.type == ActivityType.reviewed, review_visible),
                    (e.type == ActivityType.planned, still_planned),
                    else_=false(),
                ),
            )
            .order_by(e.created_at.desc(), e.id.desc())
            .limit(limit)
        )
        if before is not None:
            stmt = stmt.where(tuple_(e.created_at, e.id) < before)
        res = await self.session.execute(stmt)
        return [FeedRow(*row) for row in res.tuples()]
