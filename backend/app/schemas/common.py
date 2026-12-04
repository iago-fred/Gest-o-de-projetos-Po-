from typing import ClassVar

from pydantic import BaseModel, ConfigDict, model_validator


class ORMModel(BaseModel):
    """Base para respostas lidas direto dos models do SQLAlchemy."""

    model_config = ConfigDict(from_attributes=True)


class PatchModel(BaseModel):
    """Base para PATCH: só os campos enviados são alterados (`exclude_unset=True`).

    Campos listados em `non_nullable` aceitam ser omitidos, mas não ser enviados como
    `null` (a coluna é obrigatória) — nesse caso a resposta é 422.
    """

    non_nullable: ClassVar[frozenset[str]] = frozenset()

    @model_validator(mode="after")
    def _reject_explicit_null(self) -> "PatchModel":
        for field in self.non_nullable & self.model_fields_set:
            if getattr(self, field) is None:
                raise ValueError(f"'{field}' não pode ser null")
        return self

    def changes(self) -> dict:
        """Apenas o que o cliente enviou."""
        return self.model_dump(exclude_unset=True)
