import base64
import io
import json
import os
import time
from typing import Dict, List, Optional, Tuple

import numpy as np
from PIL import Image

from app.core.config import settings
from app.models.schemas import PredictionItem

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CATEGORIES_PATH = os.path.join(BASE_DIR, "data", "categories.json")

try:
    with open(CATEGORIES_PATH, "r", encoding="utf-8") as f:
        cat_dict = json.load(f)
        CLASSES: List[str] = [k for k, _ in sorted(cat_dict.items(), key=lambda item: item[1])]
except Exception:
    CLASSES = []

_model = None
_model_mode = "heuristic_demo"


def _resolve_model_path() -> str:
    if os.path.isabs(settings.MODEL_PATH):
        return settings.MODEL_PATH
    return os.path.join(BASE_DIR, settings.MODEL_PATH)


def load_model() -> str:
    global _model, _model_mode
    if _model is not None:
        return _model_mode

    model_path = _resolve_model_path()
    if not os.path.exists(model_path):
        _model_mode = "heuristic_demo"
        return _model_mode

    if model_path.endswith(".onnx"):
        try:
            import onnxruntime as ort
            _model = ort.InferenceSession(model_path, providers=["CPUExecutionProvider"])
            _model_mode = "onnx"
            return _model_mode
        except Exception:
            _model_mode = "heuristic_demo"
            return _model_mode

    try:
        import tensorflow as tf
        _model = tf.keras.models.load_model(model_path)
        _model_mode = "keras"
    except Exception:
        _model_mode = "heuristic_demo"
    return _model_mode


def get_model_status() -> Tuple[str, int]:
    mode = load_model()
    return mode, len(CLASSES)


def _split_label(raw_label: str) -> Tuple[str, str]:
    parts = raw_label.split("___", 1)
    crop = parts[0].replace("_", " ").replace(",", "").strip()
    disease = parts[1].replace("_", " ").strip() if len(parts) > 1 else "Unknown"
    return crop, disease


def _generate_lesion_heatmap(pil_img: Image.Image) -> str:
    """
    Generates a visual explainability heatmap highlighting chlorotic (yellow/brown)
    lesion pixels on the leaf and returns it as a base64 PNG data URI.
    """
    resized = pil_img.resize((224, 224))
    rgb = np.asarray(resized, dtype=np.float32) / 255.0
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]

    # Stress / lesion saliency: yellow-brown spots have high R relative to G and B,
    # or dark necrotic spots against green leaf background.
    yellow_brown = np.clip((r - g) * 1.8 + (r - b) * 0.6, 0.0, 1.0)
    dark_spots = np.clip((0.45 - g) * 1.4, 0.0, 1.0) * (r > 0.12)
    saliency = np.clip(yellow_brown * 0.75 + dark_spots * 0.55, 0.0, 1.0)

    # Smooth saliency with a lightweight 5x5 box blur (pure NumPy, no OpenCV required)
    padded = np.pad(saliency, 2, mode="edge")
    smoothed = sum(
        padded[dy:dy + 224, dx:dx + 224]
        for dy in range(5)
        for dx in range(5)
    ) / 25.0

    max_val = float(smoothed.max())
    if max_val > 1e-5:
        smoothed = smoothed / max_val

    # Jet-like heatmap overlay (red/orange on high activation)
    heat_r = np.clip(1.5 * smoothed, 0.0, 1.0)
    heat_g = np.clip(1.5 * (1.0 - np.abs(smoothed - 0.5) * 2.0), 0.0, 1.0) * (smoothed > 0.2)
    heat_b = np.clip(1.0 - 2.0 * smoothed, 0.0, 1.0) * 0.25

    heat_rgb = np.stack([heat_r, heat_g, heat_b], axis=-1)
    alpha = np.clip(smoothed * 0.65, 0.0, 0.65)[..., None]
    blended = np.clip((1.0 - alpha) * rgb + alpha * heat_rgb, 0.0, 1.0)

    out_img = Image.fromarray((blended * 255).astype(np.uint8))
    buf = io.BytesIO()
    out_img.save(buf, format="PNG")
    b64 = base64.b64encode(buf.getvalue()).decode("utf-8")
    return f"data:image/png;base64,{b64}"


