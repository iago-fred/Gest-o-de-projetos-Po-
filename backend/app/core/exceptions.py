"""Erros de domínio.

Services levantam estes erros e NUNCA `HTTPException`: assim a regra de negócio
não conhece HTTP. O mapeamento para status code fica em `app/api/errors.py`.
"""


class DomainError(Exception):
    default_message = "Erro na operação"

    def __init__(self, message: str | None = None) -> None:
        self.message = message or self.default_message
        super().__init__(self.message)


class AuthenticationError(DomainError):  # 401
    default_message = "Credenciais inválidas ou token expirado"


class PermissionDeniedError(DomainError):  # 403
    default_message = "Você não tem permissão para esta ação"


class NotFoundError(DomainError):  # 404
    default_message = "Recurso não encontrado"


class ConflictError(DomainError):  # 409
    default_message = "Conflito com um registro existente"


class InvalidReferenceError(DomainError):  # 422
    default_message = "Referência a um registro inexistente"


class BusinessRuleError(DomainError):  # 400
    default_message = "Operação não permitida pelas regras do sistema"
