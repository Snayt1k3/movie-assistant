from sqlalchemy import select

from common.models import ProviderAccount, RefreshToken, User
from common.repositories.base import SQLAlchemyRepository


class UserRepo(SQLAlchemyRepository[User]):
    model = User

    async def list_timezones(self) -> list[str]:
        """Часовые пояса пользователей без повторов."""
        stmt = select(self.model.timezone).where(self.model.deleted_at.is_(None)).distinct()
        res = await self.session.execute(stmt)
        return list(res.scalars().all())


class RefreshTokenRepo(SQLAlchemyRepository[RefreshToken]):
    model = RefreshToken


class ProviderAccountRepo(SQLAlchemyRepository[ProviderAccount]):
    model = ProviderAccount
