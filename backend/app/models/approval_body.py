from typing import TYPE_CHECKING

from sqlalchemy import JSON, String, Text, text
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
    # Documentos exigidos por este órgão (template usado ao vincular ao projeto).
    documents: Mapped[list[str]] = mapped_column(JSON, default=list, server_default=text("'[]'"))

    checklist_items: Mapped[list["ChecklistItem"]] = relationship(
        back_populates="approval_body", cascade="all, delete-orphan"
    )
