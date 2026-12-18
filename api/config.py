import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

DEFAULT_MODEL_PATH = ROOT / "ml/models/rent_model.pkl"
DEFAULT_META_PATH = ROOT / "ml/models/metadata.json"

MODEL_PATH = Path(os.getenv("SMARTRENT_MODEL_PATH", DEFAULT_MODEL_PATH))
META_PATH = Path(os.getenv("SMARTRENT_META_PATH", DEFAULT_META_PATH))
DIST_DIR = ROOT / "frontend/dist"

DEFAULT_CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8001",
    "http://127.0.0.1:8001",
]

DEFAULT_CORS_ORIGIN_REGEX = r"^https://[a-zA-Z0-9-]+\.vercel\.app$"


def get_cors_origins() -> list[str]:
    raw = os.getenv("SMARTRENT_CORS_ORIGINS", "")
    if not raw.strip():
        return DEFAULT_CORS_ORIGINS
    return [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]


def get_cors_origin_regex() -> str | None:
    raw = os.getenv("SMARTRENT_CORS_ORIGIN_REGEX", "")
    if raw.strip():
        return raw.strip()
    return DEFAULT_CORS_ORIGIN_REGEX


MAX_BATCH_SIZE = int(os.getenv("SMARTRENT_MAX_BATCH_SIZE", "50"))
PREDICTION_CACHE_SIZE = int(os.getenv("SMARTRENT_PREDICTION_CACHE_SIZE", "512"))
