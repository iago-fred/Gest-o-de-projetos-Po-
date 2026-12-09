from datetime import date

from sqlalchemy import delete, insert, select, update
from sqlalchemy.orm import Session

from app.core.exceptions import BusinessRuleError, InvalidReferenceError, NotFoundError
from app.models import (
    STAGE_ORDER,
    ApprovalBody,
    ChecklistItem,
    Contact,
    Project,
    ProjectStage,
    ProjectTag,
    ProjectTagKind,
    Stage,
    Task,
    project_members,
)
from app.schemas.project import ProjectCreate, ProjectStageIn, ProjectUpdate
from app.services._common import apply_changes, get_or_404
from app.services.users import load_active_users


def list_projects(db: Session, stage: Stage | None = None) -> list[Project]:
    query = select(Project).order_by(Project.id)
    if stage is not None:
        query = query.where(Project.stage == stage)
    return list(db.scalars(query))


def get_project(db: Session, project_id: int) -> Project:
    return get_or_404(db, Project, project_id, "Projeto não encontrado")


def create_project(db: Session, data: ProjectCreate) -> Project:
    habilitadas = _normalizar_etapas_habilitadas(data.stages_enabled)
    valores = data.model_dump(
        exclude={
            "member_ids",
            "responsavel_ids",
            "colaborador_ids",
            "approval_body_ids",
            "stages_enabled",
            "stages",
        }
    )
    valores["enabled_stages"] = [stage.value for stage in habilitadas]
    valores["stage"] = _resolver_etapa(data.stage, habilitadas[0], habilitadas)
    if data.client_id is not None:
        valores["client"] = _nome_do_cliente(db, data.client_id)

    project = Project(**valores)
    db.add(project)
    db.flush()

    responsaveis = data.responsavel_ids or data.member_ids
    _definir_equipe(db, project, responsaveis, data.colaborador_ids)

    # Só nascem as etapas que o projeto realmente percorre.
    project.stages = [ProjectStage(stage=stage) for stage in habilitadas]
    _apply_stage_dates(project, data.stages)
    _sincronizar_checklist(db, project, data.approval_body_ids)

    db.commit()
    db.expire(project)
    return project


def update_project(db: Session, project: Project, data: ProjectUpdate) -> Project:
    """Inclui mover o card no kanban, datas das etapas, equipe, órgãos e status."""
    changes = data.changes()
    changes.pop("stages", None)
    etapas_habilitadas_mudaram = "stages_enabled" in changes
    stages_enabled = changes.pop("stages_enabled", None)
    responsaveis = changes.pop("responsavel_ids", None)
    colaboradores = changes.pop("colaborador_ids", None)
    approval_body_ids = changes.pop("approval_body_ids", None)

    habilitadas = (
        _normalizar_etapas_habilitadas(stages_enabled)
        if etapas_habilitadas_mudaram
        else project.enabled_stage_list
    )
    if etapas_habilitadas_mudaram:
        project.enabled_stages = [stage.value for stage in habilitadas]

    stage_anterior = project.stage
    stage_pedida = changes.pop("stage", None)
    if stage_pedida is not None:
        project.stage = _resolver_etapa(stage_pedida, stage_anterior, habilitadas)
    elif project.stage not in habilitadas:
        # Desabilitou a etapa atual: o card vai para a próxima etapa válida (ou a anterior).
        project.stage = _resolver_etapa(project.stage, stage_anterior, habilitadas)

    client_id_mudou = "client_id" in changes
    apply_changes(project, changes)
    if client_id_mudou and project.client_id is not None:
        project.client = _nome_do_cliente(db, project.client_id)

    if responsaveis is not None or colaboradores is not None:
        atuais_resp = [u.id for u in project.responsaveis]
        atuais_colab = [u.id for u in project.colaboradores]
        _definir_equipe(
            db,
            project,
            atuais_resp if responsaveis is None else responsaveis,
            atuais_colab if colaboradores is None else colaboradores,
        )

    if "stages" in data.model_fields_set:
        _apply_stage_dates(project, data.stages or [])
    if approval_body_ids is not None:
        _sincronizar_checklist(db, project, approval_body_ids)

    db.commit()
    db.expire(project)
    return project


