"""index for the feed of all people

Revision ID: c5e2a7d419f3
Revises: a1d6e8f30b92
Create Date: 2026-12-31 23:55:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "c5e2a7d419f3"
down_revision: str | None = "a1d6e8f30b92"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_index(
        "ix_activity_events_recent",
        "activity_events",
        [sa.text("created_at desc"), sa.text("id desc")],
        postgresql_where=sa.text("hidden_at is null"),
    )


def downgrade() -> None:
    op.drop_index("ix_activity_events_recent", table_name="activity_events")
