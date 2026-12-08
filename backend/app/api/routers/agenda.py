from datetime import date

from fastapi import APIRouter, Query, status

from app.api.deps import DB, CurrentUser, Gestor
from app.schemas.agenda import AgendaEventCreate, AgendaEventOut, AgendaEventUpdate
from app.services import agenda as agenda_service

router = APIRouter(prefix="/agenda/events", tags=["agenda"])


@router.get("", response_model=list[AgendaEventOut])
def list_events(
    actor: CurrentUser,
    db: DB,
    start: date | None = Query(default=None, description="Data inicial (inclusive)"),
    end: date | None = Query(default=None, description="Data final (inclusive)"),
):
    """Gestor vê todos os eventos; os demais só os eventos em que participam."""
    return agenda_service.list_events(db, actor, start=start, end=end)


@router.post("", response_model=AgendaEventOut, status_code=status.HTTP_201_CREATED)
def create_event(payload: AgendaEventCreate, actor: Gestor, db: DB):
    """Só gestor cria evento na agenda da equipe."""
    return agenda_service.create_event(db, actor, payload)


@router.patch("/{event_id}", response_model=AgendaEventOut)
def update_event(event_id: int, payload: AgendaEventUpdate, _: Gestor, db: DB):
    return agenda_service.update_event(db, event_id, payload)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(event_id: int, _: Gestor, db: DB):
    agenda_service.delete_event(db, event_id)
