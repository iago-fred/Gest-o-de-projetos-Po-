from datetime import date

from sqlalchemy import Date, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, enum_type
from app.models.enums import Stage
from app.models.project import Project


class ProjectStage(Base):
    """Datas de cada uma das 7 etapas de um projeto.

    Toda obra passa pelas mesmas etapas, então cada projeto nasce com as 7 linhas
    (uma por `Stage`) e o gestor só preenche início/término/conclusão.
    """

    __tablename__ = "project_stages"
    __table_args__ = (UniqueConstraint("project_id", "stage", name="uq_project_stages"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[int] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), index=True
    )
    stage: Mapped[Stage] = mapped_column(enum_type(Stage), index=True)
    start_date: Mapped[date | None] = mapped_column(Date)
    end_date: Mapped[date | None] = mapped_column(Date)
    completed_at: Mapped[date | None] = mapped_column(Date)

    project: Mapped[Project] = relationship(back_populates="stages")
