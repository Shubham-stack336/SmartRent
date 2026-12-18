import numpy as np
import pandas as pd

from ml.data import RAW_DATA_PATH
from ml.evaluate import range_coverage, range_ratios, regression_metrics
from ml.features import extract_property_type
from ml.preprocessing.preprocess import FEATURES, clean_data, load_data


def test_property_type_extracted_with_fallback():
    s = pd.Series(["2 BHK Flat for Rent in X", "3 BHK Villa for Rent in Y", "odd title"])
    assert extract_property_type(s).tolist() == ["Flat", "Villa", "Flat"]


def test_clean_data_bounds_and_no_duplicates():
    df = clean_data(load_data(RAW_DATA_PATH))
    assert df["area"].between(100, 10000).all()
    assert not df.duplicated(subset=[*FEATURES, "rent"]).any()


def test_leaky_column_is_not_a_feature():
    assert "area_rate" not in FEATURES
    assert "rent" not in FEATURES


def test_metrics_perfect_prediction():
    m = regression_metrics([10, 20, 30], [10, 20, 30])
    assert m["mae"] == 0 and m["r2"] == 1


def test_range_covers_requested_share():
    rng = np.random.default_rng(0)
    pred = rng.uniform(5000, 100000, 2000)
    actual = pred * rng.lognormal(0, 0.3, 2000)
    low, high = range_ratios(actual, pred, coverage=0.8)
    assert low < 1 < high
    assert abs(range_coverage(actual, pred, low, high) - 0.8) < 0.01
