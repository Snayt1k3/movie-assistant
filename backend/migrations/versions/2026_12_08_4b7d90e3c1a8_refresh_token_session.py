"""refresh token session

Revision ID: 4b7d90e3c1a8
Revises: 5f1c2a9e7b3d
Create Date: 2026-12-08 13:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "4b7d90e3c1a8"
down_revision: str | None = "5f1c2a9e7b3d"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # у каждого уже выданного токена будет своя сессия
    op.add_column(
        "refresh_tokens",
        sa.Column(
            "session_id", sa.Uuid(), server_default=sa.text("gen_random_uuid()"), nullable=False
        ),
    )


def downgrade() -> None:
    op.drop_column("refresh_tokens", "session_id")
