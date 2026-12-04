from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError, PermissionDeniedError
from app.core.permissions import can_edit_task_fields
from app.models import Project, Task, User
from app.schemas.task import TaskCreate, TaskUpdate
from app.services._common import apply_changes


def _get_task(db: Session, project: Project, task_id: int) -> Task:
    task = db.get(Task, task_id)
    # Checar o project_id impede acessar a tarefa de OUTRO projeto por esta rota.
    if task is None or task.project_id != project.id:
        raise NotFoundError("Tarefa não encontrada")
    return task


def create_task(db: Session, project: Project, data: TaskCreate) -> Task:
    task = Task(project_id=project.id, **data.model_dump())
    db.add(task)
    db.commit()
    return task


def update_task(db: Session, project: Project, task_id: int, data: TaskUpdate, actor: User) -> Task:
    """Gestor edita qualquer campo; membro do projeto só o checkbox (`done`)."""
    changes = data.changes()
    if not can_edit_task_fields(actor, project, changes.keys()):
        raise PermissionDeniedError(
            "Só o gestor pode criar, editar ou excluir tarefas; você pode apenas marcar o checkbox"
        )
    task = _get_task(db, project, task_id)
    apply_changes(task, changes)
    db.commit()
    return task


def delete_task(db: Session, project: Project, task_id: int) -> None:
    db.delete(_get_task(db, project, task_id))
    db.commit()
