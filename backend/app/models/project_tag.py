from datetime import date

from sqlalchemy import Date, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, enum_type
from app.models.enums import ProjectTagKind
from app.models.project import Project


class ProjectTag(Base):
    """Tag aplicada ao projeto, com período de vigência.

    Fechar uma tag não apaga o histórico: só preenche `ended_at`. Assim o gestor
    consegue ver que o projeto ficou suspenso por 12 dias, por exemplo.
    """

    __tablename__ = "project_tags"

    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[int] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), index=True
    )
    kind: Mapped[ProjectTagKind] = mapped_column(enum_type(ProjectTagKind))
    number: Mapped[int | None] = mapped_column()
    started_at: Mapped[date] = mapped_column(Date, default=date.today)
    ended_at: Mapped[date | None] = mapped_column(Date)

    project: Mapped[Project] = relationship(back_populates="tags")

    @property
    def active(self) -> bool:
        return self.ended_at is None

    @property
    def days_active(self) -> int:
        fim = self.ended_at or date.today()
        if self.started_at is None or fim < self.started_at:
            return 0
        return (fim - self.started_at).days + 1

    @property
    def label(self) -> str:
        if self.kind == ProjectTagKind.SUSPENSO:
            return "Projeto suspenso"
        if self.kind == ProjectTagKind.ANALISE_CLIENTE:
            return "Em análise com cliente"
        return f"Revisão R{self.number or 1:02d}"
