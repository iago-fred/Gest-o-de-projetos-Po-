.PHONY: install run test lint format db migrate migration

install:       ## instala dependências (use dentro de um venv)
	pip install -r requirements-dev.txt

run:           ## sobe a API em modo desenvolvimento
	uvicorn app.main:app --reload

test:          ## roda os testes
	pytest

lint:          ## checa estilo e erros comuns
	ruff check . && ruff format --check .

format:        ## corrige estilo automaticamente
	ruff check --fix . && ruff format .

db:            ## sobe o PostgreSQL local
	docker compose up -d

migrate:       ## aplica as migrações no banco
	alembic upgrade head

migration:     ## gera migração a partir dos models: make migration m="descrição"
	alembic revision --autogenerate -m "$(m)"
