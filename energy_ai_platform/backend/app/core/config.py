from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Energy Intelligence Platform"
    env: str = "dev"
    database_url: str = "postgresql+psycopg2://energy:energy@db:5432/energy_ai"
    eia_api_key: str = ""
    news_api_key: str = ""
    gdelt_enabled: bool = True
    data_update_cron: str = "*/5 * * * *"
    model_retrain_cron: str = "0 2 * * *"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()
