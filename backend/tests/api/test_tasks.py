def test_member_manages_tasks_of_own_project(client, auth, world):
    ana = auth("ana")
    created = client.post(
        f"/projects/{world.p1}/tasks", json={"title": "Nova", "due_date": "2030-01-01"}, headers=ana
    )
    assert created.status_code == 201
    task_id = created.json()["id"]

    done = client.patch(f"/projects/{world.p1}/tasks/{task_id}", json={"done": True}, headers=ana)
    assert done.json()["done"] is True
    assert client.delete(f"/projects/{world.p1}/tasks/{task_id}", headers=ana).status_code == 204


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
    assert (
        client.post(f"/projects/{world.p2}/tasks", json={"title": "x"}, headers=g).status_code
        == 201
    )


def test_task_is_scoped_to_its_project(client, auth, world):
    # Ana contribui em p1, mas a tarefa pertence a p2: não dá para "pular" a checagem pela URL.
    g, ana = auth("gestor"), auth("ana")
    foreign = client.post(f"/projects/{world.p2}/tasks", json={"title": "x"}, headers=g).json()[
        "id"
    ]
    assert (
        client.patch(
            f"/projects/{world.p1}/tasks/{foreign}", json={"done": True}, headers=ana
        ).status_code
        == 404
    )
    assert client.delete(f"/projects/{world.p1}/tasks/{foreign}", headers=ana).status_code == 404


def test_clear_due_date_but_not_title(client, auth, world):
    ana = auth("ana")
    url = f"/projects/{world.p1}/tasks/{world.task}"
    client.patch(url, json={"due_date": "2030-01-01"}, headers=ana)
    assert client.patch(url, json={"due_date": None}, headers=ana).json()["due_date"] is None
    assert client.patch(url, json={"title": None}, headers=ana).status_code == 422


def test_adding_and_removing_member_changes_access(client, auth, world):
    g, ana = auth("gestor"), auth("ana")
    client.post(f"/projects/{world.p2}/members/{world.ana}", headers=g)
    assert (
        client.post(f"/projects/{world.p2}/tasks", json={"title": "ok"}, headers=ana).status_code
        == 201
    )
    client.delete(f"/projects/{world.p2}/members/{world.ana}", headers=g)
    assert (
        client.post(f"/projects/{world.p2}/tasks", json={"title": "x"}, headers=ana).status_code
        == 403
    )
