from fastapi import APIRouter, status

from app.api.deps import DB, CurrentUser, Gestor, ProjectForManagement, ProjectForRead
from app.models import Stage
from app.schemas.project import (
    ProjectCreate,
    ProjectDetail,
    ProjectOut,
    ProjectTagCreate,
    ProjectTagUpdate,
    ProjectUpdate,
)
from app.services import projects as project_service

router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("", response_model=list[ProjectOut])
def list_projects(_: CurrentUser, db: DB, stage: Stage | None = None):
    return project_service.list_projects(db, stage)


@router.post("", response_model=ProjectDetail, status_code=status.HTTP_201_CREATED)
def create_project(payload: ProjectCreate, _: Gestor, db: DB):
    return project_service.create_project(db, payload)


@router.get("/{project_id}", response_model=ProjectDetail)
def get_project(project: ProjectForRead):
    return project


@router.patch("/{project_id}", response_model=ProjectDetail)
def update_project(payload: ProjectUpdate, project: ProjectForManagement, db: DB):
    """Só gestor. Mover no kanban = enviar `stage` (e `stage_deadline` da nova etapa)."""
    return project_service.update_project(db, project, payload)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project: ProjectForManagement, db: DB):
    project_service.delete_project(db, project)


# Membros: só gestor (senão um membro poderia se auto-incluir em qualquer projeto).
@router.post("/{project_id}/members/{user_id}", response_model=ProjectOut)
def add_member(user_id: int, project: ProjectForManagement, db: DB):
    return project_service.add_member(db, project, user_id)


@router.delete("/{project_id}/members/{user_id}", response_model=ProjectOut)
def remove_member(user_id: int, project: ProjectForManagement, db: DB):
    return project_service.remove_member(db, project, user_id)


@router.post(
    "/{project_id}/tags", response_model=ProjectDetail, status_code=status.HTTP_201_CREATED
)
def add_tag(payload: ProjectTagCreate, project: ProjectForManagement, db: DB):
    """Cria tag operacional. `revisao` avança R01 → R02 → R03 a cada chamada."""
    return project_service.add_tag(db, project, payload.kind)


@router.patch("/{project_id}/tags/{tag_id}", response_model=ProjectDetail)
def update_tag(tag_id: int, payload: ProjectTagUpdate, project: ProjectForManagement, db: DB):
    """Corrige o número de uma revisão ativa (ex.: R02 → R01 após clique acidental)."""
    return project_service.update_tag_number(db, project, tag_id, payload.number)


@router.delete("/{project_id}/tags/{tag_id}", response_model=ProjectDetail)
def remove_tag(tag_id: int, project: ProjectForManagement, db: DB):
    """Encerra a tag (mantém histórico); o prazo deixa de ser prorrogado a partir de hoje."""
    return project_service.remove_tag(db, project, tag_id)
