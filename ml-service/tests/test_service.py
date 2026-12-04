import secrets
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.schemas import FEATURES
from app.predictor import label
from training.generate_synthetic_data import generate


def test_thresholds():
    assert [label(x) for x in (49.99, 50, 74.99, 75)] == ["needs_training", "near_ready", "near_ready", "ready"]


def test_model(monkeypatch):
    key = secrets.token_hex(24)
    monkeypatch.setenv("ML_INTERNAL_KEY", key)
    with TestClient(app) as client:
        headers = {"X-Internal-Key": key}
        for path in ["/health", "/model/info"]:
            assert client.get(path).status_code == 401
            assert client.get(path, headers=headers).status_code == 200
        assert client.get("/model/info",headers=headers).json()["features"] == list(FEATURES)
        x, _ = generate(10)
        row = {k: float(v) if not v.is_integer() else int(v) for k, v in zip(FEATURES, x[0])}
        assert client.post("/predict", json=row).status_code == 401
        result = client.post("/predict", json=row, headers=headers)
        assert result.status_code == 200
        assert result.json() == client.post("/predict", json=dict(reversed(row.items())), headers=headers).json()
        for direction, factors in result.json()["factors"].items():
            assert len(factors) == 3
            assert all((f["impact"] > 0) == (direction == "positive") for f in factors)
        assert client.post("/predict", json={**row, "extra": 0},headers=headers).status_code == 422
