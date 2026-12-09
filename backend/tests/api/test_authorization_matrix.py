"""Rede de segurança das permissões.

1. Toda rota (exceto login/health/docs) exige autenticação.
2. Um não gestor é barrado (403) em TODA ação de escrita. A exceção é marcar/desmarcar
   o checkbox de tarefa/checklist de um projeto do qual é membro.

Rota nova de escrita? Adicione-a aqui.
"""

import re

import pytest

from app.main import app

PUBLIC = {("POST", "/auth/login"), ("GET", "/health")}


def _all_routes():
    """Lê as rotas pelo OpenAPI (independe de como o FastAPI agrupa os routers)."""
    for path, operations in app.openapi()["paths"].items():
        for method in operations:
            if (method.upper(), path) not in PUBLIC:
                yield method.upper(), path


ALL_ROUTES = sorted(_all_routes())


def test_route_discovery_is_not_empty():
    # Se isto falhar, a checagem de autenticação abaixo estaria rodando sobre zero rotas.
    assert len(ALL_ROUTES) >= 25


@pytest.mark.parametrize(("method", "path"), ALL_ROUTES)
def test_every_route_requires_authentication(client, method, path):
    url = re.sub(r"\{[a-z_]+\}", "1", path)  # qualquer path param vira 1
    response = client.request(method, url)
    assert response.status_code == 401, f"{method} {path} está sem autenticação!"


# Cada item recebe o cenário (`world`) e devolve (método, url, corpo).
FORBIDDEN_FOR_MEMBERS = {
    "criar projeto": lambda w: ("POST", "/projects", {"name": "x"}),
    "editar projeto (nome)": lambda w: ("PATCH", f"/projects/{w.p1}", {"name": "x"}),
    "mover no kanban": lambda w: ("PATCH", f"/projects/{w.p1}", {"stage": "iphan"}),
    "excluir projeto": lambda w: ("DELETE", f"/projects/{w.p1}", None),
    "incluir membro": lambda w: ("POST", f"/projects/{w.p2}/members/{w.ana}", None),
    "remover membro": lambda w: ("DELETE", f"/projects/{w.p1}/members/{w.ana}", None),
    "criar item de checklist": lambda w: (
        "POST",
        f"/projects/{w.p1}/checklist",
        {"approval_body_id": w.body, "title": "x"},
    ),
    "renomear item de checklist": lambda w: (
        "PATCH",
        f"/projects/{w.p1}/checklist/{w.item}",
        {"title": "x"},
    ),
    "excluir item de checklist": lambda w: ("DELETE", f"/projects/{w.p1}/checklist/{w.item}", None),
    "criar órgão": lambda w: ("POST", "/approval-bodies", {"name": "Novo"}),
    "editar órgão": lambda w: ("PATCH", f"/approval-bodies/{w.body}", {"name": "x"}),
    "excluir órgão": lambda w: ("DELETE", f"/approval-bodies/{w.body}", None),
    "criar contato": lambda w: ("POST", "/contacts", {"name": "x"}),
    "editar contato": lambda w: ("PATCH", f"/contacts/{w.contact}", {"name": "x"}),
    "excluir contato": lambda w: ("DELETE", f"/contacts/{w.contact}", None),
    "criar usuário": lambda w: (
        "POST",
        "/users",
        {"name": "x", "email": "x@poa.com", "password": "senha12345"},
    ),
    "editar usuário": lambda w: ("PATCH", f"/users/{w.ana}", {"role": "gestor"}),
    "desativar usuário": lambda w: ("DELETE", f"/users/{w.ana}", None),
    # projeto onde a Ana NÃO é membro (p2):
    "criar tarefa em projeto alheio": lambda w: (
        "POST",
        f"/projects/{w.p2}/tasks",
        {"title": "x", "assignee_id": w.bruno},
    ),
    # mesmo no próprio projeto, criar/editar/excluir tarefa é só do gestor:
    "criar tarefa no próprio projeto": lambda w: (
        "POST",
        f"/projects/{w.p1}/tasks",
        {"title": "x", "assignee_id": w.ana},
    ),
    "trocar responsável da tarefa": lambda w: (
        "PATCH",
        f"/projects/{w.p1}/tasks/{w.task}",
        {"assignee_id": w.ana},
    ),
    "editar título de tarefa": lambda w: (
        "PATCH",
        f"/projects/{w.p1}/tasks/{w.task}",
        {"title": "x"},
    ),
    "excluir tarefa": lambda w: ("DELETE", f"/projects/{w.p1}/tasks/{w.task}", None),
    "marcar checklist em projeto alheio": lambda w: (
        "PATCH",
        f"/projects/{w.p2}/checklist/1",
        {"done": True},
    ),
}


@pytest.mark.parametrize("action", FORBIDDEN_FOR_MEMBERS)
def test_member_is_forbidden(client, auth, world, action):
    method, url, body = FORBIDDEN_FOR_MEMBERS[action](world)
    response = client.request(method, url, json=body, headers=auth("ana"))
    assert response.status_code == 403, f"{action}: esperava 403, veio {response.status_code}"


def test_forbidden_actions_changed_nothing(client, auth, world):
    ana, g = auth("ana"), auth("gestor")
    for build in FORBIDDEN_FOR_MEMBERS.values():
        method, url, body = build(world)
        client.request(method, url, json=body, headers=ana)

    project = client.get(f"/projects/{world.p1}", headers=g).json()
    assert project["name"] == "P1" and project["stage"] == "viabilidade"
    assert [m["id"] for m in project["members"]] == [world.ana]
    assert project["checklist"][0]["title"] == "Memorial" and not project["checklist"][0]["done"]
    assert project["tasks"][0]["title"] == "Protocolar" and not project["tasks"][0]["done"]
    assert len(client.get("/projects", headers=g).json()) == 2
    assert len(client.get("/users", headers=g).json()) == 3
