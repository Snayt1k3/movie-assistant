from dataclasses import dataclass

from sqlalchemy import ColumnElement, exists, false, func, or_, select
from sqlalchemy.orm import InstrumentedAttribute, aliased

from common.models import Follow, ProviderAccount, RefreshToken, User
from common.models.enums import Visibility
from common.repositories.base import SQLAlchemyRepository


@dataclass(frozen=True, slots=True)
class UserRow:
    user: User
    # подписан ли на человека зритель
    is_following: bool


def followed_by(viewer_id: int | None, user_id: InstrumentedAttribute[int]) -> ColumnElement[bool]:
    if viewer_id is None:
        return false()
    # псевдоним: во внешнем запросе может быть своя Follow
    follow = aliased(Follow)
    return exists().where(follow.follower_id == viewer_id, follow.followee_id == user_id)


class UserRepo(SQLAlchemyRepository[User]):
    model = User

    async def list_timezones(self) -> list[str]:
        """Часовые пояса пользователей без повторов."""
        stmt = select(self.model.timezone).where(self.model.deleted_at.is_(None)).distinct()
        res = await self.session.execute(stmt)
        return list(res.scalars().all())

    async def search(self, query: str, viewer_id: int, *, limit: int, offset: int) -> list[UserRow]:
        """
        Поиск по части username или имени, кроме самого ищущего и профилей «только я».

        Сначала точный username, затем начинающиеся с запроса, затем остальные.
        """
        names = (self.model.username, self.model.display_name)
        starts = or_(*(name.istartswith(query, autoescape=True) for name in names))
        stmt = (
            select(self.model, followed_by(viewer_id, self.model.id))
            .where(
                or_(*(name.icontains(query, autoescape=True) for name in names)),
                self.model.id != viewer_id,
                self.model.deleted_at.is_(None),
                self.model.profile_visibility != Visibility.private,
            )
            # username бывает null, тогда и сравнения с ним — null
            .order_by(
                func.coalesce(self.model.username == query, False).desc(),
                func.coalesce(starts, False).desc(),
                func.lower(self.model.display_name),
                self.model.id,
            )
            .limit(limit)
            .offset(offset)
        )
        res = await self.session.execute(stmt)
        return [UserRow(*row) for row in res.tuples()]


class RefreshTokenRepo(SQLAlchemyRepository[RefreshToken]):
    model = RefreshToken


class ProviderAccountRepo(SQLAlchemyRepository[ProviderAccount]):
    model = ProviderAccount
