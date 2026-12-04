"""Dependências do FastAPI: sessão, usuário logado e acesso a projetos.

Escolha a dependência pelo que a rota FAZ:

  CurrentUser            qualquer usuário autenticado
  Gestor                 só gestor
  ProjectForRead         projeto, para leitura (qualquer autenticado)
  ProjectForContribution projeto, para tarefas/checklist (gestor ou membro do projeto)
  ProjectForManagement   projeto, para editar/excluir/gerenciar membros (só gestor)

Todas dependem de `CurrentUser`, então a autenticação (401) é checada ANTES do 404.
"""

from typing import Annotated

from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import PermissionDeniedError
from app.core.permissions import can_contribute_to_project, is_gestor
from app.models import Project, User
from app.services import auth as auth_service
from app.services import projects as project_service

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

DB = Annotated[Session, Depends(get_db)]


def get_current_user(token: Annotated[str, Depends(oauth2_scheme)], db: DB) -> User:
    return auth_service.user_from_token(db, token)


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_gestor(user: CurrentUser) -> User:
    if not is_gestor(user):
        raise PermissionDeniedError("Apenas gestores podem realizar esta ação")
    return user


Gestor = Annotated[User, Depends(require_gestor)]


def get_project_for_read(project_id: int, db: DB, _: CurrentUser) -> Project:
    return project_service.get_project(db, project_id)


ProjectForRead = Annotated[Project, Depends(get_project_for_read)]


def get_project_for_contribution(project: ProjectForRead, user: CurrentUser) -> Project:
    if not can_contribute_to_project(user, project):
        raise PermissionDeniedError("Você não participa deste projeto")
    return project


ProjectForContribution = Annotated[Project, Depends(get_project_for_contribution)]


def get_project_for_management(project: ProjectForRead, _: Gestor) -> Project:
    return project


ProjectForManagement = Annotated[Project, Depends(get_project_for_management)]
