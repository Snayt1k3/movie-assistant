import datetime
from typing import Annotated, Self

from fastapi import Path
from pydantic import BaseModel, Field, StringConstraints

from common.repositories.social import CommentRow
from schemas.user import UserShort

# верхняя граница bigint: id больше неё база не примет
MAX_ID = 2**63 - 1

CommentId = Annotated[int, Path(ge=1, le=MAX_ID)]
CommentBody = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2_000)
]


class CommentOut(BaseModel):
    id: int
    author: UserShort
    # кому это ответ; null — не ответ или тот комментарий удалён
    reply_to: UserShort | None
    body: str
    has_spoilers: bool
    created_at: datetime.datetime
    likes: int
    is_liked: bool
    can_delete: bool

    @classmethod
    def from_row(cls, row: CommentRow, *, can_delete: bool) -> Self:
        comment = row.comment
        return cls(
            id=comment.id,
            author=UserShort.model_validate(row.author),
            reply_to=UserShort.model_validate(row.reply_to) if row.reply_to else None,
            body=comment.body,
            has_spoilers=comment.spoiler_rank > 0,
            created_at=comment.created_at,
            likes=row.likes,
            is_liked=row.is_liked,
            can_delete=can_delete,
        )


class CommentIn(BaseModel):
    body: CommentBody
    has_spoilers: bool = False
    # id комментария к этой же рецензии, на который отвечают
    reply_to: int | None = Field(None, ge=1, le=MAX_ID)


class LikeOut(BaseModel):
    likes: int
    is_liked: bool
