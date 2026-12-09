from datetime import date, timedelta


def test_everyone_reads_everything(client, auth, world):
    ana = auth("ana")
    assert {p["id"] for p in client.get("/projects", headers=ana).json()} == {world.p1, world.p2}
    assert client.get(f"/projects/{world.p2}", headers=ana).status_code == 200
    assert client.get(f"/projects/{world.p2}/tasks", headers=ana).status_code == 200
    assert client.get(f"/projects/{world.p2}/checklist", headers=ana).status_code == 200
    assert client.get("/contacts", headers=ana).status_code == 200
    assert client.get("/approval-bodies", headers=ana).status_code == 200
    assert client.get("/users", headers=ana).status_code == 200


def test_gestor_creates_moves_and_deletes(client, auth):
    g = auth("gestor")
    created = client.post(
        "/projects",
        json={"name": "Casa X", "client": "Maria"},
        headers=g,
    )
    assert created.status_code == 201
    project = created.json()
    assert project["stage"] == "viabilidade" and project["is_overdue"] is False
    # As 7 etapas nascem junto com o projeto.
    assert [row["stage"] for row in project["stages"]] == [
        "viabilidade",
        "estudo_preliminar",
        "iphan",
        "legal",
        "anteprojeto",
        "executivo",
        "obra_pos_obra",
    ]

    moved = client.patch(
        f"/projects/{project['id']}",
        json={
            "stage": "iphan",
            "stages": [
                {"stage": "viabilidade", "end_date": "2030-01-31", "completed_at": "2030-01-30"},
                {"stage": "iphan", "start_date": "2030-02-01", "end_date": "2030-06-01"},
            ],
        },
        headers=g,
    )
    assert moved.json()["stage"] == "iphan"
    iphan = next(row for row in moved.json()["stages"] if row["stage"] == "iphan")
    assert iphan["end_date"] == "2030-06-01"
    assert client.delete(f"/projects/{project['id']}", headers=g).status_code == 204
    assert client.get(f"/projects/{project['id']}", headers=g).status_code == 404


def test_filter_by_stage(client, auth, world):
    g = auth("gestor")
    client.patch(f"/projects/{world.p2}", json={"stage": "legal"}, headers=g)
    legal = client.get("/projects?stage=legal", headers=g).json()
    assert [p["id"] for p in legal] == [world.p2]


def test_is_overdue_when_deadline_passed(client, auth):
    g = auth("gestor")
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    project = client.post(
        "/projects",
        json={
            "name": "Atrasado",
            "stages": [{"stage": "viabilidade", "end_date": yesterday}],
        },
        headers=g,
    )
    assert project.json()["is_overdue"] is True

    # Concluir a etapa tira o atraso, mesmo com o término no passado.
    finished = client.patch(
        f"/projects/{project.json()['id']}",
        json={"stages": [{"stage": "viabilidade", "completed_at": date.today().isoformat()}]},
        headers=g,
    )
    assert finished.json()["is_overdue"] is False


def test_patch_can_clear_nullable_but_not_required_fields(client, auth, world):
    g = auth("gestor")
    client.patch(f"/projects/{world.p1}", json={"client": "Maria"}, headers=g)
    assert (
        client.patch(f"/projects/{world.p1}", json={"client": None}, headers=g).json()["client"]
        is None
    )
    assert client.patch(f"/projects/{world.p1}", json={"name": None}, headers=g).status_code == 422
    assert client.patch(f"/projects/{world.p1}", json={"stage": None}, headers=g).status_code == 422
    assert (
        client.patch(f"/projects/{world.p1}", json={"stages": None}, headers=g).status_code == 422
    )


def test_members_add_remove_and_validation(client, auth, world):
    g = auth("gestor")
    assert client.post(f"/projects/{world.p2}/members/{world.ana}", headers=g).status_code == 200
    # idempotente
    members = client.post(f"/projects/{world.p2}/members/{world.ana}", headers=g).json()["members"]
    assert sorted(m["id"] for m in members) == sorted([world.ana, world.bruno])
    after = client.delete(f"/projects/{world.p2}/members/{world.ana}", headers=g).json()["members"]
    assert [m["id"] for m in after] == [world.bruno]
    assert client.post(f"/projects/{world.p2}/members/9999", headers=g).status_code == 422
    assert (
        client.post("/projects", json={"name": "x", "member_ids": [9999]}, headers=g).status_code
        == 422
    )


def test_unknown_project_is_404(client, auth):
    assert client.get("/projects/9999", headers=auth("ana")).status_code == 404


def test_gestor_completes_and_undoes_a_stage_but_collaborator_cannot(client, auth, world):
    g, ana = auth("gestor"), auth("ana")
    url = f"/projects/{world.p1}"

    def etapa(headers, nome="viabilidade"):
        stages = client.get(url, headers=headers).json()["stages"]
        return next(row for row in stages if row["stage"] == nome)

    concluida = client.patch(
        url, json={"stages": [{"stage": "viabilidade", "completed_at": "2030-02-01"}]}, headers=g
    )
    assert concluida.status_code == 200
    assert etapa(g)["completed_at"] == "2030-02-01"

    # Colaborador membro do projeto (Ana) não conclui nem desfaz etapa.
    for corpo in ({"completed_at": None}, {"completed_at": "2030-03-01"}):
        resposta = client.patch(
            url, json={"stages": [{"stage": "viabilidade", **corpo}]}, headers=ana
        )
        assert resposta.status_code == 403
    assert etapa(g)["completed_at"] == "2030-02-01"

    # Gestor desfaz.
    desfeita = client.patch(
        url, json={"stages": [{"stage": "viabilidade", "completed_at": None}]}, headers=g
    )
    assert desfeita.status_code == 200
    assert etapa(g)["completed_at"] is None
