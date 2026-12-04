from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import STAGE_ORDER, Project, ProjectStage, Stage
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
    project = Project(
        **data.model_dump(exclude={"member_ids", "stages"}),
        members=load_active_users(db, data.member_ids),
    )
    # Todo projeto nasce com as 7 etapas (datas preenchidas depois pelo gestor).
    project.stages = [ProjectStage(stage=stage) for stage in STAGE_ORDER]
    _apply_stage_dates(project, data.stages)
    db.add(project)
    db.commit()
    return project


def update_project(db: Session, project: Project, data: ProjectUpdate) -> Project:
    """Inclui mover o card no kanban (`stage`) e atualizar as datas das etapas."""
    changes = data.changes()
    changes.pop("stages", None)
    apply_changes(project, changes)
    if "stages" in data.model_fields_set:
        _apply_stage_dates(project, data.stages or [])
    db.commit()
    return project


def delete_project(db: Session, project: Project) -> None:
    db.delete(project)
    db.commit()


def add_member(db: Session, project: Project, user_id: int) -> Project:
    (user,) = load_active_users(db, [user_id])
    if user not in project.members:
        project.members.append(user)
        db.commit()
    return project


def remove_member(db: Session, project: Project, user_id: int) -> Project:
    project.members = [member for member in project.members if member.id != user_id]
    db.commit()
    return project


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
