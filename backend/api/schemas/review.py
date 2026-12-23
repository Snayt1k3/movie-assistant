import datetime
from typing import Annotated, Self

from pydantic import BaseModel, Field, StringConstraints

from common.models.enums import Visibility
from common.repositories.social import ReviewRow
from schemas.library import LibraryItemOut, TitleShort
from schemas.user import UserShort

# Пока спойлер — просто флаг. spoiler_rank задуман как номер серии (progress_rank), после
# которой текст можно читать без спойлеров; флаг кладём как 1, точный rank — позже, с лентой.
SPOILER_RANK = 1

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
