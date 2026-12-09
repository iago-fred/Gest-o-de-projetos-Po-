def test_member_can_only_toggle_task_checkbox(client, auth, world):
    g, ana = auth("gestor"), auth("ana")
    task_id = client.post(
        f"/projects/{world.p1}/tasks",
        json={"title": "Nova", "due_date": "2030-01-01", "assignee_id": world.ana},
        headers=g,
    ).json()["id"]

    assert (
        client.patch(
            f"/projects/{world.p1}/tasks/{task_id}", json={"done": True}, headers=ana
        ).json()["done"]
        is True
    )
    # Editar título/prazo e excluir é só do gestor.
    assert (
        client.patch(
            f"/projects/{world.p1}/tasks/{task_id}", json={"title": "Outro"}, headers=ana
        ).status_code
        == 403
    )
    assert (
        client.patch(
            f"/projects/{world.p1}/tasks/{task_id}", json={"due_date": "2031-01-01"}, headers=ana
        ).status_code
        == 403
    )
    assert client.delete(f"/projects/{world.p1}/tasks/{task_id}", headers=ana).status_code == 403
    assert (
        client.post(
            f"/projects/{world.p1}/tasks",
            json={"title": "x", "assignee_id": world.ana},
            headers=ana,
        ).status_code
        == 403
    )


def test_member_cannot_touch_tasks_of_other_projects(client, auth, world):
    g, ana = auth("gestor"), auth("ana")
    other = client.post(
        f"/projects/{world.p2}/tasks", json={"title": "x", "assignee_id": world.bruno}, headers=g
    ).json()["id"]
    assert (
        client.post(
            f"/projects/{world.p2}/tasks",
            json={"title": "x", "assignee_id": world.bruno},
            headers=ana,
        ).status_code
        == 403
    )
    assert (
        client.patch(
            f"/projects/{world.p2}/tasks/{other}", json={"done": True}, headers=ana
        ).status_code
        == 403
    )
    assert client.delete(f"/projects/{world.p2}/tasks/{other}", headers=ana).status_code == 403


def test_gestor_manages_tasks_anywhere(client, auth, world):
    g = auth("gestor")
    created = client.post(
        f"/projects/{world.p2}/tasks", json={"title": "x", "assignee_id": world.bruno}, headers=g
    )
    assert created.status_code == 201
    task_id = created.json()["id"]
    assert (
        client.patch(
            f"/projects/{world.p2}/tasks/{task_id}", json={"title": "editada"}, headers=g
        ).json()["title"]
        == "editada"
    )
    assert client.delete(f"/projects/{world.p2}/tasks/{task_id}", headers=g).status_code == 204


def test_task_is_scoped_to_its_project(client, auth, world):
    # A tarefa pertence a p2: não dá para "pular" a checagem trocando o id na URL.
    g = auth("gestor")
    foreign = client.post(
        f"/projects/{world.p2}/tasks", json={"title": "x", "assignee_id": world.bruno}, headers=g
    ).json()["id"]
    assert (
        client.patch(
            f"/projects/{world.p1}/tasks/{foreign}", json={"done": True}, headers=g
        ).status_code
        == 404
    )
    assert client.delete(f"/projects/{world.p1}/tasks/{foreign}", headers=g).status_code == 404


def test_clear_due_date_but_not_title(client, auth, world):
    g = auth("gestor")
    url = f"/projects/{world.p1}/tasks/{world.task}"
    client.patch(url, json={"due_date": "2030-01-01"}, headers=g)
    assert client.patch(url, json={"due_date": None}, headers=g).json()["due_date"] is None
    assert client.patch(url, json={"title": None}, headers=g).status_code == 422


def test_adding_and_removing_member_changes_access(client, auth, world):
    g, ana = auth("gestor"), auth("ana")
    task = client.post(
        f"/projects/{world.p2}/tasks", json={"title": "x", "assignee_id": world.bruno}, headers=g
    ).json()["id"]
    assert (
        client.patch(
            f"/projects/{world.p2}/tasks/{task}", json={"done": True}, headers=ana
        ).status_code
        == 403
    )
    client.post(f"/projects/{world.p2}/members/{world.ana}", headers=g)
    assert (
        client.patch(
            f"/projects/{world.p2}/tasks/{task}", json={"done": True}, headers=ana
        ).status_code
        == 200
    )
    client.delete(f"/projects/{world.p2}/members/{world.ana}", headers=g)
    assert (
        client.patch(
            f"/projects/{world.p2}/tasks/{task}", json={"done": False}, headers=ana
        ).status_code
        == 403
    )


# --- responsável da tarefa -------------------------------------------------------------


