from datetime import date, datetime

from pydantic import BaseModel, Field, model_validator

from app.models import Stage
from app.schemas.checklist import ChecklistItemOut
from app.schemas.common import ORMModel, PatchModel
from app.schemas.task import TaskOut
from app.schemas.user import UserOut


class ProjectStageIn(BaseModel):
    """Datas de uma etapa (a etapa atual é `Project.stage`)."""

    stage: Stage
    start_date: date | None = None
    end_date: date | None = None
    completed_at: date | None = None


def _sem_etapa_repetida(stages: list[ProjectStageIn] | None) -> list[ProjectStageIn] | None:
    if stages is None:
        return None
    vistas = {item.stage for item in stages}
    if len(vistas) != len(stages):
        raise ValueError("Cada etapa pode aparecer uma única vez")
    return stages


class ProjectStageOut(ORMModel):
    stage: Stage
    start_date: date | None
    end_date: date | None
    completed_at: date | None


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    client: str | None = None
    description: str | None = None
    stage: Stage = Stage.VIABILIDADE
    member_ids: list[int] = []
    stages: list[ProjectStageIn] = []

    @model_validator(mode="after")
    def _check_stages(self) -> "ProjectCreate":
        _sem_etapa_repetida(self.stages)
        return self


class ProjectUpdate(PatchModel):
    non_nullable = frozenset({"name", "stage", "stages"})

    name: str | None = Field(default=None, min_length=1, max_length=200)
    client: str | None = None
    description: str | None = None
    stage: Stage | None = None
    stages: list[ProjectStageIn] | None = None

    @model_validator(mode="after")
    def _check_stages(self) -> "ProjectUpdate":
        _sem_etapa_repetida(self.stages)
        return self


class ProjectOut(ORMModel):
    id: int
    name: str
    client: str | None
    description: str | None
    stage: Stage
    is_overdue: bool
    members: list[UserOut]
    stages: list[ProjectStageOut]
    created_at: datetime
    updated_at: datetime


class ProjectDetail(ProjectOut):
    tasks: list[TaskOut]
    checklist: list[ChecklistItemOut]
