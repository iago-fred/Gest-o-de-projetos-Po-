# Backend — Gestão de Projetos Poã

FastAPI + SQLAlchemy 2 + PostgreSQL + Alembic. Autenticação por token (JWT) com validade de **30 dias**.

> Para contribuir (arquitetura, convenções, regras de permissão), leia o [`AGENTS.md`](AGENTS.md).

## Rodando

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
make install
cp .env.example .env                                  # defina SECRET_KEY
make db                                               # PostgreSQL local (Docker)
make migrate                                          # cria as tabelas
python -m app.cli.create_admin "Seu Nome" seu.usuario voce@poa.com  # primeiro gestor (login por username)
make run
```

Docs interativas em http://localhost:8000/docs (botão **Authorize**: `username` = e-mail).
Outros comandos: `make test`, `make lint`, `make format`, `make migration m="descrição"`.

## Papéis e permissões

Papéis: `gestor`, `socio` e `colaborador`. **Sócio e colaborador têm exatamente as mesmas
permissões na API** — a diferença entre eles é só de apresentação no frontend.

Todos os usuários autenticados **leem tudo**. Na escrita:

| Ação | Gestor | Sócio / Colaborador |
|---|---|---|
| Criar, editar (inclui o responsável) e excluir tarefa | ✅ qualquer projeto | ❌ |
| Marcar/desmarcar o checkbox de uma tarefa | ✅ qualquer projeto | ✅ só onde é membro |
| Marcar/desmarcar item do checklist de documentos dos órgãos | ✅ qualquer projeto | ✅ só onde é membro |
| Criar, renomear e excluir itens do checklist | ✅ | ❌ |
| Editar projeto, mover no kanban, criar/excluir projeto | ✅ | ❌ |
| Incluir/remover membros do projeto | ✅ | ❌ |
| Órgãos de aprovação (criar, editar, excluir) | ✅ | ❌ |
| Contatos (criar, editar, excluir) | ✅ | ❌ |
| Usuários (criar, editar, desativar) | ✅ | ❌ |

## Endpoints

- `POST /auth/login` · `GET /auth/me` · `POST /auth/change-password`
- `GET/POST /users` · `GET/PATCH /users/{id}`
- `GET/POST /projects` (`?stage=iphan`) · `GET/PATCH/DELETE /projects/{id}`
  (o projeto traz as 7 `stages` com `start_date`, `end_date` e `completed_at`)
- `POST/DELETE /projects/{id}/members/{user_id}`
- `GET/POST /projects/{id}/tasks` · `PATCH/DELETE /projects/{id}/tasks/{task_id}`
- `GET/POST /projects/{id}/checklist` (`?approval_body_id=`) · `PATCH/DELETE /projects/{id}/checklist/{item_id}`
- `GET/POST /approval-bodies` · `GET/PATCH/DELETE /approval-bodies/{id}`
- `GET/POST /contacts` (`?project_id=&approval_body_id=`) · `GET/PATCH/DELETE /contacts/{id}`

Etapas (`stage`): `viabilidade`, `estudo_preliminar`, `iphan`, `legal`, `anteprojeto`,
`executivo`, `obra_pos_obra`. Todo projeto nasce com as 7 etapas; `PATCH /projects/{id}`
aceita `stages` (lista de `{stage, start_date, end_date, completed_at}`) para atualizar as
datas. O projeto retorna `is_overdue` (término da etapa atual vencido e não concluída) para
o card do kanban.

## Em produção

HTTPS, `SECRET_KEY` longa e secreta (`python -c "import secrets; print(secrets.token_urlsafe(64))"`),
`CORS_ORIGINS` só com o domínio do frontend, e `make migrate` a cada deploy.
