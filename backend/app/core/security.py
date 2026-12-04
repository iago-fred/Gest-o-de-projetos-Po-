"""Hash de senha (Argon2id) e tokens JWT."""

from datetime import UTC, datetime, timedelta

import jwt
from pwdlib import PasswordHash

from app.core.config import settings

_hasher = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password: str, hashed: str) -> bool:
    return _hasher.verify(password, hashed)


def create_access_token(user_id: int) -> tuple[str, datetime]:
    """Retorna (token, data de expiração). Validade: `access_token_expire_days`."""
    now = datetime.now(UTC)
    expires_at = now + timedelta(days=settings.access_token_expire_days)
    token = jwt.encode(
        {"sub": str(user_id), "iat": int(now.timestamp()), "exp": expires_at},
        settings.secret_key,
        algorithm=settings.jwt_algorithm,
    )
    return token, expires_at


def decode_access_token(token: str) -> tuple[int, int] | None:
    """Retorna (user_id, emitido_em) ou None se o token for inválido ou expirado."""
    try:
        payload = jwt.decode(
            token,
            settings.secret_key,
            algorithms=[settings.jwt_algorithm],
            options={"require": ["exp", "sub", "iat"]},
        )
        return int(payload["sub"]), int(payload["iat"])
    except (jwt.InvalidTokenError, ValueError):
        return None
