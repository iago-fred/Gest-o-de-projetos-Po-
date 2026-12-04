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
        json={"name": "Casa X", "client": "Maria", "stage_deadline": "2030-01-01"},
        headers=g,
    )
    assert created.status_code == 201
    project = created.json()
    assert project["stage"] == "viabilidade" and project["is_overdue"] is False

    moved = client.patch(
        f"/projects/{project['id']}",
        json={"stage": "iphan", "stage_deadline": "2030-06-01"},
        headers=g,
    )
    assert moved.json()["stage"] == "iphan"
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
        "/projects", json={"name": "Atrasado", "stage_deadline": yesterday}, headers=g
    )
    assert project.json()["is_overdue"] is True


def test_patch_can_clear_nullable_but_not_required_fields(client, auth, world):
    g = auth("gestor")
    client.patch(f"/projects/{world.p1}", json={"client": "Maria"}, headers=g)
    assert (
        client.patch(f"/projects/{world.p1}", json={"client": None}, headers=g).json()["client"]
        is None
    )
    assert client.patch(f"/projects/{world.p1}", json={"name": None}, headers=g).status_code == 422
    assert client.patch(f"/projects/{world.p1}", json={"stage": None}, headers=g).status_code == 422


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
