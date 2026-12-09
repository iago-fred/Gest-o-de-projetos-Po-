"""responsável da tarefa

Cada tarefa passa a ter um responsável (`tasks.assignee_id`), escolhido pelo gestor entre
a equipe do projeto. A coluna é anulável: tarefas antigas ficam sem responsável até o
gestor atribuir, e a pessoa que sai da equipe (ou é excluída) deixa a tarefa sem dono.

Revision ID: a41d3e7c5b82
Revises: 9f2c7a1d4b6e
Create Date: 2026-12-09 10:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "a41d3e7c5b82"
down_revision: str | None = "9f2c7a1d4b6e"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("tasks", sa.Column("assignee_id", sa.Integer(), nullable=True))
    # batch: o SQLite (testes) não faz ALTER de constraint; no PostgreSQL vira ALTER normal.
    with op.batch_alter_table("tasks") as batch:
        batch.create_foreign_key(
            "fk_tasks_assignee_id_users", "users", ["assignee_id"], ["id"], ondelete="SET NULL"
        )
        batch.create_index("ix_tasks_assignee_id", ["assignee_id"])


def downgrade() -> None:
    with op.batch_alter_table("tasks") as batch:
        batch.drop_index("ix_tasks_assignee_id")
        batch.drop_constraint("fk_tasks_assignee_id_users", type_="foreignkey")
        batch.drop_column("assignee_id")
