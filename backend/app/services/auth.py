from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AuthenticationError, BusinessRuleError
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from app.models import User
from app.schemas.auth import Token

# Hash "de mentira": gasta o mesmo tempo quando o usuário não existe (evita enumerar contas).
_DUMMY_HASH = hash_password("senha-qualquer-para-igualar-tempo")


def build_token(user: User) -> Token:
    access_token, expires_at = create_access_token(user.id)
    return Token(access_token=access_token, expires_at=expires_at)


def authenticate(db: Session, username: str, password: str) -> User:
    user = db.scalar(select(User).where(User.username == username.strip().lower()))
    password_ok = verify_password(password, user.password_hash if user else _DUMMY_HASH)
    if user is None or not password_ok or not user.is_active:
        raise AuthenticationError("Usuário ou senha incorretos")
    return user


def user_from_token(db: Session, token: str) -> User:
    """Valida o token e carrega o usuário.

    O papel e o status vêm SEMPRE do banco, não do token: rebaixar ou desativar alguém
    vale na hora, mesmo com um token de 30 dias ainda válido.
    """
    claims = decode_access_token(token)
    if claims is None:
        raise AuthenticationError()
    user_id, issued_at = claims

    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise AuthenticationError()
    if user.password_changed_at is not None:
        changed = user.password_changed_at
        if changed.tzinfo is None:  # SQLite devolve datas sem fuso
            changed = changed.replace(tzinfo=UTC)
        if issued_at < int(changed.timestamp()):
            raise AuthenticationError()
    return user


def change_password(db: Session, user: User, current_password: str, new_password: str) -> Token:
    """Troca a senha, invalida os tokens antigos e devolve um token novo."""
    if not verify_password(current_password, user.password_hash):
        raise BusinessRuleError("Senha atual incorreta")
    user.password_hash = hash_password(new_password)
    user.password_changed_at = datetime.now(UTC)
    db.commit()
    return build_token(user)
