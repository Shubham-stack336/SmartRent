"""Evaluation helpers: point metrics and prediction-range calibration."""

import numpy as np
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error


def regression_metrics(y_true, y_pred) -> dict[str, float]:
    y_true, y_pred = np.asarray(y_true, float), np.asarray(y_pred, float)
    return {
        "mae": float(mean_absolute_error(y_true, y_pred)),
        "rmse": float(root_mean_squared_error(y_true, y_pred)),
        "r2": float(r2_score(y_true, y_pred)),
        "median_ape": float(np.median(np.abs(y_pred - y_true) / y_true)),
    }


def range_ratios(y_true, y_pred, coverage=0.8) -> tuple[float, float]:
    """Multipliers (low, high) on a prediction that cover `coverage` of actual rents.

    Ratios are used instead of +/- MAE because error grows with rent: one flat
    rupee amount is far too wide for cheap homes and too narrow for costly ones.
    """
    ratio = np.asarray(y_true, float) / np.asarray(y_pred, float)
    tail = (1 - coverage) / 2
    low, high = np.quantile(ratio, [tail, 1 - tail])
    return float(min(low, 1.0)), float(max(high, 1.0))


def range_coverage(y_true, y_pred, low, high) -> float:
    y_true, y_pred = np.asarray(y_true, float), np.asarray(y_pred, float)
    return float(np.mean((y_true >= y_pred * low) & (y_true <= y_pred * high)))
