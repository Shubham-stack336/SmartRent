import json
from pathlib import Path

import joblib
import numpy as np
from sklearn.base import clone
from sklearn.compose import TransformedTargetRegressor
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPRegressor
from sklearn.pipeline import Pipeline

from ml.evaluate import range_coverage, range_ratios, regression_metrics
from ml.preprocessing.preprocess import (
    build_preprocessor, clean_data, load_all_data, split_features_target,
)

ROOT = Path(__file__).resolve().parent.parent.parent
RAW_DATA_DIR = ROOT / "ml/data/raw"
DATA_PATH = RAW_DATA_DIR / "data.csv"
MODEL_PATH = ROOT / "ml/models/rent_model.pkl"
META_PATH = ROOT / "ml/models/metadata.json"
SEED = 42


def log_target(pipe):
    # rent is heavily skewed, so fit on log(rent)
    return TransformedTargetRegressor(
        regressor=pipe, func=np.log1p, inverse_func=np.expm1
    )


def build_models():
    rf = Pipeline([
        ("prep", build_preprocessor()),
        ("rf", RandomForestRegressor(
            n_estimators=120,
            max_samples=50_000,
            min_samples_leaf=3,
            random_state=SEED,
            n_jobs=-1,
        )),
    ])
    hgb = Pipeline([
        ("prep", build_preprocessor()),
        ("hgb", HistGradientBoostingRegressor(
            max_iter=350,
            learning_rate=0.06,
            min_samples_leaf=20,
            random_state=SEED,
        )),
    ])
    # 4-layer neural network: 4 hidden layers + output
    mlp = Pipeline([
        ("prep", build_preprocessor(scale_numeric=True)),
        ("mlp", MLPRegressor(
            hidden_layer_sizes=(128, 64, 32, 16),
            early_stopping=True,
            max_iter=150,
            batch_size=512,
            random_state=SEED,
        )),
    ])
    return {
        "median_baseline": DummyRegressor(strategy="median"),
        "random_forest": log_target(rf),
        "gradient_boosting": log_target(hgb),
        "neural_network_4layer": log_target(mlp),
    }


def build_metadata(df):
    by_city = df.groupby("city")
    locality_stats = {
        city: {
            loc: {"median_rent": float(rents.median()), "listings": int(len(rents))}
            for loc, rents in group.groupby("locality")["rent"]
        }
        for city, group in by_city
    }
    return {
        "cities": sorted(df["city"].unique()),
        "furnishing": sorted(df["furnishing"].unique()),
        "property_types": sorted(df["property_type"].unique()),
        "localities": by_city["locality"].agg(lambda s: sorted(s.unique())).to_dict(),
        "city_median_rent": by_city["rent"].median().to_dict(),
        "locality_stats": locality_stats,
    }


def main():
    df = clean_data(load_all_data(RAW_DATA_DIR))
    print(f"Cleaned rows: {len(df):,} across {df['city'].nunique()} cities: {sorted(df['city'].unique())}")
    X, y = split_features_target(df)
    # 60/20/20: models are chosen on validation, test is touched only once
    X_dev, X_test, y_dev, y_test = train_test_split(
        X, y, test_size=0.2, random_state=SEED
    )
    X_train, X_val, y_train, y_val = train_test_split(
        X_dev, y_dev, test_size=0.25, random_state=SEED
    )

    models, results, val_preds = build_models(), {}, {}
    for name, model in models.items():
        model.fit(X_train, y_train)
        val_preds[name] = model.predict(X_val)
        results[name] = regression_metrics(y_val, val_preds[name])
        print(f"{name:24s} val MAE: {results[name]['mae']:.0f}  R2: {results[name]['r2']:.3f}")

    best = min(results, key=lambda n: results[n]["mae"])
    low, high = range_ratios(y_val, val_preds[best])

    final = clone(models[best]).fit(X_dev, y_dev)
    test_pred = final.predict(X_test)
    test = regression_metrics(y_test, test_pred)
    coverage = range_coverage(y_test, test_pred, low, high)
    print(f"best model: {best}")
    print(f"test MAE: {test['mae']:.0f}  R2: {test['r2']:.3f}  "
          f"median error: {test['median_ape']:.1%}  range coverage: {coverage:.1%}")

    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(final, MODEL_PATH, compress=3)
    meta = {
        "model": best,
        **test,
        "range_low": low,
        "range_high": high,
        "range_coverage": coverage,
        "comparison": results,
        **build_metadata(df),
    }
    META_PATH.write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print("saved", MODEL_PATH)


if __name__ == "__main__":
    main()
