from collections.abc import Collection

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import BusinessRuleError, InvalidReferenceError
from app.core.security import hash_password
from app.models import Role, User
from app.schemas.user import UserCreate, UserUpdate
from app.services._common import apply_changes, commit_or_conflict, get_or_404


def list_users(db: Session) -> list[User]:
    return list(db.scalars(select(User).order_by(User.name)))


def get_user(db: Session, user_id: int) -> User:
    return get_or_404(db, User, user_id, "Usuário não encontrado")


def load_active_users(db: Session, user_ids: Collection[int]) -> list[User]:
    """Carrega usuários ativos por id; levanta erro se algum não existir ou estiver inativo."""
    unique_ids = set(user_ids)
    if not unique_ids:
        return []
    users = list(db.scalars(select(User).where(User.id.in_(unique_ids), User.is_active)))
    if len(users) != len(unique_ids):
        raise InvalidReferenceError("Usuário inexistente ou inativo")
    return users


def create_user(db: Session, data: UserCreate) -> User:
    user = User(
        name=data.name,
        email=data.email.lower(),
        password_hash=hash_password(data.password),
        role=data.role,
    )
    db.add(user)
    commit_or_conflict(db, "Já existe um usuário com este e-mail")
    return user


def update_user(db: Session, actor: User, user_id: int, data: UserUpdate) -> User:
    user = get_user(db, user_id)
    changes = data.changes()

    removing_own_access = user.id == actor.id and (
        changes.get("is_active") is False or changes.get("role", Role.GESTOR) != Role.GESTOR
    )
    if removing_own_access:
        # Evita ficar sem nenhum gestor por acidente.
        raise BusinessRuleError("Você não pode se desativar nem remover o próprio papel de gestor")

    apply_changes(user, changes)
    db.commit()
    return user
