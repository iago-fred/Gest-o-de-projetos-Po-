import os

os.environ.setdefault("SECRET_KEY", "chave-de-teste-com-pelo-menos-32-bytes!!")
os.environ.setdefault("DATABASE_URL", "sqlite://")

from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from pwdlib import PasswordHash
from pwdlib.hashers.argon2 import Argon2Hasher
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core import security
from app.core.database import get_db
from app.main import app
from app.models import Base, Role, User

# Argon2 com custo mínimo, só nos testes: a suíte fica ~10x mais rápida.
security._hasher = PasswordHash((Argon2Hasher(time_cost=1, memory_cost=8, parallelism=1),))

PASSWORD = "senha12345"
USERS = {
    "gestor": ("Gestora", "gestora", "gestor@poa.com", Role.GESTOR),
    "ana": ("Ana", "ana", "ana@poa.com", Role.COLABORADOR),
    "bruno": ("Bruno", "bruno", "bruno@poa.com", Role.COLABORADOR),
}


@pytest.fixture()
def session_factory():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    yield sessionmaker(bind=engine, autoflush=False)
    Base.metadata.drop_all(engine)


@pytest.fixture()
def client(session_factory):
    with session_factory() as db:
        db.add_all(
            User(
                name=name,
                username=username,
                email=email,
                password_hash=security.hash_password(PASSWORD),
                role=role,
            )
            for name, username, email, role in USERS.values()
        )
        db.commit()

    def override_get_db():
        with session_factory() as db:
            yield db

    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture()
def auth(client):
    """auth("ana") -> headers com o token de login da Ana."""

    def _auth(who: str) -> dict[str, str]:
        username = USERS[who][1]
        response = client.post("/auth/login", data={"username": username, "password": PASSWORD})
        assert response.status_code == 200, response.text
        return {"Authorization": f"Bearer {response.json()['access_token']}"}

    return _auth


@pytest.fixture()
def world(client, auth):
    """Cenário padrão, montado pelo gestor.

    p1: Ana é membro (com 1 tarefa e 1 item de checklist) · p2: Bruno é membro.
    """
    g = auth("gestor")
    ids = {u["email"]: u["id"] for u in client.get("/users", headers=g).json()}
    ana, bruno = ids["ana@poa.com"], ids["bruno@poa.com"]

    p1 = client.post("/projects", json={"name": "P1", "member_ids": [ana]}, headers=g).json()["id"]
    p2 = client.post("/projects", json={"name": "P2", "member_ids": [bruno]}, headers=g).json()[
        "id"
    ]
    body = client.post("/approval-bodies", json={"name": "IPHAN"}, headers=g).json()["id"]
    contact = client.post("/contacts", json={"name": "Fulano", "project_id": p1}, headers=g).json()[
        "id"
    ]
    item = client.post(
        f"/projects/{p1}/checklist", json={"approval_body_id": body, "title": "Memorial"}, headers=g
    ).json()["id"]
    task = client.post(
        f"/projects/{p1}/tasks", json={"title": "Protocolar", "assignee_id": ana}, headers=g
    ).json()["id"]
    return SimpleNamespace(
        ana=ana, bruno=bruno, p1=p1, p2=p2, body=body, contact=contact, item=item, task=task
    )
