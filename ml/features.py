"""Feature engineering shared by training and tests."""

import pandas as pd


def extract_property_type(house_type: pd.Series) -> pd.Series:
    """'2 BHK Flat for Rent in ...' -> 'Flat'. Unrecognised titles become 'Flat'."""
    found = house_type.str.extract(r"\b(Flat|House|Villa)\s+for\b", expand=False)
    return found.fillna("Flat")
