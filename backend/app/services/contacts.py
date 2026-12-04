from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import InvalidReferenceError
from app.models import ApprovalBody, Contact, Project
from app.schemas.contact import ContactCreate, ContactUpdate
from app.services._common import apply_changes, get_or_404


def _check_references(db: Session, data: dict) -> None:
    if data.get("project_id") is not None and db.get(Project, data["project_id"]) is None:
        raise InvalidReferenceError("Projeto inexistente")
    body_id = data.get("approval_body_id")
    if body_id is not None and db.get(ApprovalBody, body_id) is None:
        raise InvalidReferenceError("Órgão de aprovação inexistente")


def list_contacts(
    db: Session, project_id: int | None = None, approval_body_id: int | None = None
) -> list[Contact]:
    query = select(Contact).order_by(Contact.name)
    if project_id is not None:
        query = query.where(Contact.project_id == project_id)
    if approval_body_id is not None:
        query = query.where(Contact.approval_body_id == approval_body_id)
    return list(db.scalars(query))


def get_contact(db: Session, contact_id: int) -> Contact:
    return get_or_404(db, Contact, contact_id, "Contato não encontrado")


def create_contact(db: Session, data: ContactCreate) -> Contact:
    _check_references(db, data.model_dump())
    contact = Contact(**data.model_dump())
    db.add(contact)
    db.commit()
    return contact


def update_contact(db: Session, contact_id: int, data: ContactUpdate) -> Contact:
    contact = get_contact(db, contact_id)
    changes = data.changes()
    _check_references(db, changes)
    apply_changes(contact, changes)
    db.commit()
    return contact


def delete_contact(db: Session, contact_id: int) -> None:
    db.delete(get_contact(db, contact_id))
    db.commit()