def test_task_requires_assignee(client, auth, world):
    g = auth("gestor")
    response = client.post(f"/projects/{world.p1}/tasks", json={"title": "Sem dono"}, headers=g)
    assert response.status_code == 422
    nulo = client.post(
        f"/projects/{world.p1}/tasks", json={"title": "x", "assignee_id": None}, headers=g
    )
    assert nulo.status_code == 422


def test_assignee_is_returned_in_task_and_project(client, auth, world):
    g = auth("gestor")
    task = client.post(
        f"/projects/{world.p1}/tasks", json={"title": "Nova", "assignee_id": world.ana}, headers=g
    )
    assert task.status_code == 201
    assert task.json()["assignee_id"] == world.ana
    project = client.get(f"/projects/{world.p1}", headers=g).json()
    assert {t["assignee_id"] for t in project["tasks"]} == {world.ana}


def test_assignee_must_be_on_the_project_team(client, auth, world):
    g = auth("gestor")
    # Bruno é membro do p2, não do p1.
    fora = client.post(
        f"/projects/{world.p1}/tasks", json={"title": "x", "assignee_id": world.bruno}, headers=g
    )
    assert fora.status_code == 422
    inexistente = client.post(
        f"/projects/{world.p1}/tasks", json={"title": "x", "assignee_id": 9999}, headers=g
    )
    assert inexistente.status_code == 422


def test_assignee_can_be_a_collaborator_of_the_project(client, auth, world):
    g = auth("gestor")
    p3 = client.post(
        "/projects",
        json={"name": "P3", "responsavel_ids": [world.ana], "colaborador_ids": [world.bruno]},
        headers=g,
    ).json()["id"]
    for pessoa in (world.ana, world.bruno):
        resposta = client.post(
            f"/projects/{p3}/tasks", json={"title": "x", "assignee_id": pessoa}, headers=g
        )
        assert resposta.status_code == 201


def test_gestor_changes_assignee_but_only_to_team_members(client, auth, world):
    g = auth("gestor")
    client.post(f"/projects/{world.p1}/members/{world.bruno}", headers=g)
    url = f"/projects/{world.p1}/tasks/{world.task}"
    ok = client.patch(url, json={"assignee_id": world.bruno}, headers=g)
    assert ok.status_code == 200 and ok.json()["assignee_id"] == world.bruno
    # Quem não está na equipe (nem o próprio gestor, se não for membro) não pode ser escolhido.
    gestor_id = next(
        u["id"] for u in client.get("/users", headers=g).json() if u["email"] == "gestor@poa.com"
    )
    assert client.patch(url, json={"assignee_id": gestor_id}, headers=g).status_code == 422
    assert client.patch(url, json={"assignee_id": 9999}, headers=g).status_code == 422
    # O responsável não pode ser apagado por PATCH (só trocado).
    assert client.patch(url, json={"assignee_id": None}, headers=g).status_code == 422


def test_member_cannot_change_task_assignee(client, auth, world):
    g, ana = auth("gestor"), auth("ana")
    client.post(f"/projects/{world.p1}/members/{world.bruno}", headers=g)
    resposta = client.patch(
        f"/projects/{world.p1}/tasks/{world.task}", json={"assignee_id": world.bruno}, headers=ana
    )
    assert resposta.status_code == 403
    # E marcar o checkbox continua liberado.
    ok = client.patch(f"/projects/{world.p1}/tasks/{world.task}", json={"done": True}, headers=ana)
    assert ok.status_code == 200


def test_removing_member_clears_their_tasks(client, auth, world):
    g = auth("gestor")
    assert client.delete(f"/projects/{world.p1}/members/{world.ana}", headers=g).status_code == 200
    tarefas = client.get(f"/projects/{world.p1}/tasks", headers=g).json()
    assert [t["assignee_id"] for t in tarefas] == [None]


def test_replacing_team_clears_tasks_of_whoever_left(client, auth, world):
    g = auth("gestor")
    client.post(f"/projects/{world.p1}/members/{world.bruno}", headers=g)
    outra = client.post(
        f"/projects/{world.p1}/tasks",
        json={"title": "Do Bruno", "assignee_id": world.bruno},
        headers=g,
    ).json()["id"]

    # Ana sai da equipe; Bruno fica.
    client.patch(f"/projects/{world.p1}", json={"responsavel_ids": [world.bruno]}, headers=g)

    por_id = {
        t["id"]: t["assignee_id"]
        for t in client.get(f"/projects/{world.p1}/tasks", headers=g).json()
    }
    assert por_id[world.task] is None
    assert por_id[outra] == world.bruno
