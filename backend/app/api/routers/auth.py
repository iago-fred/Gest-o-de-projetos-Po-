from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.security import OAuth2PasswordRequestForm

from app.api.deps import DB, CurrentUser
from app.schemas.auth import PasswordChange, Token
from app.schemas.user import UserOut
from app.services import auth as auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=Token)
def login(form: Annotated[OAuth2PasswordRequestForm, Depends()], db: DB):
    """`username` = nome de usuário (não o e-mail). Form-data para o botão Authorize do Swagger."""
    user = auth_service.authenticate(db, form.username, form.password)
    return auth_service.build_token(user)


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser):
    return user


@router.post("/change-password", response_model=Token)
def change_password(payload: PasswordChange, user: CurrentUser, db: DB):
    return auth_service.change_password(db, user, payload.current_password, payload.new_password)
