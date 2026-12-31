"""title vote count

Revision ID: e3b96d2f5a70
Revises: c7a41f0e6b25
Create Date: 2026-12-12 21:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "e3b96d2f5a70"
down_revision: str | None = "c7a41f0e6b25"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("titles", sa.Column("vote_count", sa.Integer(), nullable=True))


def downgrade() -> None:
    op.drop_column("titles", "vote_count")
