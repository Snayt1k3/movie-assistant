import datetime
import enum
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from common.models.enums import LibraryStatus
from schemas.episode import EpisodeOut, EpisodeState
from schemas.library import LibraryItemOut, TitleShort

# календарь на месяц — это 6 недель
CALENDAR_MAX_DAYS = 42
# заодно спасает от переполнения даты при прибавлении дня
MIN_DATE = datetime.date(1900, 1, 1)
MAX_DATE = datetime.date(2100, 1, 1)


class UpNextParams(BaseModel):
    limit: int = Field(20, ge=1, le=50)


class UpNextItem(BaseModel):
    entry: LibraryItemOut
    # широкий кадр, в списках библиотеки он не нужен
    backdrop_path: str | None
    # её отметит «+1 серия»
    episode: EpisodeOut
    # сколько вышедших серий не посмотрено, вместе с этой
    episodes_left: int
    # серия вышла недавно
    is_new: bool


class CalendarParams(BaseModel):
    """Промежуток календаря, обе даты включительно."""

    model_config = ConfigDict(validate_by_name=True, validate_by_alias=True)

    date_from: datetime.date = Field(alias="from", ge=MIN_DATE, le=MAX_DATE)
    date_to: datetime.date = Field(alias="to", ge=MIN_DATE, le=MAX_DATE)

    @model_validator(mode="after")
    def _valid_range(self) -> Self:
        if self.date_to < self.date_from:
            raise ValueError("'to' must not be earlier than 'from'")
        if (self.date_to - self.date_from).days >= CALENDAR_MAX_DAYS:
            raise ValueError(f"range must not exceed {CALENDAR_MAX_DAYS} days")
        return self


class CalendarItem(BaseModel):
    title: TitleShort
    episode: EpisodeOut
    state: EpisodeState


class ReleaseItem(BaseModel):
    """Премьера: фильм или первая серия сезона."""

    title: TitleShort
    date: datetime.date
    # у фильма — null
    season: int | None
    # статус в библиотеке пользователя; None, если тайтла там нет
    library_status: LibraryStatus | None


class Releases(BaseModel):
    # уже вышли, последние первыми
    recent: list[ReleaseItem]
    # ещё выйдут, ближайшие первыми
    upcoming: list[ReleaseItem]


class WatchPeriod(enum.StrEnum):
    # последние 7 и 30 дней вместе с сегодняшним
    week = "week"
    month = "month"
    # последние 12 месяцев вместе с текущим
    year = "year"


class WatchStatsParams(BaseModel):
    period: WatchPeriod = WatchPeriod.month


class WatchTotals(BaseModel):
    minutes: int
    episodes: int
    movies: int


class WatchBucket(WatchTotals):
    # день, для года — первое число месяца; по поясу пользователя
    date: datetime.date


class WatchStats(BaseModel):
    period: WatchPeriod
    total: WatchTotals
    # столбики графика по порядку, пустые тоже
    buckets: list[WatchBucket]