def delete_project(db: Session, project: Project) -> None:
    db.delete(project)
    db.commit()


def add_member(db: Session, project: Project, user_id: int, role: str = "responsavel") -> Project:
    (user,) = load_active_users(db, [user_id])
    if user in project.members:
        return project
    db.execute(insert(project_members).values(project_id=project.id, user_id=user.id, role=role))
    db.commit()
    db.expire(project)
    return project


def remove_member(db: Session, project: Project, user_id: int) -> Project:
    db.execute(
        delete(project_members).where(
            project_members.c.project_id == project.id,
            project_members.c.user_id == user_id,
        )
    )
    _liberar_tarefas_de_quem_saiu(
        db, project, keep_ids=[m.id for m in project.members if m.id != user_id]
    )
    db.commit()
    db.expire(project)
    return project


def add_tag(db: Session, project: Project, kind: ProjectTagKind) -> Project:
    if project.completed_at is not None or project.canceled_at is not None:
        raise BusinessRuleError("Não é possível criar tag em projeto concluído ou cancelado")

    if kind == ProjectTagKind.REVISAO:
        ativa = next(
            (tag for tag in project.tags if tag.kind == kind and tag.active),
            None,
        )
        if ativa is not None:
            ativa.ended_at = date.today()
            proximo = (ativa.number or 0) + 1
        else:
            # Sem revisão ativa, a sequência recomeça em R01 (cancelou a tag).
            proximo = 1
        db.add(
            ProjectTag(
                project_id=project.id,
                kind=kind,
                number=proximo,
                started_at=date.today(),
            )
        )
    else:
        ativa = next((tag for tag in project.tags if tag.kind == kind and tag.active), None)
        if ativa is None:
            db.add(ProjectTag(project_id=project.id, kind=kind, started_at=date.today()))

    db.commit()
    db.expire(project)
    return project


def remove_tag(db: Session, project: Project, tag_id: int) -> Project:
    tag = next((item for item in project.tags if item.id == tag_id), None)
    if tag is None:
        raise NotFoundError("Tag não encontrada")
    if tag.kind == ProjectTagKind.REVISAO and tag.active:
        # Cancelar a revisão zera a sequência: o próximo clique começa em R01.
        db.execute(
            delete(ProjectTag).where(
                ProjectTag.project_id == project.id,
                ProjectTag.kind == ProjectTagKind.REVISAO,
            )
        )
        db.commit()
        db.expire(project)
    elif tag.ended_at is None:
        tag.ended_at = date.today()
        db.commit()
        db.expire(project)
    return project


def update_tag_number(db: Session, project: Project, tag_id: int, number: int) -> Project:
    """Corrige o número de uma revisão ativa.

    Se o gestor clicou em R02 sem querer, pode voltar para R01: a tag R02 é
    removida e a R01 anterior é reaberta. Isso preserva o histórico sem deixar
    duas revisões com o mesmo número.
    """
    tag = next((item for item in project.tags if item.id == tag_id), None)
    if tag is None:
        raise NotFoundError("Tag não encontrada")
    if tag.kind != ProjectTagKind.REVISAO:
        raise BusinessRuleError("Só a tag de revisão pode ter o número editado")
    if not tag.active:
        raise BusinessRuleError("Só é possível editar a revisão ativa")

    conflitante = next(
        (
            item
            for item in project.tags
            if item.id != tag.id and item.kind == ProjectTagKind.REVISAO and item.number == number
        ),
        None,
    )
    if conflitante is not None:
        if conflitante.active:
            raise BusinessRuleError("Já existe uma revisão ativa com esse número")
        # Voltar para uma revisão anterior = desfazer o clique acidental.
        conflitante.ended_at = None
        db.delete(tag)
    else:
        tag.number = number

    db.commit()
    db.expire(project)
    return project


def _nome_do_cliente(db: Session, client_id: int) -> str:
    contact = db.get(Contact, client_id)
    if contact is None:
        raise InvalidReferenceError("Contato/cliente inexistente")
    return contact.name


