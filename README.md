# Gestão de Projetos — Poã Arquitetura

Sistema de gestão de projetos (kanban por etapa), em duas partes neste mesmo repositório:

| Pasta | O que é | Stack |
|---|---|---|
| [`frontend/`](frontend) | Interface web (kanban, agenda, contatos, usuários) | React 19 + Vite + styled-components |
| [`backend/`](backend) | API REST (projetos, tarefas, checklist, contatos, usuários) | Python 3.11+ / FastAPI + PostgreSQL + Alembic |

## Rodando

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
make install
cp .env.example .env      # defina SECRET_KEY
make db                   # PostgreSQL local (Docker)
make migrate
python -m app.cli.create_admin "Seu Nome" voce@poa.com
make run                  # http://localhost:8000/docs
```

Detalhes de arquitetura e permissões: [`backend/AGENTS.md`](backend/AGENTS.md) e [`backend/README.md`](backend/README.md).

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Detalhes: [`frontend/AGENTS.md`](frontend/AGENTS.md).

### Rodando sem Docker e sem PostgreSQL (SQLite)

Para testar/localizar bugs rápido na própria máquina, o backend também roda com
SQLite — não precisa instalar PostgreSQL nem subir container.

**Backend** (Python 3.11+):

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

No `.env`, preencha `SECRET_KEY` e troque a linha do banco para:

```env
DATABASE_URL=sqlite+pysqlite:///./poa.db
```

Depois:

```bash
alembic upgrade head
python -m app.cli.create_admin "Seu Nome" seu.usuario seu@email.com
uvicorn app.main:app --reload --port 8090
```

**Frontend** (Node 20+), em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Abra **http://localhost:5173**. O `frontend/.env.development` já aponta para a API
em `http://127.0.0.1:8090`. Para começar do zero, apague `backend/poa.db` e rode
`alembic upgrade head` de novo.

> Estado atual: o frontend consome **100% da API** — login, usuários, contatos, órgãos,
> projetos, etapas, tarefas e checklists de documentos. Não há mais dados mock/localStorage.

## Deploy em containers (VPS)

O `docker-compose.yml` da raiz sobe a stack completa: PostgreSQL, API e frontend.

```bash
cp .env.example .env        # preencha POSTGRES_PASSWORD, SECRET_KEY e CORS_ORIGINS
docker compose up -d --build
docker compose ps
```

No uso local, o app fica em **http://localhost:8091** e a API em
**http://localhost:8090** (docs em http://localhost:8090/docs). O `.env.example`
já vem com `VITE_BASE=/` para esse acesso direto. Na VPS, troque para
`VITE_BASE=/poa/` (é o que publica em `https://il.api.br/poa/`).

Primeiro gestor, depois de subir a stack:

```bash
docker compose exec -T api python -m app.cli.create_admin "Seu Nome" seu.usuario seu@email.com
```

- **db**: PostgreSQL 16, volume `poa_pgdata` (sem porta exposta no host)
- **api**: FastAPI em `127.0.0.1:8090`, aplica `alembic upgrade head` ao iniciar
- **web**: build do Vite servido por Nginx em `127.0.0.1:8091`

O Caddy da VPS publica o app em `https://il.api.br/poa/` e a API em
`https://il.api.br/poa/api/` (docs em `https://il.api.br/poa/api/docs`). O build do front
usa `VITE_BASE=/poa/`. Para servir em um domínio próprio, use `VITE_BASE=/` e ajuste o
`Caddyfile`.

Atualizações: `./deploy.sh` (git pull + rebuild + up).

### Frontend na Vercel

Se o frontend for publicado na Vercel (root directory `frontend`), configure **apenas**:

- `VITE_API_URL` = `https://il.api.br/poa/api`

Não defina `VITE_BASE` (na raiz da Vercel o padrão `/` está correto). A API aceita CORS de
`https://gestao-projetos-poa.vercel.app` e dos previews do projeto.

Primeiro gestor (o login usa **username**, não e-mail):

```bash
docker compose exec -T api python -m app.cli.create_admin "Nome" usuario email@exemplo.com
```
