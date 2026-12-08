"""Eventos de agenda: compromissos criados pelo gestor para a equipe."""

from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import InvalidReferenceError, NotFoundError
from app.core.permissions import is_gestor
from app.models import AgendaEvent, User
from app.schemas.agenda import AgendaEventCreate, AgendaEventUpdate


def _participantes(db: Session, ids: list[int]) -> list[User]:
    unicos = list(dict.fromkeys(ids))
    if not unicos:
        return []
    usuarios = list(db.scalars(select(User).where(User.id.in_(unicos))).all())
    if len(usuarios) != len(unicos):
        raise InvalidReferenceError("Um ou mais participantes selecionados não existem")
    return usuarios


def list_events(
    db: Session, actor: User, start: date | None = None, end: date | None = None
) -> list[AgendaEvent]:
    stmt = select(AgendaEvent)
    if start is not None:
        stmt = stmt.where(AgendaEvent.date >= start)
    if end is not None:
        stmt = stmt.where(AgendaEvent.date <= end)
    # Gestor enxerga a agenda inteira; os demais só os eventos em que participam.
    if not is_gestor(actor):
        stmt = stmt.where(AgendaEvent.participants.any(User.id == actor.id))
    stmt = stmt.order_by(AgendaEvent.date, AgendaEvent.start_time, AgendaEvent.id)
    return list(db.scalars(stmt).all())


def create_event(db: Session, actor: User, data: AgendaEventCreate) -> AgendaEvent:
    event = AgendaEvent(
        title=data.title,
        description=data.description,
        date=data.date,
        start_time=data.start_time,
        end_time=data.end_time,
        created_by_id=actor.id,
        participants=_participantes(db, data.participant_ids),
    )
    db.add(event)
    db.commit()
    return event


def _get_event(db: Session, event_id: int) -> AgendaEvent:
    event = db.get(AgendaEvent, event_id)
    if event is None:
        raise NotFoundError("Evento não encontrado")
    return event


def update_event(db: Session, event_id: int, data: AgendaEventUpdate) -> AgendaEvent:
    event = _get_event(db, event_id)
    changes = data.changes()
    participant_ids = changes.pop("participant_ids", None)
    for campo, valor in changes.items():
        setattr(event, campo, valor)
    if participant_ids is not None:
        event.participants = _participantes(db, participant_ids)
    db.commit()
    return event


def delete_event(db: Session, event_id: int) -> None:
    db.delete(_get_event(db, event_id))
    db.commit()
