def test_member_can_only_toggle_task_checkbox(client, auth, world):
    g, ana = auth("gestor"), auth("ana")
    task_id = client.post(
        f"/projects/{world.p1}/tasks", json={"title": "Nova", "due_date": "2030-01-01"}, headers=g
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
        client.post(f"/projects/{world.p1}/tasks", json={"title": "x"}, headers=ana).status_code
        == 403
    )


def test_member_cannot_touch_tasks_of_other_projects(client, auth, world):
    g, ana = auth("gestor"), auth("ana")
    other = client.post(f"/projects/{world.p2}/tasks", json={"title": "x"}, headers=g).json()["id"]
    assert (
        client.post(f"/projects/{world.p2}/tasks", json={"title": "x"}, headers=ana).status_code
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
    created = client.post(f"/projects/{world.p2}/tasks", json={"title": "x"}, headers=g)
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
    foreign = client.post(f"/projects/{world.p2}/tasks", json={"title": "x"}, headers=g).json()[
        "id"
    ]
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
    task = client.post(f"/projects/{world.p2}/tasks", json={"title": "x"}, headers=g).json()["id"]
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
