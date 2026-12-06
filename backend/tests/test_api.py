import io
import json
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient
from PIL import Image

from app.main import app
from app.models.schemas import WeatherContext

client = TestClient(app)


def _make_leaf_image_bytes() -> bytes:
    img = Image.new("RGB", (224, 224), color=(50, 140, 60))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["app"] == "AgriLens AI"
    assert body["classes_loaded"] == 38


def test_categories_endpoint():
    res = client.get("/api/v1/categories")
    assert res.status_code == 200
    body = res.json()
    assert body["count"] == 38
    assert "Tomato___Early_blight" in body["categories"]


def test_reject_invalid_mime_type():
    res = client.post(
        "/api/v1/predict",
        files={"file": ("malware.txt", b"not an image", "text/plain")},
        data={"latitude": "28.6", "longitude": "77.2", "farm_size": "2.0", "language": "en"},
    )
    assert res.status_code == 415


@patch("app.api.routes.get_weather_forecast", new_callable=AsyncMock)
def test_predict_streaming_success(mock_weather):
    mock_weather.return_value = WeatherContext(
        temp_min_c=20.0,
        temp_max_c=31.0,
        avg_humidity_pct=65,
        total_precip_mm=0.0,
        rain_expected=False,
        fungal_risk="Moderate",
        summary="Temp: 20.0°C to 31.0°C. Dry spray window available.",
    )

    res = client.post(
        "/api/v1/predict",
        files={"file": ("leaf.jpg", _make_leaf_image_bytes(), "image/jpeg")},
        data={"latitude": "28.6139", "longitude": "77.2090", "farm_size": "2.5", "language": "en"},
    )
    assert res.status_code == 200

    lines = [json.loads(line) for line in res.text.strip().splitlines() if line.strip()]
    assert lines[0]["type"] == "init"
    init_data = lines[0]["data"]
    assert "crop" in init_data
    assert "top_3" in init_data and len(init_data["top_3"]) == 3
    assert init_data["heatmap_base64"].startswith("data:image/png;base64,")
    assert init_data["latency_ms"] >= 0
    assert any(item["type"] == "chunk" for item in lines[1:])
