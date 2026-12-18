"""
Phase 1: Data loading + exploration helpers (no train/test fit yet).

Hinglish note:
- Pehle sirf data load / check karte hain.
- Scaler / encoder fit yahan nahi — leakage se bachne ke liye.
- area_rate ko feature mat samjho: yeh rent se strongly related hai (leakage risk).
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parent.parent
RAW_DATA_PATH = PROJECT_ROOT / "ml" / "data" / "raw" / "data.csv"
EDA_REPORT_DIR = PROJECT_ROOT / "reports" / "eda"

REQUIRED_COLUMNS = [
    "house_type",
    "locality",
    "city",
    "area",
    "beds",
    "bathrooms",
    "balconies",
    "furnishing",
    "area_rate",
    "rent",
]

TARGET_COLUMN = "rent"
LEAKY_COLUMNS = ["area_rate"]
SAFE_FEATURE_CANDIDATES = [
    "locality",
    "city",
    "area",
    "beds",
    "bathrooms",
    "balconies",
    "furnishing",
]


def load_raw_data(path: str | Path | None = None) -> pd.DataFrame:
    """Load raw CSV. No cleaning, no encoding — raw exploration only."""
    csv_path = Path(path) if path is not None else RAW_DATA_PATH
    if not csv_path.exists():
        raise FileNotFoundError(
            f"Dataset not found at {csv_path}. "
            "Place the CSV at ml/data/raw/data.csv"
        )
    return pd.read_csv(csv_path)


def validate_schema(df: pd.DataFrame) -> list[str]:
    """Return list of missing required columns (empty = OK)."""
    return [c for c in REQUIRED_COLUMNS if c not in df.columns]


def missing_value_report(df: pd.DataFrame) -> pd.DataFrame:
    """Per-column missing counts and percentages."""
    missing = df.isna().sum()
    pct = (missing / len(df) * 100).round(2)
    out = pd.DataFrame({"missing_count": missing, "missing_pct": pct})
    return out.sort_values("missing_count", ascending=False)


def iqr_outlier_mask(series: pd.Series, k: float = 1.5) -> pd.Series:
    """Boolean mask: True where value is outside IQR fences."""
    q1 = series.quantile(0.25)
    q3 = series.quantile(0.75)
    iqr = q3 - q1
    lower = q1 - k * iqr
    upper = q3 + k * iqr
    return (series < lower) | (series > upper)


def outlier_report(
    df: pd.DataFrame,
    columns: list[str] | None = None,
    k: float = 1.5,
) -> dict[str, Any]:
    """
    Detect numeric outliers via IQR rule.

    Decision (Phase 1 finding, clean in Phase 2):
    - Very high rents exist (luxury / data errors). Cap or drop after split.
    - Tiny/huge area values look unrealistic (e.g. 2 sqft, 70k sqft).
    """
    cols = columns or [
        c for c in ("rent", "area", "beds", "bathrooms", "balconies") if c in df.columns
    ]
    report: dict[str, Any] = {}
    for col in cols:
        s = df[col]
        mask = iqr_outlier_mask(s, k=k)
        q1, q3 = float(s.quantile(0.25)), float(s.quantile(0.75))
        iqr = q3 - q1
        report[col] = {
            "count": int(mask.sum()),
            "pct": round(float(mask.mean() * 100), 2),
            "q1": q1,
            "q3": q3,
            "iqr": iqr,
            "lower_fence": q1 - k * iqr,
            "upper_fence": q3 + k * iqr,
            "min": float(s.min()),
            "max": float(s.max()),
            "p99": float(s.quantile(0.99)),
        }
    return report


def basic_profile(df: pd.DataFrame) -> dict[str, Any]:
    """Compact dataset profile for prints / tests."""
    schema_issues = validate_schema(df)
    return {
        "rows": int(len(df)),
        "cols": int(df.shape[1]),
        "columns": list(df.columns),
        "schema_ok": len(schema_issues) == 0,
        "missing_required": schema_issues,
        "duplicate_rows": int(df.duplicated().sum()),
        "cities": sorted(df["city"].dropna().unique().tolist()) if "city" in df else [],
        "furnishing": (
            sorted(df["furnishing"].dropna().unique().tolist())
            if "furnishing" in df
            else []
        ),
        "target": TARGET_COLUMN,
        "leaky_columns": LEAKY_COLUMNS,
        "safe_feature_candidates": SAFE_FEATURE_CANDIDATES,
        "rent_mean": float(df[TARGET_COLUMN].mean()) if TARGET_COLUMN in df else None,
        "rent_median": float(df[TARGET_COLUMN].median()) if TARGET_COLUMN in df else None,
    }


def explore_data(path: str | Path | None = None) -> tuple[pd.DataFrame, dict[str, Any]]:
    """Load + profile + missing + outliers. Used by EDA script and tests."""
    df = load_raw_data(path)
    profile = basic_profile(df)
    profile["missing"] = missing_value_report(df).to_dict(orient="index")
    profile["outliers_iqr"] = outlier_report(df)
    return df, profile


if __name__ == "__main__":
    _, profile = explore_data()
    print("=== SmartRent Phase 1 — Data profile ===")
    print(f"rows={profile['rows']} cols={profile['cols']}")
    print(f"schema_ok={profile['schema_ok']} missing_required={profile['missing_required']}")
    print(f"duplicates={profile['duplicate_rows']}")
    print(f"cities={profile['cities']}")
    print(f"furnishing={profile['furnishing']}")
    print(f"rent mean={profile['rent_mean']:.0f} median={profile['rent_median']:.0f}")
    print("WARNING: do not use area_rate as a feature (leakage risk).")
    print("--- IQR outliers ---")
    for col, info in profile["outliers_iqr"].items():
        print(
            f"{col}: n={info['count']} ({info['pct']}%) "
            f"range=[{info['min']:.0f}, {info['max']:.0f}] "
            f"fence=[{info['lower_fence']:.0f}, {info['upper_fence']:.0f}]"
        )
