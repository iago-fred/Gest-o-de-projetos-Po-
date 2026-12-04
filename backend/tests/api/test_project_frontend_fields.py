"""Campos que o frontend usa para espelhar o kanban 100% no banco."""

from datetime import date, timedelta


def _ids(client, headers):
    return {u["email"]: u["id"] for u in client.get("/users", headers=headers).json()}


def test_project_with_client_team_roles_and_approval_documents(client, auth):
    g = auth("gestor")
    ids = _ids(client, g)
    ana, bruno = ids["ana@poa.com"], ids["bruno@poa.com"]

    cliente = client.post("/contacts", json={"name": "Marina"}, headers=g).json()
    orgao = client.post(
        "/approval-bodies",
        json={"name": "IPHAN", "documents": ["RRT/ART", "Memorial Descritivo"]},
        headers=g,
    ).json()

    criado = client.post(
        "/projects",
        json={
            "name": "Casa Nova",
            "client_id": cliente["id"],
            "responsavel_ids": [bruno],
            "colaborador_ids": [ana],
            "approval_body_ids": [orgao["id"]],
        },
        headers=g,
    )
    assert criado.status_code == 201, criado.text
    projeto = criado.json()

    assert projeto["client_id"] == cliente["id"]
    assert projeto["client"] == "Marina"
    assert [u["id"] for u in projeto["responsaveis"]] == [bruno]
    assert [u["id"] for u in projeto["colaboradores"]] == [ana]
    assert {u["id"] for u in projeto["members"]} == {bruno, ana}
    assert sorted(item["title"] for item in projeto["checklist"]) == [
        "Memorial Descritivo",
        "RRT/ART",
    ]
    assert len(projeto["stages"]) == 7


def test_project_status_completed_and_canceled(client, auth, world):
    g = auth("gestor")
    hoje = date.today().isoformat()
    ontem = (date.today() - timedelta(days=1)).isoformat()

    atrasado = client.post(
        "/projects",
        json={"name": "Atrasado", "stages": [{"stage": "viabilidade", "end_date": ontem}]},
        headers=g,
    ).json()
    assert atrasado["is_overdue"] is True

    concluido = client.patch(
        f"/projects/{atrasado['id']}", json={"completed_at": hoje}, headers=g
    ).json()
    assert concluido["is_overdue"] is False and concluido["completed_at"] == hoje

    cancelado = client.patch(
        f"/projects/{atrasado['id']}",
        json={"completed_at": None, "canceled_at": hoje},
        headers=g,
    ).json()
    assert cancelado["is_overdue"] is False and cancelado["canceled_at"] == hoje


def test_users_username_phone_and_soft_delete(client, auth):
    g = auth("gestor")
    criado = client.post(
        "/users",
        json={
            "name": "Carla",
            "username": "carla.arq",
            "email": "carla@poa.com",
            "phone": "(71) 99999-0000",
            "password": "senha12345",
            "role": "colaborador",
        },
        headers=g,
    )
    assert criado.status_code == 201, criado.text
    usuario = criado.json()
    assert usuario["username"] == "carla.arq"
    assert usuario["phone"] == "(71) 99999-0000"

    assert client.delete(f"/users/{usuario['id']}", headers=g).json()["is_active"] is False
    ativos = client.get("/users", headers=g).json()
    assert usuario["id"] not in [u["id"] for u in ativos]
    todos = client.get("/users?incluir_inativos=true", headers=g).json()
    assert usuario["id"] in [u["id"] for u in todos]


def test_gestor_cannot_deactivate_self(client, auth):
    g = auth("gestor")
    eu = client.get("/auth/me", headers=g).json()["id"]
    assert client.delete(f"/users/{eu}", headers=g).status_code == 400