def _definir_equipe(
    db: Session, project: Project, responsavel_ids: list[int], colaborador_ids: list[int]
) -> None:
    repetidos = set(responsavel_ids) & set(colaborador_ids)
    if repetidos:
        raise InvalidReferenceError("Uma pessoa não pode ser responsável e colaboradora")
    usuarios = load_active_users(db, [*responsavel_ids, *colaborador_ids])
    if len(usuarios) != len(set(responsavel_ids) | set(colaborador_ids)):
        raise InvalidReferenceError("Usuário inexistente ou inativo")

    db.execute(delete(project_members).where(project_members.c.project_id == project.id))
    linhas = [
        *[
            {"project_id": project.id, "user_id": uid, "role": "responsavel"}
            for uid in dict.fromkeys(responsavel_ids)
        ],
        *[
            {"project_id": project.id, "user_id": uid, "role": "colaborador"}
            for uid in dict.fromkeys(colaborador_ids)
        ],
    ]
    if linhas:
        db.execute(insert(project_members), linhas)
    _liberar_tarefas_de_quem_saiu(db, project, keep_ids=[*responsavel_ids, *colaborador_ids])


def _liberar_tarefas_de_quem_saiu(db: Session, project: Project, keep_ids: list[int]) -> None:
    """Tarefas de quem deixou a equipe ficam sem responsável (o gestor reatribui).

    Sem isso a tarefa continuaria apontando para alguém que não participa do projeto.
    """
    db.execute(
        update(Task)
        .where(
            Task.project_id == project.id,
            Task.assignee_id.is_not(None),
            Task.assignee_id.not_in(set(keep_ids)),
        )
        .values(assignee_id=None)
    )


def _sincronizar_checklist(db: Session, project: Project, body_ids: list[int]) -> None:
    """Espelha os documentos dos órgãos escolhidos no checklist do projeto."""
    ids = list(dict.fromkeys(body_ids))
    project.approval_body_ids = ids
    bodies = list(db.scalars(select(ApprovalBody).where(ApprovalBody.id.in_(ids)))) if ids else []
    if len(bodies) != len(ids):
        raise InvalidReferenceError("Órgão de aprovação inexistente")

    desejados = {(body.id, doc) for body in bodies for doc in (body.documents or [])}
    existentes = {(item.approval_body_id, item.title): item for item in project.checklist}

    for chave, item in existentes.items():
        if chave not in desejados:
            db.delete(item)

    for body_id, title in desejados - set(existentes):
        db.add(ChecklistItem(project_id=project.id, approval_body_id=body_id, title=title))


def _apply_stage_dates(project: Project, stages: list[ProjectStageIn]) -> None:
    """Cria/atualiza as linhas de etapa enviadas pelo cliente."""
    habilitadas = set(project.enabled_stage_list)
    for item in stages:
        if item.stage not in habilitadas:
            continue
        row = project.stage_row(item.stage)
        if row is None:
            row = ProjectStage(stage=item.stage)
            project.stages.append(row)
        row.start_date = item.start_date
        row.end_date = item.end_date
        row.completed_at = item.completed_at


def _normalizar_etapas_habilitadas(stages: list[Stage] | None) -> list[Stage]:
    if not stages:
        return list(STAGE_ORDER)
    unicas = set(stages)
    return [stage for stage in STAGE_ORDER if stage in unicas]


def _resolver_etapa(stage: Stage, atual: Stage, habilitadas: list[Stage]) -> Stage:
    """Etapa válida mais próxima na direção do movimento.

    Se o gestor tenta colocar o projeto numa etapa que ele não possui:
    - indo para frente, cai na próxima etapa habilitada;
    - voltando, cai na última etapa habilitada anterior.
    """
    if stage in habilitadas:
        return stage
    indice_pedido = STAGE_ORDER.index(stage)
    indice_atual = STAGE_ORDER.index(atual)
    if indice_pedido >= indice_atual:
        for candidata in STAGE_ORDER[indice_pedido:]:
            if candidata in habilitadas:
                return candidata
        return habilitadas[-1]
    for candidata in reversed(STAGE_ORDER[: indice_pedido + 1]):
        if candidata in habilitadas:
            return candidata
    return habilitadas[0]
