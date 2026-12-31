"""episode number integer

TMDB нумерует серии ежедневных шоу датой (20260508): в smallint такой номер не помещается,
а в прежнем rank (season * 100000 + number) он перекрывал следующие сезоны.

Revision ID: e4a9c6d20b71
Revises: d15f8c3b6a47
Create Date: 2026-12-31 23:30:00.000000

"""

from collections.abc import Sequence

from alembic import op

revision: str = "e4a9c6d20b71"
down_revision: str | None = "d15f8c3b6a47"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # одной командой, чтобы таблица с миллионами серий переписалась один раз;
    # вместе с колонкой rank удаляется и её индекс
    op.execute(
        """
        alter table episodes
            drop column rank,
            alter column number type integer,
            add column rank bigint not null
                generated always as (season::bigint * 100000000 + number) stored
        """
    )
    op.create_index("ix_episodes_title_rank", "episodes", ["title_id", "rank"])
    op.execute(
        """
        alter table user_titles
            alter column progress_rank type bigint
            using progress_rank / 100000 * 100000000::bigint + progress_rank % 100000
        """
    )


def downgrade() -> None:
    # номера-даты в smallint не помещаются; отметки об их просмотре удалятся каскадом
    op.execute("delete from episodes where number > 32767")
    op.execute(
        """
        alter table user_titles
            alter column progress_rank type integer
            using progress_rank / 100000000 * 100000 + least(progress_rank % 100000000, 99999)
        """
    )
    op.execute(
        """
        alter table episodes
            drop column rank,
            alter column number type smallint,
            add column rank integer not null
                generated always as (season::int * 100000 + number::int) stored
        """
    )
    op.create_index("ix_episodes_title_rank", "episodes", ["title_id", "rank"])
