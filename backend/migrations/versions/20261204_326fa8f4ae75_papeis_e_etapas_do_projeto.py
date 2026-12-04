"""papeis e etapas do projeto

- `Role`: `membro` vira `colaborador` e entra o papel `socio` (mesmas permissões na API).
- `project_stages`: as 7 etapas de cada projeto, com início/término/conclusão.
  O antigo `projects.stage_deadline` é migrado para o `end_date` da etapa atual.

Revision ID: 326fa8f4ae75
Revises: 33ac864fa04f
Create Date: 2026-12-04 12:54:46.998532
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "326fa8f4ae75"
down_revision: str | None = "33ac864fa04f"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

STAGES = (
    "viabilidade",
    "estudo_preliminar",
    "iphan",
    "legal",
    "anteprojeto",
    "executivo",
    "obra_pos_obra",
)

projects = sa.table(
    "projects",
    sa.column("id", sa.Integer),
    sa.column("stage", sa.String),
    sa.column("stage_deadline", sa.Date),
)
project_stages = sa.table(
    "project_stages",
    sa.column("project_id", sa.Integer),
    sa.column("stage", sa.String),
    sa.column("start_date", sa.Date),
    sa.column("end_date", sa.Date),
    sa.column("completed_at", sa.Date),
)


def upgrade() -> None:
    op.create_table(
        "project_stages",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("project_id", sa.Integer(), nullable=False),
        sa.Column(
            "stage",
            sa.Enum(*STAGES, name="stage", native_enum=False, length=30),
            nullable=False,
        ),
        sa.Column("start_date", sa.Date(), nullable=True),
        sa.Column("end_date", sa.Date(), nullable=True),
        sa.Column("completed_at", sa.Date(), nullable=True),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("project_id", "stage", name="uq_project_stages"),
    )
    op.create_index(
        op.f("ix_project_stages_project_id"), "project_stages", ["project_id"], unique=False
    )
    op.create_index(op.f("ix_project_stages_stage"), "project_stages", ["stage"], unique=False)

    # Cada projeto existente ganha as 7 etapas; o prazo antigo vira o término da etapa atual.
    bind = op.get_bind()
    rows = []
    for project_id, current_stage, deadline in bind.execute(
        sa.select(projects.c.id, projects.c.stage, projects.c.stage_deadline)
    ).all():
        for stage in STAGES:
            rows.append(
                {
                    "project_id": project_id,
                    "stage": stage,
                    "start_date": None,
                    "end_date": deadline if stage == current_stage else None,
                    "completed_at": None,
                }
            )
    if rows:
        op.bulk_insert(project_stages, rows)

    op.execute("UPDATE users SET role = 'colaborador' WHERE role = 'membro'")
    op.drop_column("projects", "stage_deadline")


def downgrade() -> None:
    op.add_column("projects", sa.Column("stage_deadline", sa.Date(), nullable=True))
    op.execute(
        "UPDATE projects SET stage_deadline = ("
        " SELECT ps.end_date FROM project_stages ps"
        " WHERE ps.project_id = projects.id AND ps.stage = projects.stage"
        ")"
    )
    op.execute("UPDATE users SET role = 'membro' WHERE role = 'colaborador'")
    op.drop_index(op.f("ix_project_stages_stage"), table_name="project_stages")
    op.drop_index(op.f("ix_project_stages_project_id"), table_name="project_stages")
    op.drop_table("project_stages")
