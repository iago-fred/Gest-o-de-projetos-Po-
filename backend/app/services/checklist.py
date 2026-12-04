from sqlalchemy.orm import Session

from app.core.exceptions import InvalidReferenceError, NotFoundError, PermissionDeniedError
from app.core.permissions import can_edit_checklist_fields
from app.models import ApprovalBody, ChecklistItem, Project, User
from app.schemas.checklist import ChecklistItemCreate, ChecklistItemUpdate
from app.services._common import apply_changes


def _get_item(db: Session, project: Project, item_id: int) -> ChecklistItem:
    item = db.get(ChecklistItem, item_id)
    if item is None or item.project_id != project.id:
        raise NotFoundError("Item do checklist não encontrado")
    return item


def list_items(project: Project, approval_body_id: int | None = None) -> list[ChecklistItem]:
    return [item for item in project.checklist if approval_body_id in (None, item.approval_body_id)]


def create_item(db: Session, project: Project, data: ChecklistItemCreate) -> ChecklistItem:
    if db.get(ApprovalBody, data.approval_body_id) is None:
        raise InvalidReferenceError("Órgão de aprovação inexistente")
    item = ChecklistItem(project_id=project.id, **data.model_dump())
    db.add(item)
    db.commit()
    return item


def update_item(
    db: Session, actor: User, project: Project, item_id: int, data: ChecklistItemUpdate
) -> ChecklistItem:
    item = _get_item(db, project, item_id)
    changes = data.changes()
    if not can_edit_checklist_fields(actor, changes):
        raise PermissionDeniedError("Você só pode marcar ou desmarcar itens do checklist")
    apply_changes(item, changes)
    db.commit()
    return item


def delete_item(db: Session, project: Project, item_id: int) -> None:
    db.delete(_get_item(db, project, item_id))
    db.commit()
