from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import Column, DateTime, ForeignKey, String, Table, Text, func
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
)


class Project(CreatedAtMixin, Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    client: Mapped[str | None] = mapped_column(String(200))
    description: Mapped[str | None] = mapped_column(Text)
    stage: Mapped[Stage] = mapped_column(enum_type(Stage), default=Stage.VIABILIDADE, index=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    members: Mapped[list[User]] = relationship(secondary=project_members, lazy="selectin")
    tasks: Mapped[list["Task"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="Task.id"
    )
    checklist: Mapped[list["ChecklistItem"]] = relationship(
        back_populates="project", cascade="all, delete-orphan", order_by="ChecklistItem.id"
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
        current = self.stage_row(self.stage)
        if current is None or current.completed_at is not None or current.end_date is None:
            return False
        return current.end_date < date.today()
