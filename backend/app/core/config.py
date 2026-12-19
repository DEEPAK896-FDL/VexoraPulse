from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = ""
    redis_url: str = ""
    supabase_jwt_secret: str = ""
    frontend_origin: str = "http://localhost:5173"


settings = Settings()
