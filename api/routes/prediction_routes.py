import time
from typing import Literal

from fastapi import APIRouter, Depends, Query, Request

from api.controllers.prediction_controller import PredictionController
from api.repositories.model_repository import ModelRepository
from api.schemas.prediction import (
    BatchPredictRequest,
    BatchPredictResponse,
    CitiesSummaryResponse,
    CompareRequest,
    CompareResponse,
    LocalitiesResponse,
    ReadyResponse,
    RentRequest,
    RentResponse,
    WhatIfResponse,
)
from api.services.prediction_service import PredictionService


def init_controller_state(app) -> PredictionController:
    """Initialize and attach controller & startup timestamp to FastAPI app.state."""
    if not hasattr(app.state, "started_at"):
        app.state.started_at = time.time()
    if not hasattr(app.state, "controller"):
        repo = ModelRepository()
        service = PredictionService(repo)
        app.state.repo = repo
        app.state.controller = PredictionController(service)
    return app.state.controller


def get_controller(request: Request) -> PredictionController:
    controller = getattr(request.app.state, "controller", None)
    if controller is None:
        return init_controller_state(request.app)
    return controller


def get_started_at(request: Request) -> float:
    started_at = getattr(request.app.state, "started_at", None)
    if started_at is None:
        init_controller_state(request.app)
        return request.app.state.started_at
    return started_at


router = APIRouter(prefix="/api", tags=["SmartRent"])


@router.get("/health", summary="Liveness check")
def health():
    return {"status": "ok"}


@router.get("/ready", response_model=ReadyResponse, summary="Readiness & model status")
def ready(
    controller: PredictionController = Depends(get_controller),
    started_at: float = Depends(get_started_at),
):
    return controller.ready(started_at)


@router.get("/options", summary="Supported cities, localities, furnishing, and property types")
def options(controller: PredictionController = Depends(get_controller)):
    return controller.options()


@router.get("/model-info", summary="Active ML model metrics and benchmark comparison")
def model_info(controller: PredictionController = Depends(get_controller)):
    return controller.model_info()


@router.get(
    "/localities",
    response_model=LocalitiesResponse,
    summary="Search and sort localities with median rent and listing counts",
)
def search_localities(
    city: str | None = Query(default=None, description="Optional city filter"),
    q: str = Query(default="", description="Case-insensitive locality search query"),
    min_listings: int = Query(default=1, ge=1, le=500),
    sort: Literal["listings", "median_rent_asc", "median_rent_desc", "name"] = Query(
        default="listings"
    ),
    limit: int = Query(default=50, ge=1, le=200),
    controller: PredictionController = Depends(get_controller),
):
    return controller.search_localities(
        city=city,
        q=q,
        min_listings=min_listings,
        sort=sort,
        limit=limit,
    )


@router.get(
    "/cities/summary",
    response_model=CitiesSummaryResponse,
    summary="Per-city market medians, coverage, and top localities",
)
def cities_summary(controller: PredictionController = Depends(get_controller)):
    return controller.cities_summary()


@router.post("/predict", response_model=RentResponse, summary="Estimate monthly rent")
def predict(
    req: RentRequest,
    controller: PredictionController = Depends(get_controller),
):
    return controller.predict(req)


@router.post(
    "/predict/batch",
    response_model=BatchPredictResponse,
    summary="Batch rent estimation (up to 50 properties)",
)
def predict_batch(
    req: BatchPredictRequest,
    controller: PredictionController = Depends(get_controller),
):
    return controller.predict_batch(req.items)


@router.post(
    "/compare",
    response_model=CompareResponse,
    summary="Compare 2 to 6 properties side-by-side",
)
def compare(
    req: CompareRequest,
    controller: PredictionController = Depends(get_controller),
):
    return controller.compare(req.items)


@router.post(
    "/what-if",
    response_model=WhatIfResponse,
    summary="Analyze how furnishing, area, and bedroom changes impact rent",
)
def what_if(
    req: RentRequest,
    controller: PredictionController = Depends(get_controller),
):
    return controller.what_if(req)
