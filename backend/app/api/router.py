"""Agrega todos os routers. Rota nova = incluir aqui."""

from fastapi import APIRouter

from app.api.routers import (
    approval_bodies,
    auth,
    checklist,
    contacts,
    projects,
    tasks,
    users,
)

api_router = APIRouter()
for module in (auth, users, projects, tasks, checklist, approval_bodies, contacts):
    api_router.include_router(module.router)
