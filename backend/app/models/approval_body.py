from typing import TYPE_CHECKING

from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.checklist import ChecklistItem


class ApprovalBody(Base):
    """Órgão de aprovação (IPHAN, prefeitura, bombeiros...). Cadastro global."""

    __tablename__ = "approval_bodies"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200), unique=True)
    description: Mapped[str | None] = mapped_column(Text)

    checklist_items: Mapped[list["ChecklistItem"]] = relationship(
        back_populates="approval_body", cascade="all, delete-orphan"
    )
