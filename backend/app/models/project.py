from datetime import date, datetime, timedelta
from typing import TYPE_CHECKING

from sqlalchemy import (
    JSON,
    Column,
    Date,
    DateTime,
    ForeignKey,
    String,
    Table,
    Text,
    and_,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, CreatedAtMixin, enum_type
from app.models.enums import STAGE_ORDER, ProjectTagKind, Stage
from app.models.user import User

if TYPE_CHECKING:
    from app.models.checklist import ChecklistItem
    from app.models.project_stage import ProjectStage
    from app.models.project_tag import ProjectTag
    from app.models.task import Task

project_members = Table(
    "project_members",
    Base.metadata,
    Column("project_id", ForeignKey("projects.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    # "responsavel" ou "colaborador" (o frontend separa as duas listas).
    Column("role", String(20), nullable=False, server_default="responsavel"),
)


class Project(CreatedAtMixin, Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    client: Mapped[str | None] = mapped_column(String(200))
    description: Mapped[str | None] = mapped_column(Text)
    stage: Mapped[Stage] = mapped_column(enum_type(Stage), default=Stage.VIABILIDADE, index=True)
    client_id: Mapped[int | None] = mapped_column(
        ForeignKey("contacts.id", ondelete="SET NULL"), index=True
    )
    completed_at: Mapped[date | None] = mapped_column(Date)
    canceled_at: Mapped[date | None] = mapped_column(Date)
    # Órgãos escolhidos (mesmo os sem documentos, para o front não perder a seleção).
    approval_body_ids: Mapped[list[int]] = mapped_column(
        JSON, default=list, server_default=text("'[]'")
    )
    # Etapas que este projeto realmente percorre. Vazio/ausente = todas (compatibilidade).
    enabled_stages: Mapped[list[str]] = mapped_column(
        JSON, default=lambda: [stage.value for stage in STAGE_ORDER]
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    members: Mapped[list[User]] = relationship(
        secondary=project_members,
        lazy="selectin",
        viewonly=True,
        overlaps="responsaveis,colaboradores",
    )
    responsaveis: Mapped[list[User]] = relationship(
        secondary=project_members,
        primaryjoin=and_(
            id == project_members.c.project_id,
            project_members.c.role == "responsavel",
        ),
        secondaryjoin=User.id == project_members.c.user_id,
        lazy="selectin",
        viewonly=True,
        overlaps="members,colaboradores",
    )
    colaboradores: Mapped[list[User]] = relationship(
        secondary=project_members,
        primaryjoin=and_(
            id == project_members.c.project_id,
            project_members.c.role == "colaborador",
        ),
        secondaryjoin=User.id == project_members.c.user_id,
        lazy="selectin",
        viewonly=True,
        overlaps="members,responsaveis",
    )
    tasks: Mapped[list["Task"]] = relationship(
        back_populates="project",
        cascade="all, delete-orphan",
        order_by="Task.id",
        lazy="selectin",
    )
    checklist: Mapped[list["ChecklistItem"]] = relationship(
        back_populates="project",
        cascade="all, delete-orphan",
        order_by="ChecklistItem.id",
        lazy="selectin",
    )
    stages: Mapped[list["ProjectStage"]] = relationship(
        back_populates="project",
        cascade="all, delete-orphan",
        order_by="ProjectStage.id",
        lazy="selectin",
    )
    tags: Mapped[list["ProjectTag"]] = relationship(
        back_populates="project",
        cascade="all, delete-orphan",
        order_by="ProjectTag.started_at, ProjectTag.id",
        lazy="selectin",
    )

    def stage_row(self, stage: Stage) -> "ProjectStage | None":
        return next((row for row in self.stages if row.stage == stage), None)

    @property
    def enabled_stage_list(self) -> list[Stage]:
        """Etapas habilitadas na ordem do fluxo (nunca vazio)."""
        if not self.enabled_stages:
            return list(STAGE_ORDER)
        habilitadas = set(self.enabled_stages)
        return [stage for stage in STAGE_ORDER if stage.value in habilitadas]

    @property
    def visible_stages(self) -> list["ProjectStage"]:
        habilitadas = set(self.enabled_stage_list)
        return [row for row in self.stages if row.stage in habilitadas]

    @property
    def pause_days(self) -> int:
        """Dias de pausa (suspenso + análise com cliente), sem contar sobreposição."""
        intervalos: list[tuple[date, date]] = []
        for tag in self.tags:
            if tag.kind not in (ProjectTagKind.SUSPENSO, ProjectTagKind.ANALISE_CLIENTE):
                continue
            inicio = tag.started_at
            fim = tag.ended_at or date.today()
            if inicio is not None and fim >= inicio:
                intervalos.append((inicio, fim))
        if not intervalos:
            return 0
        intervalos.sort()
        total = 0
        atual_inicio, atual_fim = intervalos[0]
        for inicio, fim in intervalos[1:]:
            if inicio <= atual_fim + timedelta(days=1):
                atual_fim = max(atual_fim, fim)
            else:
                total += (atual_fim - atual_inicio).days + 1
                atual_inicio, atual_fim = inicio, fim
        total += (atual_fim - atual_inicio).days + 1
        return total

    @property
    def is_overdue(self) -> bool:
        """Término da etapa atual vencido e ainda não concluída (card do kanban)."""
        if self.completed_at is not None or self.canceled_at is not None:
            return False
        current = self.stage_row(self.stage)
        if (
            current is None
            or current.completed_at is not None
            or current.effective_end_date is None
        ):
            return False
        return current.effective_end_date < date.today()
