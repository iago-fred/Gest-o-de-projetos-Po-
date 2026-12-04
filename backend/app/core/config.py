"""Configuração da aplicação, lida de variáveis de ambiente / arquivo .env."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/poa"
    secret_key: str  # obrigatória: sem default de propósito
    jwt_algorithm: str = "HS256"
    access_token_expire_days: int = 30
    # Prefixo público quando a API é servida atrás de um proxy em subpath.
    root_path: str = ""
    cors_origins: list[str] = [
        "http://localhost:5173",
        "https://gestao-projetos-poa.vercel.app",
    ]


settings = Settings()
