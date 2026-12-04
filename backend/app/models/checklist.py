from sqlalchemy import Boolean, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.approval_body import ApprovalBody
from app.models.base import Base, CreatedAtMixin
from app.models.project import Project


class ChecklistItem(CreatedAtMixin, Base):
    """Documento exigido por um órgão de aprovação para um projeto."""

    __tablename__ = "checklist_items"

    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[int] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), index=True
    )
    approval_body_id: Mapped[int] = mapped_column(
        ForeignKey("approval_bodies.id", ondelete="CASCADE"), index=True
    )
    title: Mapped[str] = mapped_column(String(300))
    done: Mapped[bool] = mapped_column(Boolean, default=False)

    project: Mapped[Project] = relationship(back_populates="checklist")
    approval_body: Mapped[ApprovalBody] = relationship(back_populates="checklist_items")
