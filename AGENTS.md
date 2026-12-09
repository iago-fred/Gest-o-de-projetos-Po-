# AGENTS.md — Gestão de Projetos (Poã Arquitetura)

Guia para quem mexe neste repositório (pessoas e agentes de IA). Este arquivo cobre o
**nível do projeto** (estrutura, ambiente, deploy). As regras específicas de cada lado
estão nos arquivos de pasta, que têm precedência no respectivo diretório:

- [`backend/AGENTS.md`](backend/AGENTS.md) — arquitetura em camadas, permissões, migrações, testes.
- [`frontend/AGENTS.md`](frontend/AGENTS.md) — stack, paleta, componentes, UX e regras por página.

Em caso de conflito entre documentação e código, **o código manda** — e o arquivo deve ser
corrigido no mesmo commit.

## O que é

Sistema de gestão de projetos do escritório Poã Arquitetura: kanban por etapa, tarefas,
checklist de documentos dos órgãos de aprovação, contatos, órgãos e usuários.

| Pasta | O que é | Stack |
|---|---|---|
| `frontend/` | Interface web | React 19 + Vite + styled-components + lucide-react |
| `backend/` | API REST | Python 3.11+ / FastAPI + SQLAlchemy 2 + Alembic + PostgreSQL 16 |

Produção: app em **https://il.api.br/poa/** e API em **https://il.api.br/poa/api**
(docs em `/poa/api/docs`). Deploy alternativa do front na Vercel
(`gestao-projetos-poa.vercel.app`) consumindo a API de produção.

## Rodando rápido (sem Docker e sem PostgreSQL)

O caminho mais rápido para reproduzir bug ou testar mudança local é o backend com SQLite.

```bash
# backend
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                 # preencha SECRET_KEY
# no .env: DATABASE_URL=sqlite+pysqlite:///./poa.db
alembic upgrade head
python -m app.cli.create_admin "Seu Nome" seu.usuario seu@email.com
uvicorn app.main:app --reload --port 8090
```

```bash
# frontend (outro terminal)
cd frontend
npm install
npm run dev            # http://localhost:5173
```

O `frontend/.env.development` já aponta para `http://127.0.0.1:8090`. Para começar do zero,
apague `backend/poa.db` e rode `alembic upgrade head` de novo.

## Rodando com PostgreSQL local

```bash
cd backend
make db                # PostgreSQL via docker compose
make migrate
make run               # API em http://localhost:8000/docs
```

## Deploy (VPS, Docker Compose)

O `docker-compose.yml` da raiz sobe a stack completa: `db` (PostgreSQL 16, volume
`poa_pgdata`, sem porta exposta), `api` (FastAPI em `127.0.0.1:8090`, aplica as migrações
ao iniciar) e `web` (build do Vite servido por Nginx em `127.0.0.1:8091`).

```bash
cp .env.example .env       # POSTGRES_PASSWORD, SECRET_KEY, CORS_ORIGINS
docker compose up -d --build
docker compose ps
```

Atualizações: **`./deploy.sh`** (git pull `--ff-only` + rebuild + up).

Detalhes de rede pública: o Caddy da VPS publica o app em `https://il.api.br/poa/` e a API
em `https://il.api.br/poa/api/`. Por isso, na VPS:

- `ROOT_PATH=/poa/api`
- `VITE_BASE=/poa/`

Em uso local (`http://localhost:8091`), `VITE_BASE=/` e `ROOT_PATH` vazio.

### Frontend na Vercel

Root directory `frontend`; configure **só** `VITE_API_URL=https://il.api.br/poa/api`
(não defina `VITE_BASE`). A API aceita CORS do domínio da Vercel e dos previews.

## Variáveis de ambiente

Nunca commitar `.env` (nem dumps de banco). Use `.env.example` como referência.

| Variável | Uso |
|---|---|
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` | banco do compose |
| `DATABASE_URL` | conexão do backend (PostgreSQL no compose; SQLite no modo rápido) |
| `SECRET_KEY` | assinatura do JWT — **obrigatória**, sem valor padrão |
| `ACCESS_TOKEN_EXPIRE_DAYS` | validade do token (padrão 30) |
| `ROOT_PATH` | prefixo público da API (`/poa/api` na VPS; vazio em domínio próprio) |
| `CORS_ORIGINS` | JSON com as origens liberadas do frontend |
| `VITE_BASE` | base do build do Vite (`/poa/` na VPS; `/` local) |
| `VITE_API_URL` | URL da API no build da Vercel |

## Autenticação (resumo)

- Login em `POST /auth/login` (form-data) por **`username` + senha** — não é e-mail.
- JWT HS256 (30 dias), senhas com Argon2id; trocar a senha invalida tokens antigos.
- Papel e status do usuário são lidos **do banco a cada requisição**, nunca do token.

## Permissões (resumo)

Papéis: `gestor`, `socio`, `colaborador`. **Sócio e colaborador têm as mesmas permissões na
API** — a diferença é só visual no front.

- **Leitura:** todo usuário autenticado lê tudo.
- **Escrita:** gestor em qualquer projeto; sócio não escreve; colaborador só alterna
  `done` de tarefas e itens de checklist dos projetos em que é membro.
- Toda rota exige autenticação, exceto `POST /auth/login` e `GET /health`.
- Fonte única da verdade: `backend/app/core/permissions.py` + `backend/app/api/deps.py`.
  Mudou permissão? Atualize código, `tests/api/test_authorization_matrix.py`, tabela do
  `backend/AGENTS.md` e README no mesmo commit.

## Antes de considerar pronto

- **Backend:** `make lint` e `make test` verdes (testes rodam em SQLite em memória, ~5 s).
- **Frontend:** `npm run lint` e `npm run build` limpos.
- **Bug corrigido = teste que reproduz o bug**, escrito antes da correção.
- Model mudou sem migração → `tests/test_migrations.py` falha. Revise sempre a migração
  gerada (autogenerate não detecta renomeações: vira drop + add).
- Mudança que aparece na tela → validar no navegador (desktop e mobile até 768px), não só
  no build.

## Convenções

- **Idioma:** identificadores, nomes de arquivos e commits técnicos em **inglês**;
  mensagens para o usuário, docstrings e documentação em **português**.
- Backend: camadas `routers → services → models/core`; router não consulta banco nem faz
  `commit`; service nunca levanta `HTTPException`.
- Frontend: estilos só com styled-components + variáveis CSS (`GlobalStyle.js`); ícones de
  `lucide-react` pelos tokens de `src/styles/designTokens.js`; reutilizar `Button`/`IconButton`
  em vez de criar botão local.
- Sem lógica duplicada: no backend, extraia para `services/_common.py`; no front, para
  `components/` ou `utils/`.
- Commits pequenos e descritivos, em português quando a mensagem for de negócio (padrão do
  histórico do repositório).

## Não fazer

- Não commitar `.env`, chaves ou dumps de banco.
- Não usar `Base.metadata.create_all` fora dos testes; não editar migração já aplicada.
- Não criar rota de escrita aberta a não gestores "só por enquanto".
- Não trocar o contrato de um endpoint que já está em produção sem checar o bundle/app
  antigo que ainda consome a API.
- Não criar página/rota nova no front sem checar as regras de permissão em
  `frontend/src/utils/permissoes.js`.
