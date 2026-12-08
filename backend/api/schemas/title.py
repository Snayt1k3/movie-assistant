from typing import Annotated

from fastapi import Path
from pydantic import BaseModel, Field, StringConstraints

from schemas.library import LibraryItemOut, TitleShort

# верхняя граница — bigint в базе
TitleId = Annotated[int, Path(ge=1, le=2**63 - 1)]


class TitleSearchParams(BaseModel):
    q: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)]
    limit: int = Field(20, ge=1, le=50)


class TitleSearchItem(BaseModel):
    title: TitleShort
    # запись в библиотеке зрителя; None, если тайтла там нет или зритель не вошёл
    entry: LibraryItemOut | None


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
