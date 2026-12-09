import enum


class Role(enum.StrEnum):
    """Papéis do sistema.

    `socio` e `colaborador` têm exatamente as mesmas permissões na API
    (a diferença entre eles é só de apresentação no frontend).
    """

    GESTOR = "gestor"
    SOCIO = "socio"
    COLABORADOR = "colaborador"


class Stage(enum.StrEnum):
    """Colunas do kanban, na ordem do fluxo."""

    VIABILIDADE = "viabilidade"
    ESTUDO_PRELIMINAR = "estudo_preliminar"
    IPHAN = "iphan"
    LEGAL = "legal"
    ANTEPROJETO = "anteprojeto"
    EXECUTIVO = "executivo"
    OBRA_POS_OBRA = "obra_pos_obra"


class ProjectTagKind(enum.StrEnum):
    """Tags operacionais do projeto.

    `suspenso` e `analise_cliente` pausam o relógio do prazo; `revisao` apenas
    registra a rodada de revisão (R01, R02...), sem prorrogar.
    """

    SUSPENSO = "suspenso"
    ANALISE_CLIENTE = "analise_cliente"
    REVISAO = "revisao"


# Ordem do fluxo (kanban e timeline). Fonte única para criar as 7 etapas.
STAGE_ORDER: tuple[Stage, ...] = tuple(Stage)
