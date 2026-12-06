from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "AgriLens AI"
    APP_VERSION: str = "2.0.0"
    ENVIRONMENT: str = "development"
    MODEL_PATH: str = "data/plant_disease_detection.h5"
    CONFIDENCE_THRESHOLD: float = 0.60
    MAX_FILE_SIZE_MB: int = 5
    ALLOWED_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    GEMINI_API_KEY: str = ""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
