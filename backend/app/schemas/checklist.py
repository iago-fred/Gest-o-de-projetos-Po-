from pydantic import BaseModel, Field

from app.schemas.common import ORMModel, PatchModel


class ChecklistItemCreate(BaseModel):
    approval_body_id: int
    title: str = Field(min_length=1, max_length=300)


class ChecklistItemUpdate(PatchModel):
    non_nullable = frozenset({"title", "done"})

    title: str | None = Field(default=None, min_length=1, max_length=300)
    done: bool | None = None


class ChecklistItemOut(ORMModel):
    id: int
    project_id: int
    approval_body_id: int
    title: str
    done: bool
