from fastapi import APIRouter, status

from app.api.deps import DB, CurrentUser, Gestor
from app.schemas.contact import ContactCreate, ContactOut, ContactUpdate
from app.services import contacts as contact_service

router = APIRouter(prefix="/contacts", tags=["contacts"])


@router.get("", response_model=list[ContactOut])
def list_contacts(
    _: CurrentUser, db: DB, project_id: int | None = None, approval_body_id: int | None = None
):
    return contact_service.list_contacts(db, project_id, approval_body_id)


@router.get("/{contact_id}", response_model=ContactOut)
def get_contact(contact_id: int, _: CurrentUser, db: DB):
    return contact_service.get_contact(db, contact_id)


@router.post("", response_model=ContactOut, status_code=status.HTTP_201_CREATED)
def create_contact(payload: ContactCreate, _: Gestor, db: DB):
    return contact_service.create_contact(db, payload)


@router.patch("/{contact_id}", response_model=ContactOut)
def update_contact(contact_id: int, payload: ContactUpdate, _: Gestor, db: DB):
    return contact_service.update_contact(db, contact_id, payload)


@router.delete("/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact(contact_id: int, _: Gestor, db: DB):
    contact_service.delete_contact(db, contact_id)
