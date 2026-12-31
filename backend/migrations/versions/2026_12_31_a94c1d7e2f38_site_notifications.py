"""site notifications

Уведомления показываем только на сайте: очередь доставки не нужна, нужна отметка о прочтении.

Revision ID: a94c1d7e2f38
Revises: e3b96d2f5a70
Create Date: 2026-12-31 12:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "a94c1d7e2f38"
down_revision: str | None = "e3b96d2f5a70"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_index("ix_notifications_due", table_name="notifications")
    op.drop_column("notifications", "scheduled_at")
    op.drop_column("notifications", "sent_at")
    op.drop_column("notifications", "failed_attempts")
    op.drop_column("notifications", "last_error")
    op.add_column("notifications", sa.Column("read_at", sa.DateTime(timezone=True), nullable=True))
    op.create_index("ix_notifications_user", "notifications", ["user_id", sa.text("id desc")])
    op.add_column(
        "users",
        sa.Column("notify_releases", sa.Boolean(), server_default=sa.text("true"), nullable=False),
    )


def downgrade() -> None:
    op.drop_column("users", "notify_releases")
    op.drop_index("ix_notifications_user", table_name="notifications")
    op.drop_column("notifications", "read_at")
    op.add_column("notifications", sa.Column("last_error", sa.Text(), nullable=True))
    op.add_column(
        "notifications",
        sa.Column("failed_attempts", sa.SmallInteger(), server_default="0", nullable=False),
    )
    op.add_column("notifications", sa.Column("sent_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column(
        "notifications",
        sa.Column(
            "scheduled_at",
            sa.DateTime(timezone=True),
            # только чтобы заполнить уже созданные уведомления
            server_default=sa.text("now()"),
            nullable=False,
        ),
    )
    op.alter_column("notifications", "scheduled_at", server_default=None)
    op.create_index(
        "ix_notifications_due",
        "notifications",
        ["scheduled_at"],
        postgresql_where=sa.text("sent_at is null"),
    )