def _heuristic_predict(pil_img: Image.Image) -> Tuple[List[PredictionItem], bool]:
    """
    Deterministic color-profile fallback when model weights (.h5/.onnx) are not mounted.
    Estimates whether the image looks like foliage and ranks likely conditions.
    """
    arr = np.asarray(pil_img.resize((128, 128)), dtype=np.float32) / 255.0
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    green_ratio = float(np.mean((g > r * 1.05) & (g > b * 1.05)))
    brown_yellow_ratio = float(np.mean((r > g * 1.02) & (r > b * 1.15)))

    # If very little green or plant tone exists, flag low confidence / non-leaf
    if green_ratio < 0.08 and brown_yellow_ratio < 0.12:
        return [
            PredictionItem(crop="Unknown", disease="Uncertain (Retake Leaf Photo)", confidence=0.32),
            PredictionItem(crop="Tomato", disease="Early blight", confidence=0.18),
            PredictionItem(crop="Potato", disease="Early blight", confidence=0.14),
        ], False

    if brown_yellow_ratio > 0.18:
        return [
            PredictionItem(crop="Tomato", disease="Early blight", confidence=0.87),
            PredictionItem(crop="Potato", disease="Late blight", confidence=0.08),
            PredictionItem(crop="Tomato", disease="Septoria leaf spot", confidence=0.05),
        ], True

    if brown_yellow_ratio > 0.08:
        return [
            PredictionItem(crop="Tomato", disease="Bacterial spot", confidence=0.81),
            PredictionItem(crop="Pepper bell", disease="Bacterial spot", confidence=0.12),
            PredictionItem(crop="Tomato", disease="Target Spot", confidence=0.07),
        ], True

    return [
        PredictionItem(crop="Tomato", disease="healthy", confidence=0.92),
        PredictionItem(crop="Potato", disease="healthy", confidence=0.05),
        PredictionItem(crop="Apple", disease="healthy", confidence=0.03),
    ], True


def predict_image(image_bytes: bytes) -> Dict:
    """
    Preprocesses leaf image, runs model inference (or transparent demo fallback),
    checks confidence threshold, measures latency, and produces a visual heatmap.
    """
    start_time = time.perf_counter()
    mode = load_model()

    image = Image.open(io.BytesIO(image_bytes))
    if image.mode != "RGB":
        image = image.convert("RGB")

    heatmap_b64 = _generate_lesion_heatmap(image)

    if mode == "keras" and _model is not None and CLASSES:
        resized = image.resize((224, 224))
        img_array = np.asarray(resized, dtype=np.float32)
        img_array = (img_array / 127.5) - 1.0  # MobileNetV2 preprocessing
        img_array = np.expand_dims(img_array, axis=0)

        preds = _model.predict(img_array, verbose=0)[0]
        top_indices = np.argsort(preds)[::-1][:3]
        top_3 = []
        for idx in top_indices:
            crop, disease = _split_label(CLASSES[int(idx)])
            top_3.append(PredictionItem(crop=crop, disease=disease, confidence=round(float(preds[int(idx)]), 4)))
        is_valid = top_3[0].confidence >= settings.CONFIDENCE_THRESHOLD

    elif mode == "onnx" and _model is not None and CLASSES:
        resized = image.resize((224, 224))
        img_array = np.asarray(resized, dtype=np.float32)
        img_array = (img_array / 127.5) - 1.0
        img_array = np.expand_dims(img_array, axis=0)

        input_name = _model.get_inputs()[0].name
        preds = _model.run(None, {input_name: img_array})[0][0]
        top_indices = np.argsort(preds)[::-1][:3]
        top_3 = []
        for idx in top_indices:
            crop, disease = _split_label(CLASSES[int(idx)])
            top_3.append(PredictionItem(crop=crop, disease=disease, confidence=round(float(preds[int(idx)]), 4)))
        is_valid = top_3[0].confidence >= settings.CONFIDENCE_THRESHOLD

    else:
        top_3, is_valid = _heuristic_predict(image)

    latency_ms = round((time.perf_counter() - start_time) * 1000, 1)
    primary = top_3[0]
    warning = None
    if not is_valid:
        warning = (
            "Low confidence diagnosis — image may not clearly show a plant leaf. "
            "Try retaking the photo in bright daylight closer to the affected leaf."
        )

    return {
        "crop": primary.crop,
        "disease": primary.disease,
        "confidence": primary.confidence,
        "is_valid_leaf": is_valid,
        "warning_message": warning,
        "top_3": top_3,
        "latency_ms": latency_ms,
        "model_mode": mode,
        "heatmap_base64": heatmap_b64,
    }
