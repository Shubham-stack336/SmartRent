import json
import time
from pathlib import Path

import joblib

from api.config import META_PATH as DEFAULT_META_PATH
from api.config import MODEL_PATH as DEFAULT_MODEL_PATH
from api.config import ROOT

# Keep module-level constants exported for tests and callers.
MODEL_PATH = DEFAULT_MODEL_PATH
META_PATH = DEFAULT_META_PATH


class ModelNotLoadedError(RuntimeError):
    """Raised when the trained ML artifact or metadata is unavailable."""


class ModelRepository:
    """Data-access layer: loads the trained model, metadata, and fast lookup indexes."""

    def __init__(
        self,
        model_path: Path = MODEL_PATH,
        meta_path: Path = META_PATH,
    ):
        self.model_path = model_path
        self.meta_path = meta_path
        self._model = None
        self._meta = None
        self._loaded_at: float | None = None
        self._city_lookup: dict[str, str] = {}
        self._furnishing_lookup: dict[str, str] = {}
        self._property_type_lookup: dict[str, str] = {}
        self._locality_lookup: dict[str, dict[str, str]] = {}
        self._locality_index: list[dict] = []
        self.reload()

    def reload(self) -> None:
        if not self.model_path.exists() or not self.meta_path.exists():
            raise ModelNotLoadedError(
                "Trained model not found. Run: python -m ml.training.train"
            )
        self._model = joblib.load(self.model_path)
        self._meta = json.loads(self.meta_path.read_text(encoding="utf-8"))
        self._loaded_at = time.time()
        self._build_indexes()

    def _build_indexes(self) -> None:
        meta = self._meta
        self._city_lookup = {c.lower(): c for c in meta["cities"]}
        self._furnishing_lookup = {f.lower(): f for f in meta["furnishing"]}
        self._property_type_lookup = {p.lower(): p for p in meta["property_types"]}
        self._locality_lookup = {
            city: {loc.lower(): loc for loc in locs}
            for city, locs in meta["localities"].items()
        }

        city_medians = meta.get("city_median_rent", {})
        locality_stats = meta.get("locality_stats", {})
        index: list[dict] = []
        for city in meta["cities"]:
            city_med = float(city_medians.get(city, 0.0))
            for locality, stats in locality_stats.get(city, {}).items():
                median_rent = float(stats["median_rent"])
                ratio = round(median_rent / city_med, 2) if city_med > 0 else 1.0
                index.append(
                    {
                        "city": city,
                        "locality": locality,
                        "median_rent": median_rent,
                        "listings": int(stats["listings"]),
                        "city_median": city_med,
                        "vs_city_ratio": ratio,
                    }
                )
        self._locality_index = index

    def is_loaded(self) -> bool:
        return self._model is not None and self._meta is not None

    def get_loaded_at(self) -> float | None:
        return self._loaded_at

    def get_model(self):
        if self._model is None:
            raise ModelNotLoadedError("Model is not loaded.")
        return self._model

    def get_metadata(self) -> dict:
        if self._meta is None:
            raise ModelNotLoadedError("Model metadata is not loaded.")
        return self._meta

    def resolve_city(self, city: str) -> str | None:
        return self._city_lookup.get(city.strip().lower())

    def resolve_furnishing(self, furnishing: str) -> str | None:
        return self._furnishing_lookup.get(furnishing.strip().lower())

    def resolve_property_type(self, property_type: str) -> str | None:
        return self._property_type_lookup.get(property_type.strip().lower())

    def resolve_locality(self, canonical_city: str, locality: str) -> str | None:
        return self._locality_lookup.get(canonical_city, {}).get(locality.strip().lower())

    def get_locality_index(self) -> list[dict]:
        return self._locality_index


__all__ = ["META_PATH", "MODEL_PATH", "ModelNotLoadedError", "ModelRepository", "ROOT"]
