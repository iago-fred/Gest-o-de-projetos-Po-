def test_member_only_ticks_items(client, auth, world):
    ana = auth("ana")
    url = f"/projects/{world.p1}/checklist/{world.item}"
    assert client.patch(url, json={"done": True}, headers=ana).json()["done"] is True
    assert client.patch(url, json={"done": False}, headers=ana).json()["done"] is False
    # nada além de `done`, nem junto com ele
    assert client.patch(url, json={"title": "outro"}, headers=ana).status_code == 403
    assert client.patch(url, json={"done": True, "title": "outro"}, headers=ana).status_code == 403
    assert client.get(url.rsplit("/", 1)[0], headers=ana).json()[0]["title"] == "Memorial"


def test_gestor_manages_items(client, auth, world):
    g = auth("gestor")
    created = client.post(
        f"/projects/{world.p1}/checklist",
        json={"approval_body_id": world.body, "title": "ART"},
        headers=g,
    )
    assert created.status_code == 201
    item_id = created.json()["id"]
    renamed = client.patch(
        f"/projects/{world.p1}/checklist/{item_id}", json={"title": "ART assinada"}, headers=g
    )
    assert renamed.json()["title"] == "ART assinada"
    assert client.delete(f"/projects/{world.p1}/checklist/{item_id}", headers=g).status_code == 204


def test_filter_by_approval_body(client, auth, world):
    g = auth("gestor")
    other = client.post("/approval-bodies", json={"name": "Prefeitura"}, headers=g).json()["id"]
    client.post(
        f"/projects/{world.p1}/checklist",
        json={"approval_body_id": other, "title": "Alvará"},
        headers=g,
    )
    only_iphan = client.get(
        f"/projects/{world.p1}/checklist?approval_body_id={world.body}", headers=g
    ).json()
    assert [i["title"] for i in only_iphan] == ["Memorial"]


def test_unknown_approval_body_is_422(client, auth, world):
    response = client.post(
        f"/projects/{world.p1}/checklist",
        json={"approval_body_id": 9999, "title": "x"},
        headers=auth("gestor"),
    )
    assert response.status_code == 422


def test_item_is_scoped_to_its_project(client, auth, world):
    g, ana = auth("gestor"), auth("ana")
    foreign = client.post(
        f"/projects/{world.p2}/checklist",
        json={"approval_body_id": world.body, "title": "x"},
        headers=g,
    ).json()["id"]
    response = client.patch(
        f"/projects/{world.p1}/checklist/{foreign}", json={"done": True}, headers=ana
    )
    assert response.status_code == 404
