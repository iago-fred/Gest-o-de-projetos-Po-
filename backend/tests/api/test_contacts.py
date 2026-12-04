def test_gestor_crud_and_filters(client, auth, world):
    g = auth("gestor")
    created = client.post(
        "/contacts",
        json={"name": "Dra. Lúcia", "email": "lucia@iphan.gov.br", "approval_body_id": world.body},
        headers=g,
    )
    assert created.status_code == 201
    contact_id = created.json()["id"]

    assert [
        c["id"] for c in client.get(f"/contacts?approval_body_id={world.body}", headers=g).json()
    ] == [contact_id]
    assert [c["id"] for c in client.get(f"/contacts?project_id={world.p1}", headers=g).json()] == [
        world.contact
    ]
    assert (
        client.patch(f"/contacts/{contact_id}", json={"phone": "71 99999-0000"}, headers=g).json()[
            "phone"
        ]
        == "71 99999-0000"
    )
    assert client.delete(f"/contacts/{contact_id}", headers=g).status_code == 204


def test_references_are_validated(client, auth, world):
    g = auth("gestor")
    assert (
        client.post("/contacts", json={"name": "x", "project_id": 9999}, headers=g).status_code
        == 422
    )
    assert (
        client.post(
            "/contacts", json={"name": "x", "approval_body_id": 9999}, headers=g
        ).status_code
        == 422
    )
    assert (
        client.post("/contacts", json={"name": "x", "email": "nao-e-email"}, headers=g).status_code
        == 422
    )
