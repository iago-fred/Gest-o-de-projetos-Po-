from datetime import datetime

from sqlalchemy import Boolean, DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, CreatedAtMixin, enum_type
from app.models.enums import Role


class User(CreatedAtMixin, Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    # Nome de exibição/login alternativo (opcional; o login é por e-mail).
    username: Mapped[str | None] = mapped_column(String(60), unique=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    phone: Mapped[str | None] = mapped_column(String(40))
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[Role] = mapped_column(enum_type(Role), default=Role.COLABORADOR)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    # Tokens emitidos antes desta data deixam de valer (troca de senha).
    password_changed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
