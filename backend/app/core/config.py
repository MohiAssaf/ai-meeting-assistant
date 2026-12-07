from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ALLOWED_AUDIO_EXTENSIONS = {".mp3", ".wav", ".m4a"}
MAX_AUDIO_SIZE_BYTES = 20 * 1024 * 1024


class Settings(BaseSettings):

    frontend_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]


    whisper_model_size: str = "base"
    whisper_device: str = "cpu"
    whisper_compute_type: str = "int8"
    whisper_beam_size: int = 5

    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[2] / ".env",
        extra="ignore",
    )


settings = Settings()

FRONTEND_ORIGINS = settings.frontend_origins

WHISPER_MODEL_SIZE = settings.whisper_model_size
WHISPER_DEVICE = settings.whisper_device
WHISPER_COMPUTE_TYPE = settings.whisper_compute_type
WHISPER_BEAM_SIZE = settings.whisper_beam_size
