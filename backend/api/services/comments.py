import datetime
from collections.abc import Callable

from exceptions import CommentForbiddenError, CommentNotFoundError, ReviewNotFoundError
from schemas.comment import CommentIn, CommentOut, LikeOut
from schemas.pagination import Page, PageParams
from schemas.review import SPOILER_RANK

from common.interfaces import AbstractUow
from common.models import Comment, Review, User
from common.models.enums import SubjectType


class CommentService:
    """Комментарии к рецензиям и лайки. Доступны всем, кому видна сама рецензия."""

    def __init__(self, uow: Callable[[], AbstractUow]):
        self.uow = uow

    async def list(
        self, review_id: int, viewer: User | None, params: PageParams
    ) -> Page[CommentOut]:
        """Комментарии подряд, старые первыми; у ответа указано, кому он."""
        viewer_id = viewer.id if viewer else None
        async with self.uow() as uow:
            review = await self._review(uow, review_id, viewer_id)
            rows = await uow.comments.list_for_review(
                review_id, viewer_id, limit=params.limit + 1, offset=params.offset
            )
        return Page(
            items=[
                CommentOut.from_row(row, can_delete=_can_delete(row.comment, review, viewer_id))
                for row in rows[: params.limit]
            ],
            has_more=len(rows) > params.limit,
        )

    async def add(self, user: User, review_id: int, body: CommentIn) -> CommentOut:
        async with self.uow() as uow:
            review = await self._review(uow, review_id, user.id)
            if body.reply_to is not None:
                parent = await uow.comments.find_one(
                    id=body.reply_to,
                    subject_type=SubjectType.review,
                    subject_id=review_id,
                    deleted_at=None,
                )
                if parent is None:
                    raise CommentNotFoundError
            comment = await uow.comments.add_one(
                user_id=user.id,
                subject_type=SubjectType.review,
                subject_id=review_id,
                title_id=review.title_id,
                parent_id=body.reply_to,
                body=body.body,
                spoiler_rank=SPOILER_RANK if body.has_spoilers else 0,
            )
            row = await uow.comments.find_row(comment.id, user.id)
        assert row is not None  # только что записали в этой же транзакции
        return CommentOut.from_row(row, can_delete=True)

    async def delete(self, user: User, comment_id: int) -> None:
        async with self.uow() as uow:
            comment, review = await self._comment(uow, comment_id, user.id)
            if not _can_delete(comment, review, user.id):
                raise CommentForbiddenError
            await uow.comments.update_one(
                comment_id, deleted_at=datetime.datetime.now(datetime.UTC)
            )

    async def like_review(self, user: User, review_id: int, liked: bool) -> LikeOut:
        async with self.uow() as uow:
            await self._review(uow, review_id, user.id)
            return await self._like(uow, user.id, SubjectType.review, review_id, liked)

    async def like_comment(self, user: User, comment_id: int, liked: bool) -> LikeOut:
        async with self.uow() as uow:
            await self._comment(uow, comment_id, user.id)
            return await self._like(uow, user.id, SubjectType.comment, comment_id, liked)

    @staticmethod
    async def _like(
        uow: AbstractUow, user_id: int, subject: SubjectType, subject_id: int, liked: bool
    ) -> LikeOut:
        if liked:
            await uow.reactions.add_ignore_conflict(user_id, subject, subject_id)
        else:
            await uow.reactions.delete_many(
                user_id=user_id, subject_type=subject, subject_id=subject_id
            )
        likes = await uow.reactions.count(subject_type=subject, subject_id=subject_id)
        return LikeOut(likes=likes, is_liked=liked)

    @staticmethod
    async def _review(uow: AbstractUow, review_id: int, viewer_id: int | None) -> Review:
        review = await uow.reviews.find_visible(review_id, viewer_id)
        if review is None:
            raise ReviewNotFoundError
        return review

    async def _comment(
        self, uow: AbstractUow, comment_id: int, viewer_id: int
    ) -> tuple[Comment, Review]:
        comment = await uow.comments.find_one(
            id=comment_id, subject_type=SubjectType.review, deleted_at=None
        )
        if comment is None:
            raise CommentNotFoundError
        try:
            return comment, await self._review(uow, comment.subject_id, viewer_id)
        except ReviewNotFoundError as e:
            raise CommentNotFoundError from e


def _can_delete(comment: Comment, review: Review, viewer_id: int | None) -> bool:
    return viewer_id is not None and viewer_id in (comment.user_id, review.user_id)
