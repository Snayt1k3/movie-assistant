import datetime
from typing import Annotated, Self

from fastapi import Path
from pydantic import BaseModel, Field, StringConstraints

from common.models.enums import Visibility
from common.repositories.social import ReviewRow
from schemas.library import LibraryItemOut, TitleShort
from schemas.user import UserShort

# Спойлер — просто флаг: автор предупреждает о нём, а о какой серии речь, не указывает.
SPOILER_RANK = 1

# верхняя граница — bigint в базе
ReviewId = Annotated[int, Path(ge=1, le=2**63 - 1)]

ReviewBody = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=20_000)
]


class ReviewOut(BaseModel):
    id: int
    author: UserShort
    title: TitleShort
    body: str
    has_spoilers: bool
    visibility: Visibility
    # оценка автора в его библиотеке
    rating: int | None
    created_at: datetime.datetime
    edited_at: datetime.datetime | None
    likes: int
    comments: int
    # поставил ли лайк зритель
    is_liked: bool

    @classmethod
    def from_row(cls, row: ReviewRow) -> Self:
        review = row.review
        return cls(
            id=review.id,
            author=UserShort.model_validate(row.author),
            title=TitleShort.model_validate(row.title),
            body=review.body,
            has_spoilers=review.spoiler_rank > 0,
            visibility=review.visibility,
            rating=row.rating,
            created_at=review.created_at,
            edited_at=review.edited_at,
            likes=row.likes,
            comments=row.comments,
            is_liked=row.is_liked,
        )


class ReviewPutIn(BaseModel):
    body: ReviewBody
    has_spoilers: bool = False
    visibility: Visibility = Visibility.public
    # Оценка пишется в библиотеку. Не передана — не трогаем, null — стираем.
    # Тайтла нет в библиотеке — он добавится как «просмотрено».
    rating: int | None = Field(None, ge=1, le=10)


class ReviewSavedOut(BaseModel):
    review: ReviewOut
    # запись библиотеки после сохранения: оценка могла поменяться или тайтл добавиться
    entry: LibraryItemOut | None
