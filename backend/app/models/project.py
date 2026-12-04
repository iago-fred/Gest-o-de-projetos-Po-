from datetime import date, datetime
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
from app.models.enums import Stage
from app.models.user import User

if TYPE_CHECKING:
    from app.models.checklist import ChecklistItem
    from app.models.project_stage import ProjectStage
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

    def stage_row(self, stage: Stage) -> "ProjectStage | None":
        return next((row for row in self.stages if row.stage == stage), None)

    @property
    def is_overdue(self) -> bool:
        """Término da etapa atual vencido e ainda não concluída (card do kanban)."""
        if self.completed_at is not None or self.canceled_at is not None:
            return False
        current = self.stage_row(self.stage)
        if current is None or current.completed_at is not None or current.end_date is None:
            return False
        return current.end_date < date.today()
