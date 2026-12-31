import datetime
from collections.abc import Callable

from exceptions import ReviewNotFoundError, TitleNotFoundError
from schemas.library import LibraryItemOut
from schemas.pagination import Page, PageParams
from schemas.review import SPOILER_RANK, ReviewOut, ReviewPutIn, ReviewSavedOut

from common.interfaces import AbstractUow
from common.models import User, UserTitle
from common.models.enums import LibraryStatus
from services.activity import ActivityRecorder


class ReviewService:
    """Рецензии: одна живая на пользователя и тайтл, удаление мягкое."""

    def __init__(self, uow: Callable[[], AbstractUow]):
        self.uow = uow

    async def list_for_title(
        self, title_id: int, viewer: User | None, params: PageParams
    ) -> Page[ReviewOut]:
        """Чужие рецензии на тайтл, новые первыми. Свою зритель получает со страницей тайтла."""
        async with self.uow() as uow:
            if await uow.titles.find_one(id=title_id) is None:
                raise TitleNotFoundError
            rows = await uow.reviews.list_for_title(
                title_id,
                viewer.id if viewer else None,
                limit=params.limit + 1,
                offset=params.offset,
            )

        return Page(
            items=[ReviewOut.from_row(row) for row in rows[: params.limit]],
            has_more=len(rows) > params.limit,
        )

    async def put(self, user: User, title_id: int, body: ReviewPutIn) -> ReviewSavedOut:
        async with self.uow() as uow:
            title = await uow.titles.find_one(id=title_id)
            if title is None:
                raise TitleNotFoundError

            # оценку не прислали — не трогаем, null — стираем
            if "rating" in body.model_fields_set:
                entry = await self._set_rating(uow, user.id, title_id, body.rating)
            else:
                entry = await uow.user_titles.find_one(user_id=user.id, title_id=title_id)

            await uow.reviews.upsert(
                user.id,
                title_id,
                body=body.body,
                spoiler_rank=SPOILER_RANK if body.has_spoilers else 0,
                visibility=body.visibility,
            )
            row = await uow.reviews.find_row(user.id, title_id)
            assert row is not None  # только что записали в этой же транзакции
            await ActivityRecorder(uow, user.id).reviewed(title_id, row.review.id, body.visibility)

        return ReviewSavedOut(
            review=ReviewOut.from_row(row),
            entry=LibraryItemOut.from_entry(entry, title) if entry else None,
        )

    async def delete(self, user: User, title_id: int) -> None:
        async with self.uow() as uow:
            deleted = await uow.reviews.update_many(
                {"user_id": user.id, "title_id": title_id, "deleted_at": None},
                deleted_at=datetime.datetime.now(datetime.UTC),
            )
        if not deleted:
            raise ReviewNotFoundError

    @staticmethod
    async def _set_rating(
        uow: AbstractUow, user_id: int, title_id: int, rating: int | None
    ) -> UserTitle | None:
        """Оценка живёт в библиотеке. Тайтла там нет — добавляем как «просмотрено»."""
        entry = await uow.user_titles.find_one(user_id=user_id, title_id=title_id)
        if entry is not None:
            return await uow.user_titles.update_entry(user_id, title_id, rating=rating)
        if rating is None:
            return None

        now = datetime.datetime.now(datetime.UTC)
        await uow.user_titles.add_ignore_conflict(user_id, title_id)
        return await uow.user_titles.update_entry(
            user_id,
            title_id,
            status=LibraryStatus.completed,
            rating=rating,
            started_at=now,
            finished_at=now,
        )
