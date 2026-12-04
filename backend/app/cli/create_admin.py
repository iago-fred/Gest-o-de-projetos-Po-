"""Cria o primeiro gestor:  python -m app.cli.create_admin "Nome" usuario email@exemplo.com"""

import sys
from getpass import getpass

from pydantic import ValidationError

from app.core.database import SessionLocal
from app.core.exceptions import DomainError
from app.models import Role
from app.schemas.user import UserCreate
from app.services import users as user_service


def main() -> None:
    if len(sys.argv) != 4:
        sys.exit('Uso: python -m app.cli.create_admin "Nome" usuario email@exemplo.com')
    name, username, email = sys.argv[1], sys.argv[2], sys.argv[3]
    password = getpass("Senha (mín. 8 caracteres): ")

    try:
        data = UserCreate(
            name=name, username=username, email=email, password=password, role=Role.GESTOR
        )
        with SessionLocal() as db:
            user_service.create_user(db, data)
    except ValidationError as exc:
        sys.exit(f"Dados inválidos: {exc.errors()[0]['msg']}")
    except DomainError as exc:
        sys.exit(exc.message)
    print(f"Gestor {data.username} ({data.email.lower()}) criado.")


if __name__ == "__main__":
    main()
