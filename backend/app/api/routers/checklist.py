from fastapi import APIRouter, status

from app.api.deps import (
    DB,
    CurrentUser,
    ProjectForContribution,
    ProjectForManagement,
    ProjectForRead,
)
from app.schemas.checklist import ChecklistItemCreate, ChecklistItemOut, ChecklistItemUpdate
from app.services import checklist as checklist_service

router = APIRouter(prefix="/projects/{project_id}/checklist", tags=["checklist"])


@router.get("", response_model=list[ChecklistItemOut])
def list_items(project: ProjectForRead, approval_body_id: int | None = None):
    return checklist_service.list_items(project, approval_body_id)


# Criar e excluir itens: só gestor. Membros apenas marcam/desmarcam (PATCH com `done`).
@router.post("", response_model=ChecklistItemOut, status_code=status.HTTP_201_CREATED)
def create_item(payload: ChecklistItemCreate, project: ProjectForManagement, db: DB):
    return checklist_service.create_item(db, project, payload)


@router.patch("/{item_id}", response_model=ChecklistItemOut)
def update_item(
    item_id: int,
    payload: ChecklistItemUpdate,
    project: ProjectForContribution,
    user: CurrentUser,
    db: DB,
):
    return checklist_service.update_item(db, user, project, item_id, payload)


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(item_id: int, project: ProjectForManagement, db: DB):
    checklist_service.delete_item(db, project, item_id)
