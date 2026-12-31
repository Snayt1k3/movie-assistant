import datetime

from pydantic import BaseModel, Field

from common.models.enums import NotificationKind
from schemas.library import TitleShort
from schemas.pagination import Page

# верхняя граница bigint: id больше неё база не примет
MAX_ID = 2**63 - 1


class NotificationOut(BaseModel):
    id: int
    kind: NotificationKind
    title: TitleShort
    # день выхода
    date: datetime.date
    # у фильма этих полей нет; серии, вышедшие в один день, — от first_episode до last_episode
    season: int | None
    first_episode: int | None
    last_episode: int | None
    # какую из этих серий отметит «+1 серия»; None — отметить нечего или раньше есть непросмотренные
    next_episode: int | None
    is_read: bool


class NotificationPage(Page[NotificationOut]):
    # непрочитанных всего, а не на этой странице
    unread: int


class NotificationsReadIn(BaseModel):
    # самое новое из показанных: то, что пришло позже, останется непрочитанным
    up_to_id: int = Field(ge=1, le=MAX_ID)


class UnreadCount(BaseModel):
    unread: int
