from datetime import date, datetime

from pydantic import BaseModel, Field

from app.models import Stage
from app.schemas.checklist import ChecklistItemOut
from app.schemas.common import ORMModel, PatchModel
from app.schemas.task import TaskOut
from app.schemas.user import UserOut


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    client: str | None = None
    description: str | None = None
    stage: Stage = Stage.VIABILIDADE
    stage_deadline: date | None = None
    member_ids: list[int] = []


class ProjectUpdate(PatchModel):
    non_nullable = frozenset({"name", "stage"})

    name: str | None = Field(default=None, min_length=1, max_length=200)
    client: str | None = None
    description: str | None = None
    stage: Stage | None = None
    stage_deadline: date | None = None


class ProjectOut(ORMModel):
    id: int
    name: str
    client: str | None
    description: str | None
    stage: Stage
    stage_deadline: date | None
    is_overdue: bool
    members: list[UserOut]
    created_at: datetime
    updated_at: datetime


class ProjectDetail(ProjectOut):
    tasks: list[TaskOut]
    checklist: list[ChecklistItemOut]
