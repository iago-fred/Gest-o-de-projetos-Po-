from datetime import date, timedelta


def test_project_with_stage_subset_snaps_to_nearest_enabled_stage(client, auth):
    g = auth("gestor")
    project = client.post(
        "/projects",
        json={
            "name": "Começa no IPHAN",
            "stages_enabled": ["iphan", "legal", "executivo"],
            "stage": "iphan",
        },
        headers=g,
    ).json()

    assert project["enabled_stages"] == ["iphan", "legal", "executivo"]
    assert [row["stage"] for row in project["visible_stages"]] == [
        "iphan",
        "legal",
        "executivo",
    ]

    # Anteprojeto não existe neste projeto: indo para frente, cai no Executivo.
    frente = client.patch(
        f"/projects/{project['id']}", json={"stage": "anteprojeto"}, headers=g
    ).json()
    assert frente["stage"] == "executivo"

    # Estudo Preliminar também não existe: voltando, cai no IPHAN.
    tras = client.patch(
        f"/projects/{project['id']}", json={"stage": "estudo_preliminar"}, headers=g
    ).json()
    assert tras["stage"] == "iphan"


def test_disabling_current_stage_moves_project_to_next_enabled(client, auth):
    g = auth("gestor")
    project = client.post(
        "/projects",
        json={"name": "Etapas", "stages_enabled": ["viabilidade", "legal", "executivo"]},
        headers=g,
    ).json()
    assert project["stage"] == "viabilidade"

    atualizado = client.patch(
        f"/projects/{project['id']}",
        json={"stages_enabled": ["legal", "executivo"]},
        headers=g,
    ).json()
    assert atualizado["stage"] == "legal"
    assert atualizado["enabled_stages"] == ["legal", "executivo"]


def test_pause_tag_extends_deadline_and_revision_increments(client, auth):
    g, ana = auth("gestor"), auth("ana")
    ontem = (date.today() - timedelta(days=1)).isoformat()
    projeto = client.post(
        "/projects",
        json={
            "name": "Suspenso",
            "stages_enabled": ["viabilidade"],
            "stages": [
                {
                    "stage": "viabilidade",
                    "start_date": (date.today() - timedelta(days=10)).isoformat(),
                    "end_date": ontem,
                }
            ],
        },
        headers=g,
    ).json()
    assert projeto["is_overdue"] is True

    suspenso = client.post(f"/projects/{projeto['id']}/tags", json={"kind": "suspenso"}, headers=g)
    assert suspenso.status_code == 201
    corpo = suspenso.json()
    assert corpo["pause_days"] == 1
    assert corpo["is_overdue"] is False
    assert corpo["tags"][0]["active"] is True
    etapa = next(row for row in corpo["visible_stages"] if row["stage"] == "viabilidade")
    assert etapa["effective_end_date"] == date.today().isoformat()

    # Repetir a mesma tag de pausa não duplica o período.
    repetida = client.post(
        f"/projects/{projeto['id']}/tags", json={"kind": "suspenso"}, headers=g
    ).json()
    assert len([tag for tag in repetida["tags"] if tag["kind"] == "suspenso"]) == 1

    # Revisão avança R01 -> R02 e não prorroga.
    r01 = client.post(f"/projects/{projeto['id']}/tags", json={"kind": "revisao"}, headers=g).json()
    ativa = next(tag for tag in r01["tags"] if tag["active"] and tag["kind"] == "revisao")
    assert ativa["number"] == 1 and ativa["label"] == "Revisão R01"

    r02 = client.post(f"/projects/{projeto['id']}/tags", json={"kind": "revisao"}, headers=g).json()
    ativa = next(tag for tag in r02["tags"] if tag["active"] and tag["kind"] == "revisao")
    assert ativa["number"] == 2 and ativa["label"] == "Revisão R02"
    assert r02["pause_days"] == 1

    # Colaborador não cria nem remove tag.
    assert (
        client.post(
            f"/projects/{projeto['id']}/tags", json={"kind": "analise_cliente"}, headers=ana
        ).status_code
        == 403
    )
    assert (
        client.delete(f"/projects/{projeto['id']}/tags/{ativa['id']}", headers=ana).status_code
        == 403
    )

    # Encerrar a pausa zera a prorrogação (a partir de hoje ela não conta mais).
    tag_suspenso = next(tag for tag in r02["tags"] if tag["kind"] == "suspenso")
    encerrada = client.delete(
        f"/projects/{projeto['id']}/tags/{tag_suspenso['id']}", headers=g
    ).json()
    assert encerrada["pause_days"] >= 1


def test_revision_number_can_be_corrected_and_undo_an_accidental_click(client, auth):
    g, ana = auth("gestor"), auth("ana")
    projeto = client.post("/projects", json={"name": "Revisão"}, headers=g).json()

    client.post(f"/projects/{projeto['id']}/tags", json={"kind": "revisao"}, headers=g)
    r02 = client.post(f"/projects/{projeto['id']}/tags", json={"kind": "revisao"}, headers=g).json()
    ativa = next(tag for tag in r02["tags"] if tag["active"])
    assert ativa["number"] == 2

    # Corrigir R02 -> R03.
    corrigida = client.patch(
        f"/projects/{projeto['id']}/tags/{ativa['id']}", json={"number": 3}, headers=g
    ).json()
    ativa = next(tag for tag in corrigida["tags"] if tag["active"])
    assert ativa["number"] == 3

    # Voltar para R01 = desfazer o clique: R03 some e R01 volta a ficar ativa.
    desfeita = client.patch(
        f"/projects/{projeto['id']}/tags/{ativa['id']}", json={"number": 1}, headers=g
    ).json()
    ativas = [tag for tag in desfeita["tags"] if tag["active"]]
    assert len(ativas) == 1
    assert ativas[0]["number"] == 1
    assert [tag["number"] for tag in desfeita["tags"]] == [1]

    assert (
        client.patch(
            f"/projects/{projeto['id']}/tags/{ativa['id']}", json={"number": 2}, headers=ana
        ).status_code
        == 403
    )


def test_canceling_revision_resets_the_next_tag_to_r01(client, auth):
    g = auth("gestor")
    projeto = client.post("/projects", json={"name": "Reset revisão"}, headers=g).json()
    client.post(f"/projects/{projeto['id']}/tags", json={"kind": "revisao"}, headers=g)
    com_r02 = client.post(
        f"/projects/{projeto['id']}/tags", json={"kind": "revisao"}, headers=g
    ).json()
    ativa = next(tag for tag in com_r02["tags"] if tag["active"])
    assert ativa["number"] == 2

    cancelada = client.delete(f"/projects/{projeto['id']}/tags/{ativa['id']}", headers=g).json()
    assert all(tag["kind"] != "revisao" for tag in cancelada["tags"])

    nova = client.post(
        f"/projects/{projeto['id']}/tags", json={"kind": "revisao"}, headers=g
    ).json()
    ativa = next(tag for tag in nova["tags"] if tag["active"])
    assert ativa["number"] == 1
