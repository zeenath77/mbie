"""
MBIE Backend Configuration
"""
from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # App
    APP_NAME: str = "MBIE"
    DEBUG: bool = False
    SECRET_KEY: str = "change-me-in-production"

    # CORS
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "https://your-production-domain.com",
    ]

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://mbie:mbie@localhost:5432/mbie_db"
    REDIS_URL: str = "redis://localhost:6379"

    # AI / ML APIs
    OPENAI_API_KEY: str = ""            # For GPT-4o transcript scoring
    ANTHROPIC_API_KEY: str = ""         # For behavioral insight generation
    DEEPFACE_MODEL: str = "VGG-Face"    # Facial emotion model
    WHISPER_MODEL: str = "large-v3"     # Speech-to-text model

    # Analysis Config
    EMOTION_CONFIDENCE_THRESHOLD: float = 0.65
    DECEPTION_FLAG_THRESHOLD: float = 0.40
    MIN_SPEECH_WPM: int = 80
    MAX_SPEECH_WPM: int = 200
    FILLER_WORDS: List[str] = ["um", "uh", "like", "you know", "basically", "literally"]

    # Sessions
    SESSION_TIMEOUT_MINUTES: int = 120
    MAX_CONCURRENT_SESSIONS: int = 50

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
