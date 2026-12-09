from datetime import date, datetime

from pydantic import BaseModel, Field, model_validator

from app.models import ProjectTagKind, Stage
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


def _validar_etapas_habilitadas(stages: list[Stage] | None) -> None:
    if stages is None:
        return
    if not stages:
        raise ValueError("Selecione pelo menos uma etapa para o projeto")
    if len(set(stages)) != len(stages):
        raise ValueError("Cada etapa pode ser habilitada uma única vez")


class _EquipeMixin(BaseModel):
    responsavel_ids: list[int] = []
    colaborador_ids: list[int] = []
    # Compatibilidade com a API antiga: `member_ids` = responsáveis.
    member_ids: list[int] = []

    @model_validator(mode="after")
    def _sem_pessoa_nas_duas_listas(self) -> "_EquipeMixin":
        if set(self.responsavel_ids) & set(self.colaborador_ids):
            raise ValueError("Uma pessoa não pode ser responsável e colaboradora do mesmo projeto")
        return self


class ProjectCreate(_EquipeMixin):
    name: str = Field(min_length=1, max_length=200)
    client: str | None = None
    client_id: int | None = None
    description: str | None = None
    stage: Stage = Stage.VIABILIDADE
    stages_enabled: list[Stage] | None = None
    approval_body_ids: list[int] = []
    stages: list[ProjectStageIn] = []

    @model_validator(mode="after")
    def _check_stages(self) -> "ProjectCreate":
        _sem_etapa_repetida(self.stages)
        _validar_etapas_habilitadas(self.stages_enabled)
        return self


class ProjectUpdate(PatchModel):
    non_nullable = frozenset({"name", "stage", "stages"})

    name: str | None = Field(default=None, min_length=1, max_length=200)
    client: str | None = None
    client_id: int | None = None
    description: str | None = None
    stage: Stage | None = None
    stages_enabled: list[Stage] | None = None
    completed_at: date | None = None
    canceled_at: date | None = None
    responsavel_ids: list[int] | None = None
    colaborador_ids: list[int] | None = None
    approval_body_ids: list[int] | None = None
    stages: list[ProjectStageIn] | None = None

    @model_validator(mode="after")
    def _check_stages(self) -> "ProjectUpdate":
        _sem_etapa_repetida(self.stages)
        _validar_etapas_habilitadas(self.stages_enabled)
        if (
            self.responsavel_ids is not None
            and self.colaborador_ids is not None
            and set(self.responsavel_ids) & set(self.colaborador_ids)
        ):
            raise ValueError("Uma pessoa não pode ser responsável e colaboradora do mesmo projeto")
        return self


class ProjectStageOut(ORMModel):
    stage: Stage
    start_date: date | None
    end_date: date | None
    effective_end_date: date | None
    completed_at: date | None


class ProjectTagOut(ORMModel):
    id: int
    kind: ProjectTagKind
    number: int | None
    label: str
    started_at: date
    ended_at: date | None
    active: bool
    days_active: int


class ProjectTagCreate(BaseModel):
    kind: ProjectTagKind


class ProjectTagUpdate(BaseModel):
    number: int = Field(gt=0)


class ProjectOut(ORMModel):
    id: int
    name: str
    client: str | None
    client_id: int | None
    description: str | None
    stage: Stage
    completed_at: date | None
    canceled_at: date | None
    approval_body_ids: list[int]
    enabled_stages: list[Stage]
    pause_days: int
    is_overdue: bool
    members: list[UserOut]
    responsaveis: list[UserOut]
    colaboradores: list[UserOut]
    stages: list[ProjectStageOut]
    visible_stages: list[ProjectStageOut]
    tags: list[ProjectTagOut]
    tasks: list[TaskOut]
    checklist: list[ChecklistItemOut]
    created_at: datetime
    updated_at: datetime


class ProjectDetail(ProjectOut):
    pass
