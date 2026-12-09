from datetime import date as date_type
from datetime import time as time_type

from pydantic import BaseModel, Field, model_validator

from app.schemas.common import ORMModel, PatchModel
from app.schemas.user import UserOut


class AgendaEventCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    date: date_type
    start_time: time_type | None = None
    end_time: time_type | None = None
    participant_ids: list[int] = []

    @model_validator(mode="after")
    def _horario_valido(self) -> "AgendaEventCreate":
        if self.start_time and self.end_time and self.end_time < self.start_time:
            raise ValueError("O horário final não pode ser antes do inicial")
        return self


class AgendaEventUpdate(PatchModel):
    non_nullable = frozenset({"title", "date"})

    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    date: date_type | None = None
    start_time: time_type | None = None
    end_time: time_type | None = None
    participant_ids: list[int] | None = None


class AgendaEventOut(ORMModel):
    id: int
    title: str
    description: str | None
    date: date_type
    start_time: time_type | None
    end_time: time_type | None
    created_by_id: int | None
    created_by: UserOut | None
    participants: list[UserOut]
