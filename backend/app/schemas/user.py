from pydantic import BaseModel, EmailStr, Field

from app.models import Role
from app.schemas.common import ORMModel, PatchModel


class UserOut(ORMModel):
    id: int
    name: str
    email: EmailStr
    role: Role
    is_active: bool


class UserCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: Role = Role.COLABORADOR


class UserUpdate(PatchModel):
    non_nullable = frozenset({"name", "role", "is_active"})

    name: str | None = Field(default=None, min_length=1, max_length=120)
    role: Role | None = None
    is_active: bool | None = None
