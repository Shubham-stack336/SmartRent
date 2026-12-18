from fastapi import HTTPException

from api.schemas.prediction import RentRequest
from api.services.prediction_service import InvalidInputError, PredictionService


class PredictionController:
    """Handles request/response concerns and maps service errors to HTTP errors."""

    def __init__(self, service: PredictionService):
        self.service = service

    def ready(self, started_at: float):
        return self.service.get_readiness(started_at)

    def options(self):
        return self.service.get_options()

    def model_info(self):
        return self.service.get_model_info()

    def predict(self, req: RentRequest):
        try:
            return self.service.predict(req)
        except InvalidInputError as e:
            raise HTTPException(status_code=422, detail=str(e))

    def predict_batch(self, reqs: list[RentRequest]):
        try:
            predictions = self.service.predict_batch(reqs)
            return {"count": len(predictions), "predictions": predictions}
        except InvalidInputError as e:
            raise HTTPException(status_code=422, detail=str(e))

    def compare(self, reqs: list[RentRequest]):
        try:
            return self.service.compare(reqs)
        except InvalidInputError as e:
            raise HTTPException(status_code=422, detail=str(e))

    def what_if(self, req: RentRequest):
        try:
            return self.service.what_if(req)
        except InvalidInputError as e:
            raise HTTPException(status_code=422, detail=str(e))

    def search_localities(
        self,
        city: str | None = None,
        q: str = "",
        min_listings: int = 1,
        sort: str = "listings",
        limit: int = 50,
    ):
        try:
            return self.service.search_localities(
                city=city,
                q=q,
                min_listings=min_listings,
                sort=sort,
                limit=limit,
            )
        except InvalidInputError as e:
            raise HTTPException(status_code=422, detail=str(e))

    def cities_summary(self):
        return self.service.get_cities_summary()
