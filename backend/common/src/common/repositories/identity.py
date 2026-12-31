from dataclasses import dataclass

from sqlalchemy import exists, func, or_, select

from common.models import Follow, ProviderAccount, RefreshToken, User
from common.models.enums import Visibility
from common.repositories.base import SQLAlchemyRepository


@dataclass(frozen=True, slots=True)
class UserSearchRow:
    user: User
    is_following: bool


class UserRepo(SQLAlchemyRepository[User]):
    model = User

    async def list_timezones(self) -> list[str]:
        """Часовые пояса пользователей без повторов."""
        stmt = select(self.model.timezone).where(self.model.deleted_at.is_(None)).distinct()
        res = await self.session.execute(stmt)
        return list(res.scalars().all())

    async def search(
        self, query: str, viewer_id: int, *, limit: int, offset: int
    ) -> list[UserSearchRow]:
        """
        Поиск по части username или имени, кроме самого ищущего и профилей «только я».

        Сначала точный username, затем начинающиеся с запроса, затем остальные.
        """
        names = (self.model.username, self.model.display_name)
        is_following = exists().where(
            Follow.follower_id == viewer_id, Follow.followee_id == self.model.id
        )
        starts = or_(*(name.istartswith(query, autoescape=True) for name in names))
        stmt = (
            select(self.model, is_following)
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
        return [UserSearchRow(*row) for row in res.tuples()]


class RefreshTokenRepo(SQLAlchemyRepository[RefreshToken]):
    model = RefreshToken


class ProviderAccountRepo(SQLAlchemyRepository[ProviderAccount]):
    model = ProviderAccount
