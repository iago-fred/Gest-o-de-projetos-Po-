"""Regras de permissão — FONTE ÚNICA DA VERDADE.

Funções puras (sem banco, sem HTTP), fáceis de testar. As dependências do FastAPI
em `app/api/deps.py` e os services é que aplicam estas regras.

Leitura: qualquer usuário autenticado lê tudo.
Escrita:
  * Gestor escreve em tudo.
  * Os demais só "contribuem" em projetos dos quais são membros: criar/editar/excluir
    tarefas e marcar/desmarcar itens do checklist. Nada além disso.
"""

from collections.abc import Collection

from app.models import Project, Role, User

# Campos do item de checklist que um não gestor pode alterar.
MEMBER_EDITABLE_CHECKLIST_FIELDS = frozenset({"done"})


def is_gestor(user: User) -> bool:
    return user.role == Role.GESTOR


def is_project_member(user: User, project: Project) -> bool:
    return any(member.id == user.id for member in project.members)


def can_contribute_to_project(user: User, project: Project) -> bool:
    """Tarefas e checklist do projeto."""
    return is_gestor(user) or is_project_member(user, project)


def can_edit_checklist_fields(user: User, fields: Collection[str]) -> bool:
    return is_gestor(user) or set(fields) <= MEMBER_EDITABLE_CHECKLIST_FIELDS
