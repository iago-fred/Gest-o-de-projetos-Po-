"""As migrações do Alembic precisam reproduzir exatamente o que os models descrevem."""

from pathlib import Path

from alembic import command
from alembic.config import Config

ROOT = Path(__file__).resolve().parents[1]


def _config(db_path: Path) -> Config:
    config = Config(str(ROOT / "alembic.ini"))
    config.set_main_option("script_location", str(ROOT / "migrations"))
    config.set_main_option("sqlalchemy.url", f"sqlite:///{db_path}")
    return config


def test_migrations_match_models(tmp_path):
    config = _config(tmp_path / "migrations.db")
    command.upgrade(config, "head")
    command.check(config)  # falha se os models mudaram sem migração nova


def test_migrations_can_downgrade(tmp_path):
    config = _config(tmp_path / "migrations.db")
    command.upgrade(config, "head")
    command.downgrade(config, "base")
