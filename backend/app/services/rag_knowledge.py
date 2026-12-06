import json
import os
from typing import Dict, Any

GUIDELINES_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "data", "guidelines.json")

try:
    with open(GUIDELINES_PATH, "r", encoding="utf-8") as f:
        KNOWLEDGE_BASE: Dict[str, Any] = json.load(f)
except Exception:
    KNOWLEDGE_BASE = {}


def retrieve_guideline(crop: str, disease: str) -> Dict[str, Any]:
    """
    Lightweight RAG retriever that matches the predicted disease against
    verified agricultural guidelines to prevent LLM hallucinations.
    """
    disease_lower = disease.lower()
    for key, entry in KNOWLEDGE_BASE.items():
        if key != "default" and key in disease_lower:
            return entry
    return KNOWLEDGE_BASE.get("default", {
        "source": "General IPM Guidelines",
        "pathogen": "Unknown",
        "organic_steps": [
            "Remove affected leaves and dispose of them safely.",
            "Improve spacing and avoid wet foliage overnight.",
            "Apply neem oil (3 ml/L) during dry weather."
        ],
        "weather_note": "Avoid spraying right before rain."
    })
