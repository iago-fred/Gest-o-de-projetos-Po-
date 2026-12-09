# AGENTS.md — Backend da plataforma de gestão de projetos (Poã Arquitetura)

Guia para quem mexe neste código (pessoas e agentes de IA). Leia inteiro antes de alterar algo;
é curto de propósito. Em caso de conflito entre este arquivo e o código, o código manda — e
este arquivo deve ser corrigido no mesmo commit.

## Visão geral

API REST em **Python 3.11+ / FastAPI** para o sistema de gestão de projetos do escritório
(substitui a planilha de coordenação; kanban por etapa, tarefas, checklist de documentos dos
órgãos de aprovação, contatos). Banco **PostgreSQL**, ORM **SQLAlchemy 2**, migrações **Alembic**.
O frontend (React) fica na pasta `../frontend`.

## Comandos (rode na pasta `backend/`, dentro de um venv)

| Comando | O que faz |
|---|---|
| `make install` | instala dependências (`requirements-dev.txt`) |
| `make db` | sobe o PostgreSQL local (docker compose) |
| `make migrate` | aplica as migrações (`alembic upgrade head`) |
| `make run` | sobe a API em http://localhost:8000 (docs em `/docs`) |
| `make test` | roda os testes (SQLite em memória, ~5 s) |
| `make lint` / `make format` | checa / corrige estilo (Ruff) |
| `make migration m="descrição"` | gera migração a partir dos models |
| `python -m app.cli.create_admin "Nome" email` | cria o primeiro gestor |

Testes no PostgreSQL de verdade (apaga e recria o banco indicado!):
`TEST_DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/poa_test pytest`

**Antes de considerar uma tarefa pronta:** `make lint` e `make test` verdes.

## Arquitetura em camadas

```
app/
├── main.py              cria o FastAPI (CORS, handlers de erro, routers)
├── core/                infraestrutura e regras transversais, sem FastAPI nas regras
│   ├── config.py        Settings (variáveis de ambiente / .env)
│   ├── database.py      engine, sessão, get_db
│   ├── security.py      hash de senha (Argon2id) e JWT
│   ├── permissions.py   REGRAS DE PERMISSÃO (funções puras) — fonte única da verdade
│   └── exceptions.py    erros de domínio (NotFound, Conflict, PermissionDenied...)
├── models/              tabelas SQLAlchemy, um arquivo por entidade (+ enums.py)
├── schemas/             modelos Pydantic de entrada/saída, um arquivo por entidade
├── services/            REGRA DE NEGÓCIO e acesso ao banco, um arquivo por entidade
├── api/
│   ├── deps.py          dependências do FastAPI (usuário logado, acesso a projetos)
│   ├── errors.py        traduz erros de domínio em status HTTP
│   ├── router.py        agrega todos os routers
│   └── routers/         camada HTTP FINA, um arquivo por recurso
└── cli/                 comandos de linha de comando
migrations/              Alembic (versions/ = histórico; nunca edite uma migração já aplicada)
tests/                   unit/ (regras puras), api/ (HTTP de ponta a ponta), test_migrations.py
```

Fluxo de uma requisição: **router** (valida entrada via schema, escolhe a dependência de
permissão) → **service** (regra de negócio, banco, commit) → **schema de saída**.

Regras de dependência (quem pode importar quem): `routers → services → models/core`.
`core/permissions.py` só conhece `models`. Services **nunca** importam FastAPI nem levantam
`HTTPException`; routers **nunca** fazem consulta ao banco nem `commit`.

## Permissões (o requisito mais sensível do sistema)

Papéis: `gestor`, `socio` e `colaborador`. **Sócio e colaborador têm as mesmas permissões
na API**; a distinção existe só para o frontend.

Leitura: **qualquer usuário autenticado lê tudo**.

Escrita:

| Ação | Gestor | Sócio / Colaborador |
|---|---|---|
| Criar, editar (título/prazo/responsável) e excluir tarefa | qualquer projeto | **não** |
| Marcar/desmarcar o checkbox da tarefa (`done`) | qualquer projeto | só onde é **membro** |
| Marcar/desmarcar item do checklist (`done`) | qualquer projeto | só onde é **membro** |
| Criar, renomear e excluir itens do checklist | sim | **não** |
| Editar projeto, mover no kanban, criar/excluir projeto | sim | **não** |
| Incluir/remover membros de projeto | sim | **não** |
| Órgãos de aprovação, contatos, usuários (criar/editar/excluir) | sim | **não** |

