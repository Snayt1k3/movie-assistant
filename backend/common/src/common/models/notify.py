import datetime

from sqlalchemy import ForeignKey, Index, Text, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from common.models.base import Base, CreatedAtMixin, IdMixin


class Notification(IdMixin, CreatedAtMixin, Base):
    """Уведомление на сайте: показывается под колокольчиком."""

    __tablename__ = "notifications"
    __table_args__ = (Index("ix_notifications_user", "user_id", text("id desc")),)

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    kind: Mapped[str] = mapped_column(Text)  # NotificationKind
    payload: Mapped[dict] = mapped_column(JSONB)
    # не даёт создать одно и то же уведомление дважды
    dedup_key: Mapped[str] = mapped_column(Text, unique=True)
    read_at: Mapped[datetime.datetime | None]
