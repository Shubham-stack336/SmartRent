from collections import OrderedDict
import time

import pandas as pd
from threadpoolctl import threadpool_limits

from api.config import PREDICTION_CACHE_SIZE
from api.repositories.model_repository import ModelRepository
from api.schemas.prediction import RentRequest
from ml.preprocessing.preprocess import FEATURES


class InvalidInputError(ValueError):
    """Raised when request parameters fall outside known categories or bounds."""


class PredictionService:
    """Business logic: validates inputs, caches predictions, and runs vectorized inference."""

    def __init__(
        self,
        repo: ModelRepository,
        cache_size: int = PREDICTION_CACHE_SIZE,
    ):
        self.repo = repo
        self._cache_size = max(0, cache_size)
        self._cache: OrderedDict[tuple, dict] = OrderedDict()

    def get_options(self) -> dict:
        meta = self.repo.get_metadata()
        return {
            k: meta[k] for k in ("cities", "furnishing", "property_types", "localities")
        }

    def get_model_info(self) -> dict:
        meta = self.repo.get_metadata()
        keys = ("model", "mae", "rmse", "r2", "median_ape", "range_coverage", "comparison")
        return {k: meta[k] for k in keys}

    def get_readiness(self, started_at: float) -> dict:
        meta = self.repo.get_metadata()
        total_localities = sum(len(v) for v in meta["localities"].values())
        return {
            "status": "ready",
            "model_loaded": self.repo.is_loaded(),
            "model_name": meta["model"],
            "cities_count": len(meta["cities"]),
            "total_localities": total_localities,
            "uptime_seconds": round(max(0.0, time.time() - started_at), 2),
        }

    def _normalize_request(self, req: RentRequest) -> dict:
        city = self.repo.resolve_city(req.city)
        if city is None:
            raise InvalidInputError(f"Unknown city: {req.city}")

        furnishing = self.repo.resolve_furnishing(req.furnishing)
        if furnishing is None:
            raise InvalidInputError(f"Unknown furnishing: {req.furnishing}")

        property_type = self.repo.resolve_property_type(req.property_type)
        if property_type is None:
            raise InvalidInputError(f"Unknown property type: {req.property_type}")

        locality = self.repo.resolve_locality(city, req.locality)
        if locality is None:
            raise InvalidInputError(
                f"Unknown locality '{req.locality}' for city {city}"
            )

        return {
            "locality": locality,
            "city": city,
            "furnishing": furnishing,
            "property_type": property_type,
            "area": float(req.area),
            "beds": int(req.beds),
            "bathrooms": int(req.bathrooms),
            "balconies": int(req.balconies),
        }

    @staticmethod
    def _cache_key(normalized: dict) -> tuple:
        return tuple(normalized[col] for col in FEATURES)

    def _format_prediction(self, normalized: dict, raw_rent: float) -> dict:
        meta = self.repo.get_metadata()
        city = normalized["city"]
        locality = normalized["locality"]
        stats = meta["locality_stats"][city][locality]
        rent = float(raw_rent)
        return {
            "rent": round(rent, -2),
            "low": round(rent * meta["range_low"], -2),
            "high": round(rent * meta["range_high"], -2),
            "rent_per_sqft": round(rent / normalized["area"], 1),
            "city_median": float(meta["city_median_rent"][city]),
            "locality_median": float(stats["median_rent"]),
            "locality_listings": int(stats["listings"]),
        }

    def _run_model(self, rows: list[dict]) -> list[float]:
        df = pd.DataFrame(rows)[FEATURES]
        # single/small batch inference: limit worker threads to avoid contention
        with threadpool_limits(limits=1):
            preds = self.repo.get_model().predict(df)
        return [float(val) for val in preds]

    def _get_cached(self, key: tuple) -> dict | None:
        if self._cache_size <= 0 or key not in self._cache:
            return None
        self._cache.move_to_end(key)
        return dict(self._cache[key])

    def _put_cached(self, key: tuple, value: dict) -> None:
        if self._cache_size <= 0:
            return
        self._cache[key] = dict(value)
        self._cache.move_to_end(key)
        while len(self._cache) > self._cache_size:
            self._cache.popitem(last=False)

    def predict(self, req: RentRequest) -> dict:
        normalized = self._normalize_request(req)
        key = self._cache_key(normalized)
        cached = self._get_cached(key)
        if cached is not None:
            return cached

        raw_rent = self._run_model([normalized])[0]
        result = self._format_prediction(normalized, raw_rent)
        self._put_cached(key, result)
        return result

    def predict_batch(self, reqs: list[RentRequest]) -> list[dict]:
        normalized_list = [self._normalize_request(req) for req in reqs]
        results: list[dict | None] = [None] * len(normalized_list)
        missing_indices: list[int] = []
        missing_rows: list[dict] = []

        for idx, norm in enumerate(normalized_list):
            cached = self._get_cached(self._cache_key(norm))
            if cached is not None:
                results[idx] = cached
            else:
                missing_indices.append(idx)
                missing_rows.append(norm)

        if missing_rows:
            raw_preds = self._run_model(missing_rows)
            for idx, norm, raw_rent in zip(missing_indices, missing_rows, raw_preds):
                formatted = self._format_prediction(norm, raw_rent)
                self._put_cached(self._cache_key(norm), formatted)
                results[idx] = formatted

        return [r for r in results if r is not None]

    def compare(self, reqs: list[RentRequest]) -> dict:
        predictions = self.predict_batch(reqs)
        cheapest_index = min(range(len(predictions)), key=lambda i: predictions[i]["rent"])
        best_value_sqft_index = min(
            range(len(predictions)), key=lambda i: predictions[i]["rent_per_sqft"]
        )
        return {
            "count": len(predictions),
            "cheapest_index": cheapest_index,
            "best_value_sqft_index": best_value_sqft_index,
            "items": [
                {"index": idx, "input": req, "prediction": pred}
                for idx, (req, pred) in enumerate(zip(reqs, predictions))
            ],
        }

    def what_if(self, req: RentRequest) -> dict:
        meta = self.repo.get_metadata()
        base_norm = self._normalize_request(req)
        base_req = RentRequest(**base_norm)

        furnishing_options = meta["furnishing"]
        furnishing_reqs = [
            RentRequest(**{**base_norm, "furnishing": f}) for f in furnishing_options
        ]

        area_candidates = sorted(
            {
                base_norm["area"]
                if factor == 1.0
                else round(min(10000.0, max(100.0, base_norm["area"] * factor)), 0)
                for factor in (0.8, 1.0, 1.2)
            }
        )
        area_reqs = [
            RentRequest(**{**base_norm, "area": area_val}) for area_val in area_candidates
        ]

        bed_candidates = sorted(
            {min(10, max(1, base_norm["beds"] + delta)) for delta in (-1, 0, 1)}
        )
        bed_reqs = [
            RentRequest(**{**base_norm, "beds": b}) for b in bed_candidates
        ]

        all_reqs = [base_req, *furnishing_reqs, *area_reqs, *bed_reqs]
        all_preds = self.predict_batch(all_reqs)

        base_pred = all_preds[0]
        base_rent = base_pred["rent"]

        def to_scenario(label: str, value: str | float | int, pred: dict, is_current: bool) -> dict:
            delta_rent = round(pred["rent"] - base_rent, -2)
            delta_pct = round(((pred["rent"] / base_rent) - 1) * 100, 1) if base_rent > 0 else 0.0
            return {
                "label": label,
                "value": value,
                "rent": pred["rent"],
                "low": pred["low"],
                "high": pred["high"],
                "delta_rent": delta_rent,
                "delta_pct": delta_pct,
                "is_current": is_current,
            }

        offset = 1
        f_end = offset + len(furnishing_reqs)
        a_end = f_end + len(area_reqs)

        by_furnishing = [
            to_scenario(f, f, pred, f == base_norm["furnishing"])
            for f, pred in zip(furnishing_options, all_preds[offset:f_end])
        ]
        by_area = [
            to_scenario(
                f"{int(round(area_val))} sq ft",
                area_val,
                pred,
                area_val == base_norm["area"],
            )
            for area_val, pred in zip(area_candidates, all_preds[f_end:a_end])
        ]
        by_beds = [
            to_scenario(f"{b} BHK", b, pred, b == base_norm["beds"])
            for b, pred in zip(bed_candidates, all_preds[a_end:])
        ]

        return {
            "base": base_pred,
            "by_furnishing": by_furnishing,
            "by_area": by_area,
            "by_beds": by_beds,
        }

    def search_localities(
        self,
        city: str | None = None,
        q: str = "",
        min_listings: int = 1,
        sort: str = "listings",
        limit: int = 50,
    ) -> dict:
        items = self.repo.get_locality_index()

        if city is not None and city.strip():
            canonical_city = self.repo.resolve_city(city)
            if canonical_city is None:
                raise InvalidInputError(f"Unknown city: {city}")
            items = [item for item in items if item["city"] == canonical_city]

        query = q.strip().lower()
        if query:
            items = [item for item in items if query in item["locality"].lower()]

        if min_listings > 1:
            items = [item for item in items if item["listings"] >= min_listings]

        if sort == "median_rent_asc":
            items = sorted(items, key=lambda item: (item["median_rent"], -item["listings"]))
        elif sort == "median_rent_desc":
            items = sorted(items, key=lambda item: (-item["median_rent"], -item["listings"]))
        elif sort == "name":
            items = sorted(items, key=lambda item: (item["locality"].lower(), item["city"]))
        else:
            items = sorted(items, key=lambda item: (-item["listings"], item["locality"].lower()))

        total_matches = len(items)
        sliced = items[:limit]
        return {
            "total_matches": total_matches,
            "returned": len(sliced),
            "items": sliced,
        }

    def get_cities_summary(self) -> dict:
        meta = self.repo.get_metadata()
        city_medians = meta.get("city_median_rent", {})
        locality_stats = meta.get("locality_stats", {})

        summaries = []
        for city in meta["cities"]:
            stats_map = locality_stats.get(city, {})
            total_listings = sum(int(s["listings"]) for s in stats_map.values())
            top_locs = sorted(
                (
                    {
                        "locality": loc,
                        "median_rent": float(s["median_rent"]),
                        "listings": int(s["listings"]),
                    }
                    for loc, s in stats_map.items()
                ),
                key=lambda item: (-item["listings"], -item["median_rent"]),
            )[:5]
            summaries.append(
                {
                    "city": city,
                    "median_rent": float(city_medians.get(city, 0.0)),
                    "locality_count": len(stats_map),
                    "total_listings": total_listings,
                    "top_localities": top_locs,
                }
            )
        return {"cities": summaries}
