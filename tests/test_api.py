import pytest

from api.repositories.model_repository import META_PATH, MODEL_PATH

if not (MODEL_PATH.exists() and META_PATH.exists()):
    pytest.skip("train the model first", allow_module_level=True)

from fastapi.testclient import TestClient

from api.main import app

client = TestClient(app)
VALID = {
    "locality": "Mundhwa", "city": "Pune", "area": 550, "beds": 1,
    "bathrooms": 1, "furnishing": "Unfurnished",
}


def test_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}
    assert "X-Request-ID" in res.headers
    assert "X-Process-Time-Ms" in res.headers


def test_ready():
    res = client.get("/api/ready")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ready"
    assert body["model_loaded"] is True
    assert body["cities_count"] == 9
    assert body["total_localities"] > 5000


def test_options():
    body = client.get("/api/options").json()
    assert "Pune" in body["cities"]
    assert "Mundhwa" in body["localities"]["Pune"]
    assert "Flat" in body["property_types"]


def test_model_info_beats_baseline():
    body = client.get("/api/model-info").json()
    assert body["mae"] < body["comparison"]["median_baseline"]["mae"]


def test_predict_range_is_sensible():
    res = client.post("/api/predict", json=VALID)
    assert res.status_code == 200
    body = res.json()
    assert 0 < body["low"] <= body["rent"] <= body["high"]
    assert body["locality_listings"] > 0


def test_predict_normalizes_whitespace_and_casing():
    res = client.post(
        "/api/predict",
        json={
            **VALID,
            "city": "  pune ",
            "locality": " mundhwa ",
            "furnishing": "unfurnished",
            "property_type": "flat",
        },
    )
    assert res.status_code == 200
    assert res.json() == client.post("/api/predict", json=VALID).json()


@pytest.mark.parametrize("change", [
    {"city": "Atlantis"},
    {"locality": "Andheri West"},  # exists, but in Mumbai
    {"locality": "   "},
    {"furnishing": "Half"},
    {"property_type": "Castle"},
    {"area": 5},
    {"beds": 0},
    {"balconies": -1},
])
def test_invalid_input_returns_422(change):
    assert client.post("/api/predict", json={**VALID, **change}).status_code == 422


def test_predict_batch():
    payload = {
        "items": [
            VALID,
            {
                "locality": "Andheri West",
                "city": "Mumbai",
                "area": 950,
                "beds": 2,
                "bathrooms": 2,
                "balconies": 1,
                "furnishing": "Semi-Furnished",
                "property_type": "Flat",
            },
        ]
    }
    res = client.post("/api/predict/batch", json=payload)
    assert res.status_code == 200
    body = res.json()
    assert body["count"] == 2
    assert len(body["predictions"]) == 2
    assert body["predictions"][1]["rent"] > body["predictions"][0]["rent"]


def test_compare_properties():
    res = client.post(
        "/api/compare",
        json={
            "items": [
                VALID,
                {**VALID, "furnishing": "Furnished", "area": 1100, "beds": 2},
            ]
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["count"] == 2
    assert body["cheapest_index"] in (0, 1)
    assert body["best_value_sqft_index"] in (0, 1)
    assert len(body["items"]) == 2


def test_what_if_scenarios():
    res = client.post("/api/what-if", json=VALID)
    assert res.status_code == 200
    body = res.json()
    assert body["base"]["rent"] > 0
    assert len(body["by_furnishing"]) == 3
    assert any(s["is_current"] and s["delta_rent"] == 0 for s in body["by_furnishing"])
    assert len(body["by_area"]) >= 2
    assert len(body["by_beds"]) >= 2


def test_search_localities():
    res = client.get("/api/localities", params={"city": "Mumbai", "q": "andheri", "limit": 10})
    assert res.status_code == 200
    body = res.json()
    assert body["total_matches"] >= 2
    assert body["returned"] <= 10
    assert all(item["city"] == "Mumbai" for item in body["items"])
    assert any("Andheri" in item["locality"] for item in body["items"])


def test_search_localities_unknown_city_returns_422():
    assert client.get("/api/localities", params={"city": "Atlantis"}).status_code == 422


def test_cities_summary():
    res = client.get("/api/cities/summary")
    assert res.status_code == 200
    body = res.json()
    assert len(body["cities"]) == 9
    pune = next(c for c in body["cities"] if c["city"] == "Pune")
    assert pune["median_rent"] > 0
    assert pune["locality_count"] > 100
    assert len(pune["top_localities"]) == 5


@pytest.mark.parametrize("city,locality", [
    ("Ahmedabad", "Bopal"),
    ("Chennai", "Velachery"),
    ("Hyderabad", "Kondapur"),
    ("Kolkata", "New Town"),
])
def test_predict_newly_added_cities(city, locality):
    res = client.post(
        "/api/predict",
        json={
            "city": city,
            "locality": locality,
            "area": 1000,
            "beds": 2,
            "bathrooms": 2,
            "balconies": 1,
            "furnishing": "Semi-Furnished",
            "property_type": "Flat",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert 0 < body["low"] <= body["rent"] <= body["high"]
    assert body["locality_listings"] > 10


def test_vercel_cors_origin_allowed():
    res = client.get("/api/health", headers={"Origin": "https://smartrent-ui.vercel.app"})
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "https://smartrent-ui.vercel.app"


def test_source_files_are_not_served():
    for path in ("/static/package.json", "/package.json", "/node_modules/vite/package.json"):
        assert client.get(path).status_code == 404
