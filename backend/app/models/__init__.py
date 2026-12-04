"""Importar todos os models aqui garante que o Alembic e o SQLAlchemy os registrem."""

from app.models.approval_body import ApprovalBody
from app.models.base import Base
from app.models.checklist import ChecklistItem
from app.models.contact import Contact
from app.models.enums import Role, Stage
from app.models.project import Project, project_members
from app.models.task import Task
from app.models.user import User

__all__ = [
    "ApprovalBody",
    "Base",
    "ChecklistItem",
    "Contact",
    "Project",
    "Role",
    "Stage",
    "Task",
    "User",
    "project_members",
]
