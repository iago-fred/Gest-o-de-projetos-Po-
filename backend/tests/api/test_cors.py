def _preflight(client, origin):
    return client.options(
        "/auth/login",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )


def test_cors_allows_vercel_production(client):
    origin = "https://gestao-projetos-poa.vercel.app"
    r = _preflight(client, origin)
    assert r.status_code == 200
    assert r.headers["access-control-allow-origin"] == origin


def test_cors_allows_vercel_alias(client):
    origin = "https://gestaopoa.vercel.app"
    r = _preflight(client, origin)
    assert r.status_code == 200
    assert r.headers["access-control-allow-origin"] == origin


def test_cors_allows_vercel_preview(client):
    origin = "https://gestao-projetos-f8g9okiho-iago-fredericks-projects.vercel.app"
    r = _preflight(client, origin)
    assert r.status_code == 200
    assert r.headers["access-control-allow-origin"] == origin


def test_cors_allows_vercel_branch_preview(client):
    origin = "https://gestao-projetos-poa-git-main-iago-fredericks-projects.vercel.app"
    r = _preflight(client, origin)
    assert r.status_code == 200
    assert r.headers["access-control-allow-origin"] == origin


def test_cors_blocks_unknown_origin(client):
    r = _preflight(client, "https://site-malicioso.example")
    assert "access-control-allow-origin" not in r.headers
