from contextlib import asynccontextmanager
import logging
import time
import uuid

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from api.config import DIST_DIR, get_cors_origin_regex, get_cors_origins
from api.repositories.model_repository import ModelNotLoadedError
from api.routes.prediction_routes import init_controller_state, router as prediction_router

logger = logging.getLogger("smartrent.api")

DIST = DIST_DIR


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        init_controller_state(app)
        logger.info("SmartRent model and metadata preloaded")
    except ModelNotLoadedError as exc:
        logger.warning("Starting without loaded model: %s", exc)
    yield


app = FastAPI(
    title="SmartRent API",
    description="ML-powered monthly rent estimator and locality market analytics for Indian cities.",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_origin_regex=get_cors_origin_regex(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_request_context(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex[:12]
    start = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Process-Time-Ms"] = str(elapsed_ms)
    if request.url.path.startswith("/api"):
        logger.info(
            "%s %s -> %s (%.2fms) [%s]",
            request.method,
            request.url.path,
            response.status_code,
            elapsed_ms,
            request_id,
        )
    return response


@app.exception_handler(ModelNotLoadedError)
async def model_not_loaded_handler(_request: Request, exc: ModelNotLoadedError):
    return JSONResponse(status_code=503, content={"detail": str(exc)})


app.include_router(prediction_router)

# Only the built frontend is served when present (local unified mode).
# On split Render + Vercel deployments, return clean API metadata on "/".
if (DIST / "index.html").exists():
    app.mount("/", StaticFiles(directory=DIST, html=True), name="frontend")
else:
    @app.get("/")
    def api_root():
        return {
            "service": "SmartRent API",
            "status": "ok",
            "health": "/api/health",
            "ready": "/api/ready",
            "docs": "/docs",
        }
