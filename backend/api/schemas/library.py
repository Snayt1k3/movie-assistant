import datetime
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from common.models import Title, UserTitle
from common.models.enums import LibraryStatus, TitleCategory, TitleStatus, TitleType
from common.repositories.tracking import LibrarySort
from schemas.pagination import PageParams


class TitleShort(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    type: TitleType
    category: TitleCategory
    title_ru: str
    title_orig: str | None
    slug: str | None
    year: int | None
    status: TitleStatus
    poster_path: str | None
    episodes_total: int | None


class LibraryItemOut(BaseModel):
    title: TitleShort
    status: LibraryStatus
    rating: int | None
    is_favorite: bool
    episodes_watched: int
    rewatch_count: int
    started_at: datetime.datetime | None
    finished_at: datetime.datetime | None
    updated_at: datetime.datetime

    @classmethod
    def from_entry(cls, entry: UserTitle, title: Title) -> Self:
        return cls(
            title=TitleShort.model_validate(title),
            status=entry.status,
            rating=entry.rating,
            is_favorite=entry.is_favorite,
            episodes_watched=entry.episodes_watched,
            rewatch_count=entry.rewatch_count,
            started_at=entry.started_at,
            finished_at=entry.finished_at,
            updated_at=entry.updated_at,
        )


class LibraryPutIn(BaseModel):
    status: LibraryStatus = LibraryStatus.planned


class LibraryUpdateIn(BaseModel):
    """Частичное обновление записи: меняются только переданные поля."""

    status: LibraryStatus | None = None
    # null стирает оценку
    rating: int | None = Field(None, ge=1, le=10)
    is_favorite: bool | None = None

    @model_validator(mode="after")
    def _no_null_for_required(self) -> Self:
        for name in ("status", "is_favorite"):
            if name in self.model_fields_set and getattr(self, name) is None:
                raise ValueError(f"{name} cannot be null")
        return self


class LibraryParams(PageParams):
    status: LibraryStatus | None = None
    favorite: bool | None = None
    sort: LibrarySort = LibrarySort.updated
