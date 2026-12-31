from deps import CurrentUser, ReviewServiceDep
from exceptions import ReviewNotFoundError, TitleNotFoundError
from fastapi import APIRouter, HTTPException, status
from schemas.review import ReviewPutIn, ReviewSavedOut
from schemas.title import TitleId

router = APIRouter(prefix="/users/me/reviews/{title_id}", tags=["reviews"])


@router.put("")
async def put_review(
    title_id: TitleId, body: ReviewPutIn, user: CurrentUser, reviews: ReviewServiceDep
) -> ReviewSavedOut:
    """Написать рецензию на тайтл или переписать свою. Оценка сохраняется в библиотеку."""
    try:
        return await reviews.put(user, title_id, body)
    except TitleNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Title not found") from e


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def delete_review(title_id: TitleId, user: CurrentUser, reviews: ReviewServiceDep) -> None:
    try:
        await reviews.delete(user, title_id)
    except ReviewNotFoundError as e:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Review not found") from e
