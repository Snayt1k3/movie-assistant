from typing import Annotated

from deps import CommentServiceDep, CurrentUser, OptionalUser, RequestLimitsDep
from exceptions import CommentForbiddenError, CommentNotFoundError, ReviewNotFoundError
from fastapi import APIRouter, HTTPException, Query, status
from schemas.comment import CommentId, CommentIn, CommentOut, LikeOut
from schemas.pagination import Page, PageParams
from schemas.review import ReviewId

router = APIRouter(tags=["comments"])


@router.get("/reviews/{review_id}/comments")
async def list_comments(
    review_id: ReviewId,
    params: Annotated[PageParams, Query()],
    viewer: OptionalUser,
    comments: CommentServiceDep,
) -> Page[CommentOut]:
    """Комментарии к рецензии, старые первыми."""
    try:
        return await comments.list(review_id, viewer, params)
    except ReviewNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Review not found") from e


@router.post("/reviews/{review_id}/comments", status_code=status.HTTP_201_CREATED)
async def add_comment(
    review_id: ReviewId,
    body: CommentIn,
    user: CurrentUser,
    comments: CommentServiceDep,
    limits: RequestLimitsDep,
) -> CommentOut:
    await limits.comment(user.id)
    try:
        return await comments.add(user, review_id, body)
    except ReviewNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Review not found") from e
    except CommentNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Comment not found") from e


@router.delete("/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_comment(
    comment_id: CommentId, user: CurrentUser, comments: CommentServiceDep
) -> None:
    """Удалить свой комментарий или чужой под своей рецензией."""
    try:
        await comments.delete(user, comment_id)
    except CommentNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Comment not found") from e
    except CommentForbiddenError as e:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Not your comment") from e


@router.put("/reviews/{review_id}/like")
async def like_review(
    review_id: ReviewId, user: CurrentUser, comments: CommentServiceDep
) -> LikeOut:
    return await _like_review(comments, user, review_id, liked=True)


@router.delete("/reviews/{review_id}/like")
async def unlike_review(
    review_id: ReviewId, user: CurrentUser, comments: CommentServiceDep
) -> LikeOut:
    return await _like_review(comments, user, review_id, liked=False)


@router.put("/comments/{comment_id}/like")
async def like_comment(
    comment_id: CommentId, user: CurrentUser, comments: CommentServiceDep
) -> LikeOut:
    return await _like_comment(comments, user, comment_id, liked=True)


@router.delete("/comments/{comment_id}/like")
async def unlike_comment(
    comment_id: CommentId, user: CurrentUser, comments: CommentServiceDep
) -> LikeOut:
    return await _like_comment(comments, user, comment_id, liked=False)


async def _like_review(
    comments: CommentServiceDep, user: CurrentUser, review_id: int, *, liked: bool
) -> LikeOut:
    try:
        return await comments.like_review(user, review_id, liked)
    except ReviewNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Review not found") from e


async def _like_comment(
    comments: CommentServiceDep, user: CurrentUser, comment_id: int, *, liked: bool
) -> LikeOut:
    try:
        return await comments.like_comment(user, comment_id, liked)
    except CommentNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Comment not found") from e
