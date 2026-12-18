from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class RentRequest(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "locality": "Andheri West",
                "city": "Mumbai",
                "area": 800,
                "beds": 2,
                "bathrooms": 2,
                "balconies": 1,
                "furnishing": "Semi-Furnished",
                "property_type": "Flat",
            }
        }
    )

    locality: str = Field(min_length=1, max_length=120)
    city: str = Field(min_length=1, max_length=60)
    # same area limits the model is trained on
    area: float = Field(ge=100, le=10000)
    beds: int = Field(ge=1, le=10)
    bathrooms: int = Field(ge=0, le=10)
    balconies: int = Field(default=0, ge=0, le=10)
    furnishing: str = Field(min_length=1, max_length=40)
    property_type: str = Field(default="Flat", min_length=1, max_length=40)

    @field_validator("locality", "city", "furnishing", "property_type")
    @classmethod
    def strip_and_require_non_empty(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be empty or whitespace")
        return cleaned


class RentResponse(BaseModel):
    rent: float
    low: float
    high: float
    rent_per_sqft: float
    city_median: float
    locality_median: float
    locality_listings: int


class BatchPredictRequest(BaseModel):
    items: list[RentRequest] = Field(min_length=1, max_length=50)


class BatchPredictResponse(BaseModel):
    count: int
    predictions: list[RentResponse]


class CompareRequest(BaseModel):
    items: list[RentRequest] = Field(min_length=2, max_length=6)


class CompareItem(BaseModel):
    index: int
    input: RentRequest
    prediction: RentResponse


class CompareResponse(BaseModel):
    count: int
    cheapest_index: int
    best_value_sqft_index: int
    items: list[CompareItem]


class WhatIfScenario(BaseModel):
    label: str
    value: str | float | int
    rent: float
    low: float
    high: float
    delta_rent: float
    delta_pct: float
    is_current: bool


class WhatIfResponse(BaseModel):
    base: RentResponse
    by_furnishing: list[WhatIfScenario]
    by_area: list[WhatIfScenario]
    by_beds: list[WhatIfScenario]


class LocalityMarketItem(BaseModel):
    city: str
    locality: str
    median_rent: float
    listings: int
    city_median: float
    vs_city_ratio: float


class LocalitiesResponse(BaseModel):
    total_matches: int
    returned: int
    items: list[LocalityMarketItem]


class TopLocalitySummary(BaseModel):
    locality: str
    median_rent: float
    listings: int


class CitySummaryItem(BaseModel):
    city: str
    median_rent: float
    locality_count: int
    total_listings: int
    top_localities: list[TopLocalitySummary]


class CitiesSummaryResponse(BaseModel):
    cities: list[CitySummaryItem]


class ReadyResponse(BaseModel):
    status: Literal["ready"]
    model_loaded: bool
    model_name: str
    cities_count: int
    total_localities: int
    uptime_seconds: float
