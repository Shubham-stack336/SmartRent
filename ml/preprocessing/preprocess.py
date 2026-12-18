from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.model_selection import KFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import (
    FunctionTransformer, OneHotEncoder, StandardScaler, TargetEncoder,
)

from ml.features import extract_property_type

CAT_COLS = ["city", "furnishing", "property_type"]
NUM_COLS = ["area", "beds", "bathrooms", "balconies"]
FEATURES = ["locality", *CAT_COLS, *NUM_COLS]
TARGET = "rent"

CITY_ALIASES = {
    "Delhi": "New Delhi",
}

PROPERTY_TYPE_MAP = {
    "Apartment": "Flat",
    "Independent Floor": "Flat",
    "Studio Apartment": "Flat",
    "Penthouse": "Flat",
    "Independent House": "House",
    "House": "House",
    "Villa": "Villa",
    "Flat": "Flat",
}


def combine_city_locality(X):
    """Pair city and locality so shared names like MG Road stay city-specific."""
    if isinstance(X, pd.DataFrame):
        combined = X["city"].astype(str) + " :: " + X["locality"].astype(str)
    else:
        combined = pd.Series(X[:, 0]).astype(str) + " :: " + pd.Series(X[:, 1]).astype(str)
    return combined.to_frame("city_locality")


def _normalize_frame(df):
    out = df[[*FEATURES, TARGET]].copy()
    for col in ("locality", "city", "furnishing", "property_type"):
        out[col] = out[col].astype(str).str.strip()
    out["city"] = out["city"].replace(CITY_ALIASES)
    out = out[
        (out["locality"] != "")
        & (out["locality"].str.lower() != "nan")
        & (out["city"] != "")
        & (out["city"].str.lower() != "nan")
    ]
    for col in (*NUM_COLS, TARGET):
        out[col] = pd.to_numeric(out[col], errors="coerce")
    return out


def load_data(path):
    df = pd.read_csv(path)
    df["property_type"] = extract_property_type(df["house_type"])
    return df


def load_all_data(data_dir):
    """Load and harmonize the base dataset plus additional multi-city CSVs."""
    root = Path(data_dir)
    frames = []

    base_path = root / "data.csv"
    if base_path.exists():
        frames.append(_normalize_frame(load_data(base_path)))

    all_cities_path = root / "all_cities_cleaned.csv"
    if all_cities_path.exists():
        raw = pd.read_csv(all_cities_path)
        mapped = pd.DataFrame({
            "locality": raw["locality"],
            "city": raw["city"],
            "furnishing": raw["furnish_type"],
            "property_type": raw["property_type"].map(PROPERTY_TYPE_MAP).fillna("Flat"),
            "area": raw["area"],
            "beds": raw["bedroom"],
            "bathrooms": raw["bathroom"],
            "balconies": np.nan,
            "rent": raw["price"],
        })
        frames.append(_normalize_frame(mapped))

    house_rent_path = root / "house_rent_dataset.csv"
    if house_rent_path.exists():
        raw = pd.read_csv(house_rent_path)
        mapped = pd.DataFrame({
            "locality": raw["Area Locality"],
            "city": raw["City"],
            "furnishing": raw["Furnishing Status"],
            "property_type": "Flat",
            "area": raw["Size"],
            "beds": raw["BHK"],
            "bathrooms": raw["Bathroom"],
            "balconies": np.nan,
            "rent": raw["Rent"],
        })
        frames.append(_normalize_frame(mapped))

    if not frames:
        raise FileNotFoundError(f"No training CSV files found in {root}")

    return pd.concat(frames, ignore_index=True)


def clean_data(df):
    # same listing posted twice would otherwise land in both train and test
    df = df.dropna(subset=["locality", *CAT_COLS, "area", "beds", "bathrooms", TARGET])
    df = df.drop_duplicates(subset=[*FEATURES, TARGET])
    df = df[(df["area"] >= 100) & (df["area"] <= 10000)]
    df = df[df["beds"].between(1, 10) & df["bathrooms"].between(0, 10)]
    df = df[df[TARGET].between(1000, 2_000_000)]
    return df.reset_index(drop=True)


def split_features_target(df):
    return df[FEATURES], df[TARGET]


def build_preprocessor(scale_numeric=False):
    # Thousands of (city, locality) pairs: target encoding (cross-fitted, so no
    # leakage) beats one-hot on accuracy and keeps the saved model small.
    cv = KFold(n_splits=5, shuffle=True, random_state=42)
    encode = make_pipeline(
        FunctionTransformer(combine_city_locality, validate=False),
        TargetEncoder(target_type="continuous", cv=cv),
    )
    other_num_cols = [c for c in NUM_COLS if c != "area"]
    if scale_numeric:
        # neural nets extrapolate badly, so log the long-tailed area before scaling
        loc = make_pipeline(encode, StandardScaler())
        area = make_pipeline(
            SimpleImputer(strategy="median"),
            FunctionTransformer(np.log1p),
            StandardScaler(),
        )
        num = make_pipeline(SimpleImputer(strategy="median"), StandardScaler())
    else:
        loc = encode
        area = SimpleImputer(strategy="median")
        num = SimpleImputer(strategy="median")
    return ColumnTransformer([
        ("loc", loc, ["city", "locality"]),
        ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CAT_COLS),
        ("area", area, ["area"]),
        ("num", num, other_num_cols),
    ])
