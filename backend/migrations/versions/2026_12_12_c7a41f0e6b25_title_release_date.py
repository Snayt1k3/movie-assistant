"""title release date

Revision ID: c7a41f0e6b25
Revises: 8c2e5f7a1d94
Create Date: 2026-12-12 20:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "c7a41f0e6b25"
down_revision: str | None = "8c2e5f7a1d94"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("titles", sa.Column("release_date", sa.Date(), nullable=True))
    op.create_index(
        "ix_titles_release_date",
        "titles",
        ["release_date"],
        postgresql_where=sa.text("release_date is not null"),
    )


def downgrade() -> None:
    op.drop_index("ix_titles_release_date", table_name="titles")
    op.drop_column("titles", "release_date")
