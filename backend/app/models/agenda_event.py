from datetime import date, time
from typing import TYPE_CHECKING

from sqlalchemy import Column, Date, ForeignKey, String, Table, Text, Time
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, CreatedAtMixin
from app.models.user import User

if TYPE_CHECKING:
    pass


agenda_event_participants = Table(
    "agenda_event_participants",
    Base.metadata,
    Column("event_id", ForeignKey("agenda_events.id", ondelete="CASCADE"), primary_key=True),
    Column("user_id", ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)


class AgendaEvent(CreatedAtMixin, Base):
    """Compromisso avulso na agenda (criado pelo gestor para a equipe)."""

    __tablename__ = "agenda_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[str | None] = mapped_column(Text)
    # `date` é o nome usado na API; a coluna fica event_date para não brigar com o tipo DATE.
    date: Mapped[date] = mapped_column("event_date", Date, index=True)
    start_time: Mapped[time | None] = mapped_column(Time)
    end_time: Mapped[time | None] = mapped_column(Time)
    created_by_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), index=True
    )

    created_by: Mapped[User | None] = relationship(foreign_keys=[created_by_id], lazy="selectin")
    participants: Mapped[list[User]] = relationship(
        secondary=agenda_event_participants,
        lazy="selectin",
        order_by=User.name,
    )
