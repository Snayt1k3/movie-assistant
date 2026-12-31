from typing import Annotated, Self

from fastapi import Path
from pydantic import BaseModel, Field, StringConstraints, model_validator
from utils.genres import Genre

from common.models.enums import TitleCategory
from common.repositories.catalog import CatalogSort
from schemas.library import LibraryItemOut, TitleShort
from schemas.pagination import PageParams
from schemas.review import ReviewOut

# верхняя граница — bigint в базе
TitleId = Annotated[int, Path(ge=1, le=2**63 - 1)]
EpisodeId = Annotated[int, Path(ge=1, le=2**63 - 1)]
# smallint в базе
SeasonNumber = Annotated[int, Path(ge=0, le=2**15 - 1)]

SearchQuery = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)]
Year = Annotated[int, Field(ge=1870, le=2100)]


class TitleSearchParams(BaseModel):
    q: SearchQuery
    limit: int = Field(20, ge=1, le=50)


class TitleSearchItem(BaseModel):
    title: TitleShort
    # запись в библиотеке зрителя; None, если тайтла там нет или зритель не вошёл
    entry: LibraryItemOut | None


class CatalogParams(PageParams):
    # с запросом порядок — по совпадению с названием, sort не действует
    q: SearchQuery | None = None
    sort: CatalogSort = CatalogSort.popular
    category: TitleCategory | None = None
    # несколько жанров — тайтл должен подходить под каждый
    genre: list[Genre] = Field([], max_length=len(Genre))
    # код ISO 3166-1
    country: Annotated[str, StringConstraints(pattern="^[A-Z]{2}$")] | None = None
    year_from: Year | None = None
    year_to: Year | None = None
    rating_from: float | None = Field(None, ge=0, le=10)

    @model_validator(mode="after")
    def _valid_years(self) -> Self:
        if self.year_from and self.year_to and self.year_to < self.year_from:
            raise ValueError("'year_to' must not be earlier than 'year_from'")
        return self


class CatalogItem(TitleSearchItem):
    # средняя оценка на TMDB
    ext_rating: float | None


class TitleFull(TitleShort):
    overview: str | None
    runtime_min: int | None
    backdrop_path: str | None
    genres: list[str]
    # средняя оценка на TMDB
    ext_rating: float | None


class TitlePageOut(BaseModel):
    title: TitleFull
    # запись в библиотеке зрителя, как в TitleSearchItem
    entry: LibraryItemOut | None
    # рецензия зрителя; чужие — GET /titles/{id}/reviews
    review: ReviewOut | None
