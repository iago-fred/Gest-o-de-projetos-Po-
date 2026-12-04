def test_gestor_crud(client, auth, world):
    g = auth("gestor")
    created = client.post(
        "/approval-bodies", json={"name": "Prefeitura", "description": "Alvará"}, headers=g
    )
    assert created.status_code == 201
    body_id = created.json()["id"]
    assert (
        client.patch(
            f"/approval-bodies/{body_id}", json={"name": "Prefeitura de SSA"}, headers=g
        ).json()["name"]
        == "Prefeitura de SSA"
    )
    assert client.get(f"/approval-bodies/{body_id}", headers=g).status_code == 200
    assert client.delete(f"/approval-bodies/{body_id}", headers=g).status_code == 204
    assert client.get(f"/approval-bodies/{body_id}", headers=g).status_code == 404


def test_duplicate_name_is_409(client, auth, world):
    g = auth("gestor")
    assert client.post("/approval-bodies", json={"name": "IPHAN"}, headers=g).status_code == 409
    other = client.post("/approval-bodies", json={"name": "Outro"}, headers=g).json()["id"]
    assert (
        client.patch(f"/approval-bodies/{other}", json={"name": "IPHAN"}, headers=g).status_code
        == 409
    )


def test_deleting_body_removes_its_checklist_items(client, auth, world):
    g = auth("gestor")
    assert client.delete(f"/approval-bodies/{world.body}", headers=g).status_code == 204
    assert client.get(f"/projects/{world.p1}/checklist", headers=g).json() == []
