import enum


class Role(enum.StrEnum):
    GESTOR = "gestor"
    MEMBRO = "membro"


class Stage(enum.StrEnum):
    """Colunas do kanban, na ordem do fluxo."""

    VIABILIDADE = "viabilidade"
    ESTUDO_PRELIMINAR = "estudo_preliminar"
    IPHAN = "iphan"
    LEGAL = "legal"
    ANTEPROJETO = "anteprojeto"
    EXECUTIVO = "executivo"
    OBRA_POS_OBRA = "obra_pos_obra"
