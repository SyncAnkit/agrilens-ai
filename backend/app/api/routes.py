import json
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse

from app.core.config import settings
from app.models.schemas import DiagnosisInitData
from app.services.advisor import generate_action_plan_stream
from app.services.inference import CLASSES, predict_image
from app.services.rag_knowledge import retrieve_guideline
from app.services.weather import get_weather_forecast

router = APIRouter()

ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp", "image/jpg"}


@router.get("/categories")
async def list_categories():
    return {"count": len(CLASSES), "categories": CLASSES}


@router.post("/predict")
async def predict(
    file: UploadFile = File(...),
    latitude: float = Form(28.6139),
    longitude: float = Form(77.2090),
    farm_size: float = Form(2.0),
    language: str = Form("en"),
):
    """
    Validates uploaded leaf image, runs ML inference + explainability heatmap,
    fetches 48-hour weather + RAG guidelines, and streams NDJSON diagnosis + advice.
    """
    if file.content_type and file.content_type.lower() not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=415,
            detail=f"Unsupported file type '{file.content_type}'. Upload a JPEG, PNG, or WEBP image.",
        )

    image_bytes = await file.read()
    max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(image_bytes) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Maximum allowed size is {settings.MAX_FILE_SIZE_MB} MB.",
        )

    try:
        result = predict_image(image_bytes)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid or corrupted image file: {e}")

    weather_details = await get_weather_forecast(latitude, longitude)
    guideline = retrieve_guideline(result["crop"], result["disease"])

    init_data = DiagnosisInitData(
        crop=result["crop"],
        disease=result["disease"],
        confidence_score=result["confidence"],
        is_valid_leaf=result["is_valid_leaf"],
        warning_message=result["warning_message"],
        top_3=result["top_3"],
        latency_ms=result["latency_ms"],
        model_mode=result["model_mode"],
        heatmap_base64=result["heatmap_base64"],
        weather_context=weather_details.summary,
        weather_details=weather_details,
        rag_sources=[guideline.get("source", "ICAR IPM")],
    )

    async def generate_response():
        yield json.dumps({"type": "init", "data": init_data.model_dump()}) + "\n"
        async for chunk in generate_action_plan_stream(
            crop=result["crop"],
            disease=result["disease"],
            farm_size=farm_size,
            weather=weather_details,
            guideline=guideline,
            language=language,
        ):
            yield json.dumps({"type": "chunk", "text": chunk}) + "\n"

    return StreamingResponse(generate_response(), media_type="application/x-ndjson")
