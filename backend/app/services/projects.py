from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Project, Stage
from app.schemas.project import ProjectCreate, ProjectUpdate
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
        **data.model_dump(exclude={"member_ids"}),
        members=load_active_users(db, data.member_ids),
    )
    db.add(project)
    db.commit()
    return project


def update_project(db: Session, project: Project, data: ProjectUpdate) -> Project:
    """Inclui mover o card no kanban (`stage`)."""
    apply_changes(project, data.changes())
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
