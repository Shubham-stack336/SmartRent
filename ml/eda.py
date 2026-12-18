"""
Phase 1: Exploratory Data Analysis — charts + text summary.

Hinglish:
- Charts se rent distribution, city-wise rent, area vs rent dekhte hain.
- Missing values aur outliers count print karte hain.
- Cleaning abhi nahi — sirf samajhna (understand) hai.
"""

from __future__ import annotations

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")  # charts are only saved to files
import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns

from ml.data import EDA_REPORT_DIR, PROJECT_ROOT, explore_data

sns.set_theme(style="whitegrid", context="notebook")


def _ensure_dir(path: Path) -> Path:
    path.mkdir(parents=True, exist_ok=True)
    return path


def plot_rent_distribution(df: pd.DataFrame, out_dir: Path) -> Path:
    fig, axes = plt.subplots(1, 2, figsize=(12, 4))
    sns.histplot(df["rent"], bins=50, ax=axes[0], color="#1f6f5f")
    axes[0].set_title("Rent distribution (raw)")
    axes[0].set_xlabel("Monthly rent (INR)")

    sns.histplot(df["rent"].clip(upper=df["rent"].quantile(0.99)), bins=50, ax=axes[1], color="#1f6f5f")
    axes[1].set_title("Rent distribution (clipped at p99 for view)")
    axes[1].set_xlabel("Monthly rent (INR)")
    fig.tight_layout()
    path = out_dir / "rent_distribution.png"
    fig.savefig(path, dpi=140)
    plt.close(fig)
    return path


def plot_rent_by_city(df: pd.DataFrame, out_dir: Path) -> Path:
    fig, ax = plt.subplots(figsize=(9, 4.5))
    order = df.groupby("city")["rent"].median().sort_values(ascending=False).index
    sns.boxplot(data=df, x="city", y="rent", order=order, showfliers=False, ax=ax, color="#c4a35a")
    ax.set_title("Rent by city (outliers hidden for readability)")
    ax.set_ylabel("Monthly rent (INR)")
    fig.tight_layout()
    path = out_dir / "rent_by_city.png"
    fig.savefig(path, dpi=140)
    plt.close(fig)
    return path


def plot_area_vs_rent(df: pd.DataFrame, out_dir: Path) -> Path:
    view = df[(df["area"] <= df["area"].quantile(0.99)) & (df["rent"] <= df["rent"].quantile(0.99))]
    fig, ax = plt.subplots(figsize=(8, 5))
    sns.scatterplot(data=view, x="area", y="rent", hue="city", alpha=0.35, s=18, ax=ax)
    ax.set_title("Area vs Rent (p99-clipped view)")
    ax.set_xlabel("Area (sq ft)")
    ax.set_ylabel("Monthly rent (INR)")
    fig.tight_layout()
    path = out_dir / "area_vs_rent.png"
    fig.savefig(path, dpi=140)
    plt.close(fig)
    return path


def plot_furnishing_rent(df: pd.DataFrame, out_dir: Path) -> Path:
    fig, ax = plt.subplots(figsize=(8, 4.5))
    order = ["Unfurnished", "Semi-Furnished", "Furnished"]
    present = [c for c in order if c in set(df["furnishing"].unique())]
    sns.boxplot(data=df, x="furnishing", y="rent", order=present, showfliers=False, ax=ax, color="#5b7c99")
    ax.set_title("Rent by furnishing (outliers hidden)")
    ax.set_ylabel("Monthly rent (INR)")
    fig.tight_layout()
    path = out_dir / "rent_by_furnishing.png"
    fig.savefig(path, dpi=140)
    plt.close(fig)
    return path


def plot_missing_and_outliers(profile: dict, out_dir: Path) -> Path:
    miss = pd.Series({k: v["missing_count"] for k, v in profile["missing"].items()})
    out = pd.Series({k: v["count"] for k, v in profile["outliers_iqr"].items()})

    fig, axes = plt.subplots(1, 2, figsize=(11, 4))
    miss.sort_values(ascending=True).plot(kind="barh", ax=axes[0], color="#6b7280")
    axes[0].set_title("Missing values per column")
    axes[0].set_xlabel("Count")

    out.sort_values(ascending=True).plot(kind="barh", ax=axes[1], color="#b45309")
    axes[1].set_title("IQR outliers per numeric column")
    axes[1].set_xlabel("Count")
    fig.tight_layout()
    path = out_dir / "missing_and_outliers.png"
    fig.savefig(path, dpi=140)
    plt.close(fig)
    return path


def run_eda(path: str | Path | None = None) -> dict:
    out_dir = _ensure_dir(EDA_REPORT_DIR)
    df, profile = explore_data(path)

    chart_paths = {
        "rent_distribution": str(plot_rent_distribution(df, out_dir)),
        "rent_by_city": str(plot_rent_by_city(df, out_dir)),
        "area_vs_rent": str(plot_area_vs_rent(df, out_dir)),
        "rent_by_furnishing": str(plot_furnishing_rent(df, out_dir)),
        "missing_and_outliers": str(plot_missing_and_outliers(profile, out_dir)),
    }

    # JSON-serializable summary (drop nested DataFrame-like bits already dicts)
    summary = {
        "rows": profile["rows"],
        "cols": profile["cols"],
        "schema_ok": profile["schema_ok"],
        "duplicate_rows": profile["duplicate_rows"],
        "cities": profile["cities"],
        "furnishing": profile["furnishing"],
        "rent_mean": profile["rent_mean"],
        "rent_median": profile["rent_median"],
        "missing": profile["missing"],
        "outliers_iqr": profile["outliers_iqr"],
        "leaky_columns": profile["leaky_columns"],
        "safe_feature_candidates": profile["safe_feature_candidates"],
        "charts": {
            k: Path(v).relative_to(PROJECT_ROOT).as_posix() for k, v in chart_paths.items()
        },
        "outlier_decision": (
            "Phase 2 me rent ke extreme outliers (IQR / p99) ko train-split ke BAAD "
            "handle karenge — either winsorize (cap) ya drop. Reason: luxury listings "
            "model ko skew karte hain. area < 100 ya unrealistic huge area bhi filter."
        ),
        "disclaimer": (
            "Predictions are estimates only, not real market quotes or brokerage advice."
        ),
    }

    summary_path = out_dir / "eda_summary.json"
    with summary_path.open("w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    print("=== SmartRent Phase 1 — EDA complete ===")
    print(f"rows={summary['rows']} cities={summary['cities']}")
    print(f"duplicates={summary['duplicate_rows']}")
    print("missing totals:", {k: v['missing_count'] for k, v in summary['missing'].items() if v['missing_count']})
    print("IQR outlier counts:", {k: v['count'] for k, v in summary['outliers_iqr'].items()})
    print("charts saved to:", out_dir)
    print("summary:", summary_path)
    print("LEAKAGE WARNING: never train with area_rate.")
    print("DISCLAIMER:", summary["disclaimer"])
    return summary


if __name__ == "__main__":
    run_eda()
