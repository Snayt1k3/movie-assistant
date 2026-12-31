import datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, Field

from common.models.enums import ActivityType, FeedKind
from schemas.library import TitleShort
from schemas.review import ReviewOut
from schemas.user import UserShort

EPOCH = datetime.datetime(1970, 1, 1, tzinfo=datetime.UTC)


class FeedCursor(BaseModel):
    """Место в ленте: последнее показанное событие. Для клиента — непрозрачная строка."""

    at: datetime.datetime
    id: int

    def encode(self) -> str:
        return f"{(self.at - EPOCH) // datetime.timedelta(microseconds=1)}_{self.id}"

    @classmethod
    def decode(cls, value: str) -> "FeedCursor":
        at, id_ = value.split("_")
        return cls(at=EPOCH + datetime.timedelta(microseconds=int(at)), id=int(id_))


def _valid_cursor(value: str) -> str:
    try:
        FeedCursor.decode(value)
    except OverflowError as e:
        raise ValueError("Invalid cursor") from e
    return value


class FeedParams(BaseModel):
    # только те, на кого подписан зритель; иначе — все, чьи события ему открыты
    following: bool = False
    # None — события всех видов
    kind: FeedKind | None = None
    limit: int = Field(20, ge=1, le=50)
    # next_cursor прошлой страницы
    cursor: (
        Annotated[str, Field(pattern=r"^\d{1,17}_\d{1,18}$"), AfterValidator(_valid_cursor)] | None
    ) = None


class EpisodeRef(BaseModel):
    season: int
    number: int


class FeedEvent(BaseModel):
    id: int
    actor: UserShort
    created_at: datetime.datetime


class WatchedEvent(FeedEvent):
    kind: Literal[ActivityType.watched_episode] = ActivityType.watched_episode
    title: TitleShort
    # от какой до какой серии; одна серия — first и last совпадают
    first: EpisodeRef
    last: EpisodeRef


class CompletedEvent(FeedEvent):
    kind: Literal[ActivityType.completed] = ActivityType.completed
    title: TitleShort
    # текущая оценка автора
    rating: int | None


class RatedEvent(FeedEvent):
    kind: Literal[ActivityType.rated] = ActivityType.rated
    title: TitleShort
    rating: int


class ReviewedEvent(FeedEvent):
    kind: Literal[ActivityType.reviewed] = ActivityType.reviewed
    review: ReviewOut
    # кадр из фильма для карточки
    backdrop_path: str | None


class PlannedEvent(FeedEvent):
    kind: Literal[ActivityType.planned] = ActivityType.planned
    # первые несколько; всего — total
    titles: list[TitleShort]
    total: int


FeedItem = Annotated[
    WatchedEvent | CompletedEvent | RatedEvent | ReviewedEvent | PlannedEvent,
    Field(discriminator="kind"),
]


class FeedPage(BaseModel):
    items: list[FeedItem]
    # null — дальше ничего нет
    next_cursor: str | None
