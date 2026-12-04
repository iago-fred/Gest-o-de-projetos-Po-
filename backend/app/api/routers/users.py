from fastapi import APIRouter, status

from app.api.deps import DB, CurrentUser, Gestor
from app.schemas.user import UserCreate, UserOut, UserUpdate
from app.services import users as user_service

router = APIRouter(prefix="/users", tags=["users"])


@router.get("", response_model=list[UserOut])
def list_users(_: CurrentUser, db: DB, incluir_inativos: bool = False):
    return user_service.list_users(db, include_inactive=incluir_inativos)


@router.get("/{user_id}", response_model=UserOut)
def get_user(user_id: int, _: CurrentUser, db: DB):
    return user_service.get_user(db, user_id)


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(payload: UserCreate, _: Gestor, db: DB):
    return user_service.create_user(db, payload)


@router.patch("/{user_id}", response_model=UserOut)
def update_user(user_id: int, payload: UserUpdate, actor: Gestor, db: DB):
    return user_service.update_user(db, actor, user_id, payload)


@router.delete("/{user_id}", response_model=UserOut)
def deactivate_user(user_id: int, actor: Gestor, db: DB):
    """Desativa (soft delete). O usuário some da listagem padrão, mas mantém o histórico."""
    return user_service.deactivate_user(db, actor, user_id)
