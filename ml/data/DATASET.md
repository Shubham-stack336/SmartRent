# Dataset notes

## Datasets used in this repo

Training (`ml/training/train.py` via `ml/preprocessing/preprocess.py:load_all_data`) harmonizes all available raw CSVs in `ml/data/raw/`:

1. `ml/data/raw/data.csv` (~7,691 rows): Mumbai, Pune, Bangalore, New Delhi, Nagpur
2. `ml/data/raw/all_cities_cleaned.csv` (~193,011 rows): Ahmedabad, Bangalore, Chennai, Delhi (`New Delhi`), Hyderabad, Kolkata, Mumbai, Pune
3. `ml/data/raw/house_rent_dataset.csv` (~4,746 rows): Bangalore, Chennai, Delhi (`New Delhi`), Hyderabad, Kolkata, Mumbai

Combined coverage: **9 major Indian cities** (`Ahmedabad`, `Bangalore`, `Chennai`, `Hyderabad`, `Kolkata`, `Mumbai`, `Nagpur`, `New Delhi`, `Pune`).

### Base schema (`ml/data/raw/data.csv`)

| Column | Meaning |
|--------|---------|
| house_type | Listing title / property type text |
| locality | Neighbourhood |
| city | Indian city |
| area | Size in sq ft |
| beds | Bedroom count (BHK-like) |
| bathrooms | Bathroom count |
| balconies | Balcony count |
| furnishing | Furnished / Semi-Furnished / Unfurnished |
| area_rate | Rate related to rent/area — **DO NOT use as a model feature (leakage)** |
| rent | **Target** — monthly rent in INR |

### Harmonization notes

- `Delhi` in external datasets is unified to `New Delhi` (overlapping neighborhoods).
- Property types (`Apartment`, `Independent Floor`, `Studio Apartment`, `Penthouse`, `Independent House`, `Villa`) map onto `Flat`, `House`, and `Villa`.
- Missing `balconies` in external datasets are imputed via median inside the scikit-learn preprocessing pipeline (`ml/preprocessing/preprocess.py`).
- Outliers and bounds are filtered to `area` in `[100, 10000]`, `beds` in `[1, 10]`, `bathrooms` in `[0, 10]`, `rent` in `[1000, 2000000]`, and deduplicated on features + target.

## Disclaimer

Predictions are estimates only, not real market quotes or brokerage advice.