Como isso é aplicado — escolha a dependência de `api/deps.py` pelo que a rota FAZ:

- `CurrentUser` — qualquer autenticado (rotas de leitura)
- `Gestor` — só gestor
- `ProjectForRead` / `ProjectForContribution` / `ProjectForManagement` — carregam o projeto
  da URL já aplicando leitura / "gestor ou membro" / "só gestor"

Regras que **não** podem ser quebradas:

1. **Toda rota exige autenticação**, exceto `POST /auth/login` e `GET /health`.
2. **Padrão negado:** rota de escrita nova começa com `Gestor` ou `ProjectForManagement`.
   Só afrouxe se o requisito pedir explicitamente — e então altere a tabela acima.
3. Mudou uma permissão? Atualize **nesta ordem**: `core/permissions.py` → `api/deps.py` /
   routers → `tests/api/test_authorization_matrix.py` → tabela deste arquivo e do README.
4. `tests/api/test_authorization_matrix.py` é a rede de segurança: toda rota nova deve
   aparecer lá (ele falha sozinho se uma rota nova ficar sem autenticação).
5. Recursos aninhados (`/projects/{id}/tasks/{task_id}`) sempre conferem que o filho pertence
   ao projeto da URL (ver `_get_task`); senão dá para burlar a checagem trocando o id.
6. O **papel e o status do usuário vêm do banco a cada requisição**, não do token. Não
   coloque role/permissões dentro do JWT.

## Responsável pela tarefa

- Toda tarefa **nova** exige `assignee_id` (422 sem ele) e o responsável precisa ser **membro ativo
  da equipe do projeto** (responsáveis + colaboradores). A regra está em `services/tasks.py`
  (`_check_assignee`) e vale também no `PATCH`; o `PATCH` não aceita `null` (só trocar).
- A coluna é anulável: tarefas antigas ficam sem responsável até o gestor atribuir. Quem sai da
  equipe (`remove_member` ou troca de equipe em `update_project`) deixa suas tarefas **sem
  responsável** (`_liberar_tarefas_de_quem_saiu`), nunca apontando para quem não participa.
- Escolher/trocar o responsável é só do gestor (não está em `MEMBER_EDITABLE_TASK_FIELDS`).

## Autenticação

- Login em `POST /auth/login` (form-data, `username` = e-mail) → JWT HS256 válido por
  **30 dias** (`ACCESS_TOKEN_EXPIRE_DAYS`). Senhas com Argon2id.
- Trocar a senha invalida todos os tokens emitidos antes (`password_changed_at`).
- Usuário desativado perde acesso imediatamente. Login não revela se o e-mail existe.
- Autenticação é própria (decisão do projeto): **não** adicionar login de terceiros (Google/OIDC).
- `SECRET_KEY` é obrigatória e não tem valor padrão. Nunca commitar `.env`.

## Convenções de código

- **Idioma:** identificadores, nomes de arquivos e commits técnicos em **inglês**;
  mensagens de erro para o usuário, docstrings explicativas e documentação em **português**.
- **Services:** cada função pública é uma unidade de trabalho e faz o `commit` ao final.
  Levantam `DomainError` (de `core/exceptions.py`). Recebem `db: Session` como 1º argumento.
- **Mapeamento de erros** (`api/errors.py`): `AuthenticationError` 401 · `PermissionDeniedError`
  403 · `NotFoundError` 404 · `ConflictError` 409 · `InvalidReferenceError` 422 ·
  `BusinessRuleError` 400. Erro novo = classe nova em `exceptions.py` + linha em `errors.py`.
- **Schemas:** `XCreate` (entrada), `XUpdate` (PATCH), `XOut` (saída). `XUpdate` herda de
  `PatchModel` (`schemas/common.py`): só aplica o que o cliente enviou e rejeita `null` nos
  campos listados em `non_nullable` (422). Use `data.changes()` no service.
- **Nunca devolva `password_hash`** nem models com campos sensíveis: sempre `response_model`.
- **Models:** um arquivo por entidade, exportado em `models/__init__.py` (o Alembic depende
  disso). Enums guardados como VARCHAR (`enum_type`), não ENUM nativo do banco.
