from datetime import date


def _evento(client, auth, participantes):
    return client.post(
        "/agenda/events",
        json={
            "title": "Reunião",
            "date": date.today().isoformat(),
            "start_time": "09:00:00",
            "end_time": "10:00:00",
            "participant_ids": participantes,
        },
        headers=auth("gestor"),
    )


def test_gestor_edits_event_but_collaborator_cannot(client, auth):
    g, ana = auth("gestor"), auth("ana")
    usuario_ana = next(
        usuario["id"]
        for usuario in client.get("/users", headers=g).json()
        if usuario["email"] == "ana@poa.com"
    )
    criado = _evento(client, auth, [usuario_ana])
    assert criado.status_code == 201
    evento = criado.json()

    editado = client.patch(
        f"/agenda/events/{evento['id']}",
        json={"title": "Reunião remarcada", "date": date.today().isoformat()},
        headers=g,
    )
    assert editado.status_code == 200
    assert editado.json()["title"] == "Reunião remarcada"

    negado = client.patch(
        f"/agenda/events/{evento['id']}",
        json={"title": "Tentativa da Ana"},
        headers=ana,
    )
    assert negado.status_code == 403
    assert client.delete(f"/agenda/events/{evento['id']}", headers=ana).status_code == 403


def test_collaborator_only_sees_events_where_is_participant(client, auth):
    g, ana = auth("gestor"), auth("ana")
    usuarios = {u["email"]: u["id"] for u in client.get("/users", headers=g).json()}
    _evento(client, auth, [usuarios["ana@poa.com"]])
    _evento(client, auth, [usuarios["bruno@poa.com"]])

    eventos_ana = client.get("/agenda/events", headers=ana).json()
    assert len(eventos_ana) == 1
    assert [p["email"] for p in eventos_ana[0]["participants"]] == ["ana@poa.com"]
