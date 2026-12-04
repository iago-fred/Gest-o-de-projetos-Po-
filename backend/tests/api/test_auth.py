from datetime import UTC, datetime, timedelta

import jwt

from app.core.config import settings
from tests.conftest import PASSWORD


def _login(client, email="ana@poa.com", password=PASSWORD):
    return client.post("/auth/login", data={"username": email, "password": password})


def test_token_is_valid_for_30_days(client):
    body = _login(client).json()
    expires = datetime.fromisoformat(body["expires_at"])
    assert timedelta(days=29, hours=23) < expires - datetime.now(UTC) <= timedelta(days=30)
    claims = jwt.decode(body["access_token"], settings.secret_key, algorithms=["HS256"])
    assert claims["exp"] - claims["iat"] == 30 * 24 * 3600


def test_login_is_case_insensitive_on_email(client):
    assert _login(client, "ANA@poa.com").status_code == 200


def test_wrong_password_and_unknown_email_look_the_same(client):
    wrong = _login(client, password="errada")
    unknown = _login(client, email="ninguem@poa.com")
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_requires_token(client):
    assert client.get("/auth/me").status_code == 401
    assert client.get("/projects/1").status_code == 401  # 401, não 404


def test_rejects_expired_and_tampered_tokens(client):
    expired = jwt.encode(
        {"sub": "1", "iat": 1, "exp": datetime.now(UTC) - timedelta(seconds=5)},
        settings.secret_key,
        algorithm="HS256",
    )
    forged = jwt.encode(
        {"sub": "1", "iat": 1, "exp": datetime.now(UTC) + timedelta(days=1)},
        "outra-chave-qualquer-com-32-bytes-ou-mais!",
        algorithm="HS256",
    )
    for token in (expired, forged, "lixo"):
        response = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert response.status_code == 401


def test_deactivated_user_is_locked_out_immediately(client, auth):
    ana = auth("ana")
    ana_id = client.get("/auth/me", headers=ana).json()["id"]
    client.patch(f"/users/{ana_id}", json={"is_active": False}, headers=auth("gestor"))
    assert client.get("/auth/me", headers=ana).status_code == 401
    assert _login(client).status_code == 401


def test_role_change_applies_immediately_to_existing_token(client, auth):
    ana = auth("ana")
    ana_id = client.get("/auth/me", headers=ana).json()["id"]
    assert client.post("/projects", json={"name": "x"}, headers=ana).status_code == 403
    client.patch(f"/users/{ana_id}", json={"role": "gestor"}, headers=auth("gestor"))
    assert client.post("/projects", json={"name": "x"}, headers=ana).status_code == 201


def test_change_password_invalidates_older_tokens(client, auth):
    me_id = client.get("/auth/me", headers=auth("ana")).json()["id"]
    old_token = jwt.encode(  # token emitido 100 s antes da troca
        {
            "sub": str(me_id),
            "iat": int(datetime.now(UTC).timestamp()) - 100,
            "exp": datetime.now(UTC) + timedelta(days=30),
        },
        settings.secret_key,
        algorithm="HS256",
    )
    old = {"Authorization": f"Bearer {old_token}"}
    assert client.get("/auth/me", headers=old).status_code == 200

    response = client.post(
        "/auth/change-password",
        json={"current_password": PASSWORD, "new_password": "outra-senha-123"},
        headers=old,
    )
    assert response.status_code == 200
    new = {"Authorization": f"Bearer {response.json()['access_token']}"}

    assert client.get("/auth/me", headers=old).status_code == 401
    assert client.get("/auth/me", headers=new).status_code == 200
    assert _login(client).status_code == 401
    assert _login(client, password="outra-senha-123").status_code == 200


def test_change_password_requires_current_password(client, auth):
    response = client.post(
        "/auth/change-password",
        json={"current_password": "errada", "new_password": "outra-senha-123"},
        headers=auth("ana"),
    )
    assert response.status_code == 400
