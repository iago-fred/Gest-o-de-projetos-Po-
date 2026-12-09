"""Regras de permissão — FONTE ÚNICA DA VERDADE.

Funções puras (sem banco, sem HTTP), fáceis de testar. As dependências do FastAPI
em `app/api/deps.py` e os services é que aplicam estas regras.

Leitura: qualquer usuário autenticado lê tudo (sócio e colaborador inclusive).

Escrita:
  * Gestor escreve em tudo.
  * Sócio e colaborador têm as MESMAS permissões na API. Nos projetos dos quais são
    membros, podem apenas marcar/desmarcar o checkbox de tarefas e de itens do
    checklist. Criar, editar (título/prazo/responsável) e excluir tarefa é exclusivo do gestor.
  * Todo o resto (projeto, membros, órgãos, contatos, usuários, itens de checklist)
    é exclusivo do gestor.
"""

from collections.abc import Collection

from app.models import Project, Role, User

# Campos que um não gestor pode alterar (checkbox).
MEMBER_EDITABLE_TASK_FIELDS = frozenset({"done"})
MEMBER_EDITABLE_CHECKLIST_FIELDS = frozenset({"done"})


def is_gestor(user: User) -> bool:
    return user.role == Role.GESTOR


def is_project_member(user: User, project: Project) -> bool:
    return any(member.id == user.id for member in project.members)


def can_contribute_to_project(user: User, project: Project) -> bool:
    """Marcar checkbox de tarefa/checklist no projeto."""
    return is_gestor(user) or is_project_member(user, project)


def can_toggle_task(user: User, project: Project) -> bool:
    """Marcar/desmarcar o checkbox de uma tarefa."""
    return can_contribute_to_project(user, project)


def can_edit_task_fields(user: User, project: Project, fields: Collection[str]) -> bool:
    """Alterar campos da tarefa: gestor tudo; membro só o checkbox (`done`)."""
    if is_gestor(user):
        return True
    if not is_project_member(user, project):
        return False
    return set(fields) <= MEMBER_EDITABLE_TASK_FIELDS


def can_edit_checklist_fields(user: User, fields: Collection[str]) -> bool:
    return is_gestor(user) or set(fields) <= MEMBER_EDITABLE_CHECKLIST_FIELDS
