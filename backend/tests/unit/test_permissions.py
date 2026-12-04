"""Regras de permissão em isolamento (sem banco, sem HTTP)."""

from app.core.permissions import (
    can_contribute_to_project,
    can_edit_checklist_fields,
    is_gestor,
    is_project_member,
)
from app.models import Project, Role, User

gestor = User(id=1, role=Role.GESTOR)
member = User(id=2, role=Role.MEMBRO)
outsider = User(id=3, role=Role.MEMBRO)
project = Project(id=10, members=[member])


def test_is_gestor():
    assert is_gestor(gestor)
    assert not is_gestor(member)


def test_is_project_member():
    assert is_project_member(member, project)
    assert not is_project_member(outsider, project)
    assert not is_project_member(gestor, project)  # gestor não é "membro", mas contribui (abaixo)


def test_can_contribute_to_project():
    assert can_contribute_to_project(gestor, project)
    assert can_contribute_to_project(member, project)
    assert not can_contribute_to_project(outsider, project)


def test_checklist_fields():
    assert can_edit_checklist_fields(member, {"done"})
    assert can_edit_checklist_fields(member, set())
    assert not can_edit_checklist_fields(member, {"title"})
    assert not can_edit_checklist_fields(member, {"done", "title"})
    assert can_edit_checklist_fields(gestor, {"done", "title"})
