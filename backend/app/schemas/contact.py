from pydantic import BaseModel, EmailStr, Field

from app.schemas.common import ORMModel, PatchModel


class ContactCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    role: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    notes: str | None = None
    project_id: int | None = None
    approval_body_id: int | None = None


class ContactUpdate(PatchModel):
    non_nullable = frozenset({"name"})

    name: str | None = Field(default=None, min_length=1, max_length=200)
    role: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    notes: str | None = None
    project_id: int | None = None
    approval_body_id: int | None = None


class ContactOut(ORMModel):
    id: int
    name: str
    role: str | None
    email: str | None
    phone: str | None
    notes: str | None
    project_id: int | None
    approval_body_id: int | None
