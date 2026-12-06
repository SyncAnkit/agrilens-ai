from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class PredictionItem(BaseModel):
    crop: str
    disease: str
    confidence: float = Field(..., ge=0.0, le=1.0)


class WeatherContext(BaseModel):
    temp_min_c: Optional[float] = None
    temp_max_c: Optional[float] = None
    avg_humidity_pct: Optional[int] = None
    total_precip_mm: float = 0.0
    rain_expected: bool = False
    fungal_risk: str = "Moderate"
    summary: str


class DiagnosisInitData(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    crop: str
    disease: str
    confidence_score: float
    is_valid_leaf: bool
    warning_message: Optional[str] = None
    top_3: List[PredictionItem]
    latency_ms: float
    model_mode: str
    heatmap_base64: Optional[str] = None
    weather_context: str
    weather_details: WeatherContext
    rag_sources: List[str] = []


class HealthResponse(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    status: str
    app: str
    version: str
    model_mode: str
    classes_loaded: int
    