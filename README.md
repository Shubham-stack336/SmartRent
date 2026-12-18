# SmartRent

Rent prediction for major Indian cities (Ahmedabad, Bangalore, Chennai, Hyderabad, Kolkata, Mumbai, Nagpur, New Delhi, Pune).
Compares a Random Forest, gradient boosting and a 4-layer neural network against a
median baseline, then serves the best one through FastAPI with a React frontend.

## Quick start (Windows)

Needs Python 3.11+ and Node.js. Double-click `run.bat`, or:

```powershell
.\run.bat
```

The first run installs dependencies and trains the model. Then open http://127.0.0.1:8001
(use `run.bat 9000` for another port).

## Manual setup

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m ml.training.train      # rent_model.pkl is git-ignored, so train once after cloning

cd frontend
npm install
npm run build
cd ..

uvicorn api.main:app --reload --port 8001    # http://127.0.0.1:8001, API docs at /docs
```

Retrain after changing training or preprocessing: an older `rent_model.pkl` will not match.

For frontend development, keep uvicorn running and use `npm run dev` in `frontend`
(http://localhost:5173, API calls are proxied).

## Tests and EDA

```powershell
python -m pytest
python -m ml.eda                 # charts in reports/eda
```

## API

- `GET /api/health`
- `GET /api/options` - cities, furnishing, property types, localities per city
- `GET /api/model-info` - metrics and model comparison
- `POST /api/predict`

```json
{"locality": "Andheri West", "city": "Mumbai", "area": 800, "beds": 2, "bathrooms": 2, "balconies": 1, "furnishing": "Semi-Furnished", "property_type": "Flat"}
```

`balconies` (0) and `property_type` ("Flat") are optional. Returns the rent, its likely range
(calibrated to cover about 80% of listings), rent per sq ft, and locality and city medians.
Unknown city, locality, furnishing or property type returns 422, as does area outside 100-10000 sq ft.

Predictions are estimates only, not real market quotes.
