"""feed and comments

Лайки и комментарии считаются запросом: сохранённые счётчики расходились бы с правдой,
когда вместе с аккаунтом каскадом удаляются его лайки и комментарии.

Revision ID: a1d6e8f30b92
Revises: f3b7d90e52ac
Create Date: 2026-12-31 23:50:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "a1d6e8f30b92"
down_revision: str | None = "f3b7d90e52ac"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

PARENT_FK = "fk_comments_parent_id_comments"


def upgrade() -> None:
    # партиции закончились на ноябре; дальше их создаёт cron
    op.execute(
        """
        select ensure_activity_events_partition(
            (date_trunc('month', now()) + make_interval(months => n))::date
        ) from generate_series(0, 3) n
        """
    )
    op.drop_column("reviews", "likes_count")
    op.drop_column("reviews", "comments_count")
    op.drop_column("comments", "likes_count")
    # с удалённым аккаунтом не должны пропадать чужие ответы на его комментарии
    op.drop_constraint(PARENT_FK, "comments", type_="foreignkey")
    op.create_foreign_key(
        PARENT_FK, "comments", "comments", ["parent_id"], ["id"], ondelete="SET NULL"
    )


def downgrade() -> None:
    op.drop_constraint(PARENT_FK, "comments", type_="foreignkey")
    op.create_foreign_key(
        PARENT_FK, "comments", "comments", ["parent_id"], ["id"], ondelete="CASCADE"
    )
    for table, column in (
        ("comments", "likes_count"),
        ("reviews", "comments_count"),
        ("reviews", "likes_count"),
    ):
        op.add_column(table, sa.Column(column, sa.Integer(), server_default="0", nullable=False))
