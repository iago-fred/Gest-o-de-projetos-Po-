import time

NEW_USER = {
    "name": "Carla",
    "username": "carla",
    "email": "Carla@Poa.com",
    "password": "senha12345",
}


def test_gestor_creates_user_with_normalized_email_and_default_role(client, auth):
    response = client.post("/users", json=NEW_USER, headers=auth("gestor"))
    assert response.status_code == 201
    assert response.json()["email"] == "carla@poa.com"
    assert response.json()["role"] == "colaborador"


def test_new_user_can_log_in(client, auth):
    client.post("/users", json=NEW_USER, headers=auth("gestor"))
    login = client.post("/auth/login", data={"username": "carla", "password": "senha12345"})
    assert login.status_code == 200


def test_duplicate_email_is_409(client, auth):
    g = auth("gestor")
    client.post("/users", json=NEW_USER, headers=g)
    assert client.post("/users", json=NEW_USER, headers=g).status_code == 409


def test_short_password_is_422(client, auth):
    response = client.post("/users", json={**NEW_USER, "password": "curta"}, headers=auth("gestor"))
    assert response.status_code == 422


def test_gestor_cannot_lock_themself_out(client, auth):
    g = auth("gestor")
    me = client.get("/auth/me", headers=g).json()["id"]
    assert client.patch(f"/users/{me}", json={"is_active": False}, headers=g).status_code == 400
    assert client.patch(f"/users/{me}", json={"role": "colaborador"}, headers=g).status_code == 400
    assert client.patch(f"/users/{me}", json={"name": "Novo nome"}, headers=g).status_code == 200


def test_responses_never_expose_password_hash(client, auth):
    for headers in (auth("gestor"), auth("ana")):
        assert "password" not in client.get("/users", headers=headers).text
        assert "password" not in client.get("/auth/me", headers=headers).text


def test_gestor_resets_another_user_password(client, auth):
    g = auth("gestor")
    criado = client.post("/users", json=NEW_USER, headers=g).json()
    login_antigo = client.post(
        "/auth/login", data={"username": "carla", "password": "senha12345"}
    ).json()
    token_antigo = {"Authorization": f"Bearer {login_antigo['access_token']}"}
    # O iat do JWT tem precisão de segundos; garante que o reset seja depois dele.
    time.sleep(1.1)

    response = client.patch(
        f"/users/{criado['id']}", json={"password": "senhaNova123"}, headers=g
    )
    assert response.status_code == 200, response.text

    assert (
        client.post(
            "/auth/login", data={"username": "carla", "password": "senha12345"}
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/auth/login", data={"username": "carla", "password": "senhaNova123"}
        ).status_code
        == 200
    )
    assert client.get("/auth/me", headers=token_antigo).status_code == 401


def test_empty_password_on_edit_keeps_current(client, auth):
    g = auth("gestor")
    criado = client.post("/users", json=NEW_USER, headers=g).json()
    response = client.patch(f"/users/{criado['id']}", json={"password": ""}, headers=g)
    assert response.status_code == 200
    assert (
        client.post(
            "/auth/login", data={"username": "carla", "password": "senha12345"}
        ).status_code
        == 200
    )


def test_short_password_on_edit_is_422(client, auth):
    g = auth("gestor")
    criado = client.post("/users", json=NEW_USER, headers=g).json()
    assert (
        client.patch(f"/users/{criado['id']}", json={"password": "curta"}, headers=g).status_code
        == 422
    )
