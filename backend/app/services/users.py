from collections.abc import Collection
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import BusinessRuleError, InvalidReferenceError
from app.core.security import hash_password
from app.models import Role, User
from app.schemas.user import UserCreate, UserUpdate
from app.services._common import apply_changes, commit_or_conflict, get_or_404


def list_users(db: Session, include_inactive: bool = False) -> list[User]:
    query = select(User).order_by(User.name)
    if not include_inactive:
        query = query.where(User.is_active)
    return list(db.scalars(query))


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
        username=data.username.lower() if data.username else None,
        email=data.email.lower(),
        phone=data.phone,
        password_hash=hash_password(data.password),
        role=data.role,
    )
    db.add(user)
    commit_or_conflict(db, "Já existe um usuário com este e-mail ou nome de usuário")
    return user


def deactivate_user(db: Session, actor: User, user_id: int) -> User:
    user = get_user(db, user_id)
    if user.id == actor.id:
        raise BusinessRuleError("Você não pode desativar a própria conta")
    user.is_active = False
    db.commit()
    return user


def update_user(db: Session, actor: User, user_id: int, data: UserUpdate) -> User:
    user = get_user(db, user_id)
    changes = data.changes()
    nova_senha = changes.pop("password", None)

    removing_own_access = user.id == actor.id and (
        changes.get("is_active") is False or changes.get("role", Role.GESTOR) != Role.GESTOR
    )
    if removing_own_access:
        # Evita ficar sem nenhum gestor por acidente.
        raise BusinessRuleError("Você não pode se desativar nem remover o próprio papel de gestor")

    if changes.get("username"):
        changes["username"] = changes["username"].lower()
    if changes.get("email"):
        changes["email"] = changes["email"].lower()
    apply_changes(user, changes)
    if nova_senha:
        user.password_hash = hash_password(nova_senha)
        # Invalida tokens antigos deste usuário.
        user.password_changed_at = datetime.now(UTC)
    commit_or_conflict(db, "Já existe um usuário com este e-mail ou nome de usuário")
    return user
