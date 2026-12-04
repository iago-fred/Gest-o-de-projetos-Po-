from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import ApprovalBody
from app.schemas.approval_body import ApprovalBodyCreate, ApprovalBodyUpdate
from app.services._common import apply_changes, commit_or_conflict, get_or_404

_DUPLICATE = "Já existe um órgão com este nome"


def list_bodies(db: Session) -> list[ApprovalBody]:
    return list(db.scalars(select(ApprovalBody).order_by(ApprovalBody.name)))


def get_body(db: Session, body_id: int) -> ApprovalBody:
    return get_or_404(db, ApprovalBody, body_id, "Órgão de aprovação não encontrado")


def create_body(db: Session, data: ApprovalBodyCreate) -> ApprovalBody:
    body = ApprovalBody(**data.model_dump())
    db.add(body)
    commit_or_conflict(db, _DUPLICATE)
    return body


def update_body(db: Session, body_id: int, data: ApprovalBodyUpdate) -> ApprovalBody:
    body = get_body(db, body_id)
    apply_changes(body, data.changes())
    commit_or_conflict(db, _DUPLICATE)
    return body


def delete_body(db: Session, body_id: int) -> None:
    """Apaga também os itens de checklist ligados a este órgão (cascade)."""
    db.delete(get_body(db, body_id))
    db.commit()
