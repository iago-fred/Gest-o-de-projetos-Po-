"""Helpers compartilhados pelos services.

Convenção: cada função pública de service é uma unidade de trabalho — ela faz o
`commit` ao final. Services levantam `DomainError`, nunca `HTTPException`.
"""

from typing import TypeVar

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError

T = TypeVar("T")


def get_or_404(db: Session, model: type[T], obj_id: int, not_found_message: str) -> T:
    obj = db.get(model, obj_id)
    if obj is None:
        raise NotFoundError(not_found_message)
    return obj


def commit_or_conflict(db: Session, conflict_message: str) -> None:
    """Commit que converte violação de unicidade em `ConflictError`."""
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError(conflict_message) from exc


def apply_changes(obj: object, changes: dict) -> None:
    for field, value in changes.items():
        setattr(obj, field, value)
