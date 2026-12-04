from pydantic import BaseModel, Field

from app.schemas.common import ORMModel, PatchModel


class ApprovalBodyCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: str | None = None


class ApprovalBodyUpdate(PatchModel):
    non_nullable = frozenset({"name"})

    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None


class ApprovalBodyOut(ORMModel):
    id: int
    name: str
    description: str | None
