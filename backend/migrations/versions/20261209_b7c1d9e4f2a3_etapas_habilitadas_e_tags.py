"""etapas habilitadas e tags do projeto

Cada projeto passa a escolher um subconjunto das 7 etapas. Projetos existentes
continuam com todas as etapas (backfill). Entram também as tags operacionais:
suspenso, análise com cliente e revisão (R01, R02...).

Revision ID: b7c1d9e4f2a3
Revises: a41d3e7c5b82
Create Date: 2026-12-09 19:30:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "b7c1d9e4f2a3"
down_revision: str | None = "a41d3e7c5b82"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

STAGES_JSON = (
    '["viabilidade","estudo_preliminar","iphan","legal","anteprojeto","executivo","obra_pos_obra"]'
)


def upgrade() -> None:
    op.add_column("projects", sa.Column("enabled_stages", sa.JSON(), nullable=True))
    op.execute(f"UPDATE projects SET enabled_stages = '{STAGES_JSON}' WHERE enabled_stages IS NULL")
    with op.batch_alter_table("projects") as batch:
        batch.alter_column("enabled_stages", existing_type=sa.JSON(), nullable=False)

    op.create_table(
        "project_tags",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("project_id", sa.Integer(), nullable=False),
        sa.Column(
            "kind",
            sa.Enum(
                "suspenso",
                "analise_cliente",
                "revisao",
                name="projecttagkind",
                native_enum=False,
                length=30,
            ),
            nullable=False,
        ),
        sa.Column("number", sa.Integer(), nullable=True),
        sa.Column("started_at", sa.Date(), nullable=False),
        sa.Column("ended_at", sa.Date(), nullable=True),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_project_tags_project_id"), "project_tags", ["project_id"], unique=False
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_project_tags_project_id"), table_name="project_tags")
    op.drop_table("project_tags")
    with op.batch_alter_table("projects") as batch:
        batch.drop_column("enabled_stages")
