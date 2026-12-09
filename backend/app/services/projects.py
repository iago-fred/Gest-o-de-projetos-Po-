from sqlalchemy import delete, insert, select, update
from sqlalchemy.orm import Session

from app.core.exceptions import InvalidReferenceError
from app.models import (
    STAGE_ORDER,
    ApprovalBody,
    ChecklistItem,
    Contact,
    Project,
    ProjectStage,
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
    valores = data.model_dump(
        exclude={
            "member_ids",
            "responsavel_ids",
            "colaborador_ids",
            "approval_body_ids",
            "stages",
        }
    )
    if data.client_id is not None:
        valores["client"] = _nome_do_cliente(db, data.client_id)

    project = Project(**valores)
    db.add(project)
    db.flush()

    responsaveis = data.responsavel_ids or data.member_ids
    _definir_equipe(db, project, responsaveis, data.colaborador_ids)

    # Todo projeto nasce com as 7 etapas (datas preenchidas depois pelo gestor).
    project.stages = [ProjectStage(stage=stage) for stage in STAGE_ORDER]
    _apply_stage_dates(project, data.stages)
    _sincronizar_checklist(db, project, data.approval_body_ids)

    db.commit()
    db.expire(project)
    return project


def update_project(db: Session, project: Project, data: ProjectUpdate) -> Project:
    """Inclui mover o card no kanban, datas das etapas, equipe, órgãos e status."""
    changes = data.changes()
    changes.pop("stages", None)
    responsaveis = changes.pop("responsavel_ids", None)
    colaboradores = changes.pop("colaborador_ids", None)
    approval_body_ids = changes.pop("approval_body_ids", None)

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
    for item in stages:
        row = project.stage_row(item.stage)
        if row is None:
            row = ProjectStage(stage=item.stage)
            project.stages.append(row)
        row.start_date = item.start_date
        row.end_date = item.end_date
        row.completed_at = item.completed_at
