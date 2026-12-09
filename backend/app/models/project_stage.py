from datetime import date, timedelta

from sqlalchemy import Date, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, enum_type
from app.models.enums import Stage
from app.models.project import Project


class ProjectStage(Base):
    """Datas de uma etapa do projeto.

    O projeto pode ter um subconjunto das etapas; as linhas existem só para as
    etapas habilitadas (ou permanecem como histórico se a etapa for desabilitada).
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

    @property
    def effective_end_date(self) -> date | None:
        """Término real: soma os dias de pausa do projeto (se ainda não concluída).

        Uma etapa concluída mantém a data histórica; uma etapa em andamento/futura
        é empurrada pelos dias em que o projeto ficou suspenso ou em análise.
        """
        if self.end_date is None:
            return None
        if self.completed_at is not None:
            return self.end_date
        return self.end_date + timedelta(days=self.project.pause_days)
