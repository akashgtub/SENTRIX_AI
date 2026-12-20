import os

SECRET_KEY = os.getenv("SENTRIX_SECRET_KEY", "sentrix-dev-secret-change-in-prod")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("SENTRIX_ACCESS_TOKEN_EXPIRE_MINUTES", "480")
)
DATABASE_URL = os.getenv("SENTRIX_DATABASE_URL", "sqlite:///./sentrix.db")
CORS_ORIGINS = os.getenv(
    "SENTRIX_CORS_ORIGINS", "http://localhost:3000,http://localhost:3005"
).split(",")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.1:8b")