- **Rotas:** `PATCH` para alteração parcial; `DELETE` responde 204; listas aceitam filtros por
  query string; recursos filhos ficam em `/projects/{project_id}/...`.
- Tipagem em todas as funções públicas. Ruff é a referência de estilo (`pyproject.toml`).
- Sem lógica duplicada: se dois services repetem algo, extraia para `services/_common.py`.

## Como fazer mudanças comuns

**Novo campo em uma entidade:** model → schemas (`Create`/`Update`/`Out`) → migração
(`make migration m="..."`, revise o arquivo gerado) → teste.

**Nova entidade `Foo`:** `models/foo.py` (+ `models/__init__.py`) → `schemas/foo.py` →
`services/foo.py` → `api/routers/foo.py` (+ incluir em `api/router.py`) → migração →
testes em `tests/api/test_foo.py` → linhas em `test_authorization_matrix.py` → tabela de
permissões acima e no README.

**Nova regra de permissão:** veja "Permissões", item 3.

## Banco de dados e migrações

- O schema é controlado **só** pelo Alembic (não há `create_all` na aplicação).
  Os testes usam `create_all` em SQLite descartável.
- Sempre revise a migração gerada (autogenerate não detecta renomeações: vira drop + add).
- Nunca edite uma migração que já foi aplicada em outro ambiente; crie uma nova.
- `tests/test_migrations.py` falha se os models mudarem sem migração correspondente.

## Testes

- `tests/unit/`: regras puras (sem banco, sem HTTP). `tests/api/`: requisições reais via
  `TestClient`, banco em memória.
- Fixtures em `tests/conftest.py`: `client`, `auth("gestor"|"ana"|"bruno")` (devolve headers)
  e `world` (cenário padrão: 2 projetos, Ana membro do `p1`, Bruno do `p2`, 1 órgão, 1 contato,
  1 item de checklist, 1 tarefa).
- Bug corrigido = teste que reproduz o bug, escrito antes da correção.
- Mudança em permissão sem teste na matriz não está pronta.

## Não fazer

- Não colocar regra de negócio, consulta SQL ou `commit` em router.
- Não usar `HTTPException` dentro de services.
- Não ler papel/permissão do token; não criar rota de escrita aberta a não gestores "só por enquanto".
- Não usar `Base.metadata.create_all` fora dos testes; não editar migrações já aplicadas.
- Não subir segredos (`.env`, chaves, dumps de banco) para o repositório.

## Etapas por projeto e tags (09/12/2026)

- `projects.enabled_stages` (JSON) guarda o subconjunto de etapas do projeto; vazio/`null` = todas.
  `ProjectCreate/Update.stages_enabled` valida que há pelo menos uma etapa e remove duplicatas.
- `ProjectStage` só nasce para as etapas habilitadas; `ProjectOut.visible_stages` filtra o que o
  front deve exibir (a lista `stages` continua completa por compatibilidade).
- Mover para etapa fora do fluxo é normalizado por `_resolver_etapa`: para frente cai na próxima
  habilitada; para trás, na última habilitada anterior. A mesma regra existe no
  `projetosService.js` (`resolverEtapaDestino`) para o card não “pular” na UI.
- `project_tags` (`ProjectTag`): `suspenso`, `analise_cliente` (pausam o prazo) e `revisao`
  (R01, R02...). Cancelar uma revisão ativa apaga todas as revisões do projeto e a sequência
  recomeça em R01; tags de pausa contam por **união de intervalos** (`Project.pause_days`), sem
  contar dias sobrepostos; `ProjectStage.effective_end_date` soma esses dias às etapas não
  concluídas. Fechar tag preenche `ended_at` e preserva o histórico.
- Endpoints: `POST /projects/{id}/tags` (só gestor; em `revisao` fecha a anterior e cria a
  próxima) e `DELETE /projects/{id}/tags/{tag_id}` (encerra). Projeto concluído/cancelado
  retorna 400.
- Eventos de agenda: criação/edição/exclusão são **só do gestor** (`Gestor` nas rotas);
  colaborador/sócio só leem os eventos em que participam. Testes em `tests/api/test_agenda.py`.
