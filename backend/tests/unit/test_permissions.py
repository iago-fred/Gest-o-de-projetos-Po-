"""Regras de permissão em isolamento (sem banco, sem HTTP)."""

from app.core.permissions import (
    can_contribute_to_project,
    can_edit_checklist_fields,
    can_edit_task_fields,
    can_toggle_task,
    is_gestor,
    is_project_member,
)
from app.models import Project, Role, User

gestor = User(id=1, role=Role.GESTOR)
member = User(id=2, role=Role.COLABORADOR)
socio = User(id=4, role=Role.SOCIO)
outsider = User(id=3, role=Role.COLABORADOR)
project = Project(id=10, members=[member])


def test_is_gestor():
    assert is_gestor(gestor)
    assert not is_gestor(member)
    assert not is_gestor(socio)


def test_socio_has_same_api_permissions_as_colaborador():
    # A diferença entre sócio e colaborador é só de apresentação no frontend.
    assert not is_gestor(socio)
    assert can_toggle_task(socio, project) is False  # não é membro deste projeto
    assert can_edit_task_fields(socio, project, {"done"}) is False


def test_is_project_member():
    assert is_project_member(member, project)
    assert not is_project_member(outsider, project)
    assert not is_project_member(gestor, project)  # gestor não é "membro", mas contribui (abaixo)


def test_can_contribute_to_project():
    assert can_contribute_to_project(gestor, project)
    assert can_contribute_to_project(member, project)
    assert not can_contribute_to_project(outsider, project)


def test_task_fields():
    # Gestor edita qualquer campo em qualquer projeto.
    assert can_edit_task_fields(gestor, project, {"title", "due_date", "done"})
    # Membro do projeto só mexe no checkbox.
    assert can_edit_task_fields(member, project, {"done"})
    assert can_edit_task_fields(member, project, set())
    assert not can_edit_task_fields(member, project, {"title"})
    assert not can_edit_task_fields(member, project, {"done", "title"})
    # Fora do projeto, nada.
    assert not can_edit_task_fields(outsider, project, {"done"})


def test_checklist_fields():
    assert can_edit_checklist_fields(member, {"done"})
    assert can_edit_checklist_fields(member, set())
    assert not can_edit_checklist_fields(member, {"title"})
    assert not can_edit_checklist_fields(member, {"done", "title"})
    assert can_edit_checklist_fields(gestor, {"done", "title"})
