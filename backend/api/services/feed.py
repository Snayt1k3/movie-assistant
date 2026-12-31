from collections.abc import Callable

from schemas.feed import (
    CompletedEvent,
    EpisodeRef,
    FeedCursor,
    FeedItem,
    FeedPage,
    FeedParams,
    PlannedEvent,
    RatedEvent,
    ReviewedEvent,
    WatchedEvent,
)
from schemas.library import TitleShort
from schemas.review import ReviewOut
from schemas.user import UserShort

from common.interfaces import AbstractUow
from common.models import Title, UserTitle
from common.models.enums import ActivityType, LibraryStatus
from common.repositories.social import FeedRow, ReviewRow

# сколько тайтлов показывает событие «запланировано»
PLANNED_SHOWN = 6


class FeedService:
    """Лента: что делали другие люди."""

    def __init__(self, uow: Callable[[], AbstractUow]):
        self.uow = uow

    async def get_page(self, user_id: int, params: FeedParams) -> FeedPage:
        cursor = FeedCursor.decode(params.cursor) if params.cursor else None
        async with self.uow() as uow:
            rows = await uow.activity_events.list_feed(
                user_id,
                following_only=params.following,
                kind=params.kind,
                before=(cursor.at, cursor.id) if cursor else None,
                limit=params.limit + 1,
            )
            shown = rows[: params.limit]
            reviews = await self._reviews(uow, user_id, shown)
            planned = await self._planned(uow, shown)

        next_cursor = None
        if len(rows) > params.limit:
            last = shown[-1].event
            next_cursor = FeedCursor(at=last.created_at, id=last.id).encode()
        items = [_to_item(row, reviews, planned) for row in shown]
        return FeedPage(items=[item for item in items if item], next_cursor=next_cursor)

    @staticmethod
    async def _reviews(
        uow: AbstractUow, viewer_id: int, rows: list[FeedRow]
    ) -> dict[int, ReviewRow]:
        ids = [row.event.subject_id for row in rows if row.event.type == ActivityType.reviewed]
        found = await uow.reviews.list_visible(ids, viewer_id)
        return {row.review.id: row for row in found}

    @staticmethod
    async def _planned(uow: AbstractUow, rows: list[FeedRow]) -> dict[int, list[Title]]:
        """Тайтлы событий «запланировано», которые и сейчас в планах: {id события: тайтлы}."""
        events = [row.event for row in rows if row.event.type == ActivityType.planned]
        if not events:
            return {}
        title_ids = {id_ for event in events for id_ in event.payload["title_ids"]}
        entries: list[UserTitle] = await uow.user_titles.find_many(
            user_id__in={event.actor_id for event in events},
            title_id__in=title_ids,
            status=LibraryStatus.planned,
        )
        still = {(entry.user_id, entry.title_id) for entry in entries}
        titles = {t.id: t for t in await uow.titles.find_many(id__in=title_ids)}
        return {
            event.id: [
                titles[id_]
                for id_ in event.payload["title_ids"]
                if (event.actor_id, id_) in still and id_ in titles
            ]
            for event in events
        }


def _to_item(
    row: FeedRow, reviews: dict[int, ReviewRow], planned: dict[int, list[Title]]
) -> FeedItem | None:
    """None — пока собирали страницу, событие потеряло смысл: рецензию удалили и т. п."""
    event = row.event
    base = {
        "id": event.id,
        "actor": UserShort.model_validate(row.actor),
        "created_at": event.created_at,
    }
    match event.type:
        case ActivityType.watched_episode:
            return WatchedEvent(
                **base,
                title=TitleShort.model_validate(row.title),
                first=EpisodeRef(**event.payload["first"]),
                last=EpisodeRef(**event.payload["last"]),
            )
        case ActivityType.completed:
            return CompletedEvent(
                **base, title=TitleShort.model_validate(row.title), rating=row.rating
            )
        case ActivityType.rated:
            return RatedEvent(**base, title=TitleShort.model_validate(row.title), rating=row.rating)
        case ActivityType.reviewed:
            review = reviews.get(event.subject_id)
            if review is None:
                return None
            return ReviewedEvent(
                **base,
                review=ReviewOut.from_row(review),
                backdrop_path=review.title.backdrop_path,
            )
        case ActivityType.planned:
            titles = planned[event.id]
            if not titles:
                return None
            shown = [TitleShort.model_validate(title) for title in titles[:PLANNED_SHOWN]]
            return PlannedEvent(**base, titles=shown, total=len(titles))
        case _:
            return None
