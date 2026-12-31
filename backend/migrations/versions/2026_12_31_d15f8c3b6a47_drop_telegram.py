"""drop telegram

Вход только по почте и паролю, поэтому они обязательны.

Revision ID: d15f8c3b6a47
Revises: b7e2f4a80c15
Create Date: 2026-12-31 23:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "d15f8c3b6a47"
down_revision: str | None = "b7e2f4a80c15"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # пользователь без почты или пароля остановит миграцию: войти он всё равно не смог бы
    op.alter_column("users", "email", nullable=False)
    op.alter_column("users", "password_hash", nullable=False)
    op.drop_constraint(op.f("uq_users_telegram_id"), "users", type_="unique")
    op.drop_column("users", "telegram_id")


def downgrade() -> None:
    op.add_column("users", sa.Column("telegram_id", sa.BigInteger(), nullable=True))
    op.create_unique_constraint(op.f("uq_users_telegram_id"), "users", ["telegram_id"])
    op.alter_column("users", "password_hash", nullable=True)
    op.alter_column("users", "email", nullable=True)
