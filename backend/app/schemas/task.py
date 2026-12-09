from datetime import date

from pydantic import BaseModel, Field

from app.schemas.common import ORMModel, PatchModel


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    due_date: date | None = None
    # Obrigatório: o gestor escolhe quem, dentre a equipe do projeto, executa a tarefa.
    assignee_id: int


class TaskUpdate(PatchModel):
    non_nullable = frozenset({"title", "done", "assignee_id"})

    title: str | None = Field(default=None, min_length=1, max_length=300)
    due_date: date | None = None
    done: bool | None = None
    assignee_id: int | None = None


class TaskOut(ORMModel):
    id: int
    project_id: int
    title: str
    due_date: date | None
    done: bool
    assignee_id: int | None
