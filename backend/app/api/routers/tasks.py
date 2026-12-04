from fastapi import APIRouter, status

from app.api.deps import DB, ProjectForContribution, ProjectForRead
from app.schemas.task import TaskCreate, TaskOut, TaskUpdate
from app.services import tasks as task_service

router = APIRouter(prefix="/projects/{project_id}/tasks", tags=["tasks"])


@router.get("", response_model=list[TaskOut])
def list_tasks(project: ProjectForRead):
    return project.tasks


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(payload: TaskCreate, project: ProjectForContribution, db: DB):
    return task_service.create_task(db, project, payload)


@router.patch("/{task_id}", response_model=TaskOut)
def update_task(task_id: int, payload: TaskUpdate, project: ProjectForContribution, db: DB):
    return task_service.update_task(db, project, task_id, payload)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: int, project: ProjectForContribution, db: DB):
    task_service.delete_task(db, project, task_id)
