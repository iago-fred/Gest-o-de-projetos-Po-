"""eventos de agenda da equipe

Revision ID: 9f2c7a1d4b6e
Revises: bda5126e450f
Create Date: 2026-12-08 09:30:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "9f2c7a1d4b6e"
down_revision: str | None = "bda5126e450f"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "agenda_events",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("event_date", sa.Date(), nullable=False),
        sa.Column("start_time", sa.Time(), nullable=True),
        sa.Column("end_time", sa.Time(), nullable=True),
        sa.Column(
            "created_by_id",
            sa.Integer(),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
    )
    op.create_index("ix_agenda_events_event_date", "agenda_events", ["event_date"])
    op.create_index("ix_agenda_events_created_by_id", "agenda_events", ["created_by_id"])

    op.create_table(
        "agenda_event_participants",
        sa.Column(
            "event_id",
            sa.Integer(),
            sa.ForeignKey("agenda_events.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column(
            "user_id",
            sa.Integer(),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            primary_key=True,
        ),
    )


def downgrade() -> None:
    op.drop_table("agenda_event_participants")
    op.drop_index("ix_agenda_events_created_by_id", table_name="agenda_events")
    op.drop_index("ix_agenda_events_event_date", table_name="agenda_events")
    op.drop_table("agenda_events")
