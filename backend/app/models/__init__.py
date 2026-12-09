"""Importar todos os models aqui garante que o Alembic e o SQLAlchemy os registrem."""

from app.models.agenda_event import AgendaEvent, agenda_event_participants
from app.models.approval_body import ApprovalBody
from app.models.base import Base
from app.models.checklist import ChecklistItem
from app.models.contact import Contact
from app.models.enums import STAGE_ORDER, ProjectTagKind, Role, Stage
from app.models.project import Project, project_members
from app.models.project_stage import ProjectStage
from app.models.project_tag import ProjectTag
from app.models.task import Task
from app.models.user import User

__all__ = [
    "STAGE_ORDER",
    "AgendaEvent",
    "ApprovalBody",
    "Base",
    "ChecklistItem",
    "Contact",
    "Project",
    "ProjectStage",
    "ProjectTag",
    "ProjectTagKind",
    "Role",
    "Stage",
    "Task",
    "User",
    "agenda_event_participants",
    "project_members",
]
