from fastapi import APIRouter, status

from app.api.deps import DB, CurrentUser, Gestor
from app.schemas.approval_body import ApprovalBodyCreate, ApprovalBodyOut, ApprovalBodyUpdate
from app.services import approval_bodies as body_service

router = APIRouter(prefix="/approval-bodies", tags=["approval-bodies"])


@router.get("", response_model=list[ApprovalBodyOut])
def list_bodies(_: CurrentUser, db: DB):
    return body_service.list_bodies(db)


@router.get("/{body_id}", response_model=ApprovalBodyOut)
def get_body(body_id: int, _: CurrentUser, db: DB):
    return body_service.get_body(db, body_id)


@router.post("", response_model=ApprovalBodyOut, status_code=status.HTTP_201_CREATED)
def create_body(payload: ApprovalBodyCreate, _: Gestor, db: DB):
    return body_service.create_body(db, payload)


@router.patch("/{body_id}", response_model=ApprovalBodyOut)
def update_body(body_id: int, payload: ApprovalBodyUpdate, _: Gestor, db: DB):
    return body_service.update_body(db, body_id, payload)


@router.delete("/{body_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_body(body_id: int, _: Gestor, db: DB):
    """Apaga também os itens de checklist ligados a este órgão."""
    body_service.delete_body(db, body_id)
