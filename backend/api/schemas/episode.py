import datetime
import enum
from typing import Self

from pydantic import BaseModel

from common.models import Episode


class EpisodeOut(BaseModel):
    id: int
    season: int
    number: int
    name: str | None
    # TMDB знает только день выхода, поэтому дата без времени и без перевода в пояс зрителя:
    # иначе у западных поясов серия уехала бы на день назад
    air_date: datetime.date | None
    runtime_min: int | None

    @classmethod
    def from_episode(cls, episode: Episode) -> Self:
        air_date = episode.air_date
        return cls(
            id=episode.id,
            season=episode.season,
            number=episode.number,
            name=episode.name,
            air_date=air_date.astimezone(datetime.UTC).date() if air_date else None,
            runtime_min=episode.runtime_min,
        )


class EpisodeState(enum.StrEnum):
    # ещё не вышла или дата неизвестна: отметить нельзя
    upcoming = "upcoming"
    # вышла, но не отмечена
    aired = "aired"
    watched = "watched"


class SeasonOut(BaseModel):
    season: int
    episodes: int
    # сколько серий можно отметить, вместе с отмеченными
    aired: int
    watched: int


class SeasonEpisode(BaseModel):
    episode: EpisodeOut
    state: EpisodeState
