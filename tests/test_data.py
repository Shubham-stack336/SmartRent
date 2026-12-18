"""Phase 1 tests: data loading, schema, missing/outlier helpers."""

from pathlib import Path

import pandas as pd
import pytest

from ml.data import (
    RAW_DATA_PATH,
    REQUIRED_COLUMNS,
    TARGET_COLUMN,
    LEAKY_COLUMNS,
    basic_profile,
    explore_data,
    iqr_outlier_mask,
    load_raw_data,
    missing_value_report,
    outlier_report,
    validate_schema,
)


def test_raw_data_file_exists():
    assert RAW_DATA_PATH.exists(), f"Missing dataset at {RAW_DATA_PATH}"


def test_load_raw_data_shape_and_columns():
    df = load_raw_data()
    assert len(df) > 1000
    assert list(df.columns) == REQUIRED_COLUMNS or set(REQUIRED_COLUMNS).issubset(df.columns)
    assert TARGET_COLUMN in df.columns
    assert df[TARGET_COLUMN].notna().all()


def test_validate_schema_ok_on_real_data():
    df = load_raw_data()
    assert validate_schema(df) == []


def test_validate_schema_detects_missing_column():
    df = pd.DataFrame({"city": ["Mumbai"], "rent": [10000]})
    missing = validate_schema(df)
    assert "area" in missing
    assert "beds" in missing


def test_missing_value_report_all_zero_on_current_csv():
    df = load_raw_data()
    report = missing_value_report(df)
    assert report["missing_count"].sum() == 0


def test_iqr_outlier_mask_flags_extremes():
    s = pd.Series([10, 12, 11, 13, 12, 1000])
    mask = iqr_outlier_mask(s)
    assert bool(mask.iloc[-1]) is True
    assert int(mask.sum()) >= 1


def test_outlier_report_has_rent_and_area():
    df = load_raw_data()
    report = outlier_report(df)
    assert "rent" in report
    assert "area" in report
    assert report["rent"]["count"] >= 0
    assert report["rent"]["max"] > report["rent"]["p99"]


def test_basic_profile_flags_leaky_column():
    df = load_raw_data()
    profile = basic_profile(df)
    assert profile["schema_ok"] is True
    assert "area_rate" in profile["leaky_columns"]
    assert "area_rate" not in profile["safe_feature_candidates"]
    assert profile["duplicate_rows"] == 0


def test_explore_data_returns_profile_keys():
    df, profile = explore_data()
    assert isinstance(df, pd.DataFrame)
    for key in ("rows", "missing", "outliers_iqr", "cities", "rent_median"):
        assert key in profile


def test_load_missing_path_raises():
    with pytest.raises(FileNotFoundError):
        load_raw_data(Path("ml/data/raw/does_not_exist.csv"))
