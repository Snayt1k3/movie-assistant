"""user_episodes.watched_at nullable

Revision ID: 8c2e5f7a1d94
Revises: 4b7d90e3c1a8
Create Date: 2026-12-12 19:00:00.000000

"""

from collections.abc import Sequence

from alembic import op

revision: str = "8c2e5f7a1d94"
down_revision: str | None = "4b7d90e3c1a8"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # у перенесённых с других сайтов серий дата просмотра неизвестна
    op.alter_column("user_episodes", "watched_at", nullable=True)


def downgrade() -> None:
    op.execute("update user_episodes set watched_at = now() where watched_at is null")
    op.alter_column("user_episodes", "watched_at", nullable=False)
