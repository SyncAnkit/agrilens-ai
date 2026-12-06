import asyncio
from typing import AsyncGenerator, Dict, Any

from app.core.config import settings
from app.models.schemas import WeatherContext


async def generate_action_plan_stream(
    crop: str,
    disease: str,
    farm_size: float,
    weather: WeatherContext,
    guideline: Dict[str, Any],
    language: str = "en",
) -> AsyncGenerator[str, None]:
    """
    Streams a weather-aware, RAG-grounded organic treatment plan.
    Uses Gemini API when GEMINI_API_KEY is configured, or falls back to
    the verified RAG guideline offline.
    """
    rag_steps = guideline.get("organic_steps", [])
    rag_note = guideline.get("weather_note", "")
    rag_source = guideline.get("source", "ICAR IPM")

    if not settings.GEMINI_API_KEY:
        is_healthy = "healthy" in disease.lower()
        if language == "hi":
            if is_healthy:
                yield "यदि फसल की नियमित देखभाल जारी रखी जाए तो उपज हानि का कोई खतरा नहीं है (0% नुकसान)।\n\n"
            else:
                yield "यदि समय पर उपचार न किया जाए तो 15–30% तक उपज का नुकसान हो सकता है।\n\n"
            await asyncio.sleep(0.15)
            yield "1. संक्रमित या धब्बेदार पत्तियों को तुरंत हटाकर खेत से दूर नष्ट कर दें।\n"
            await asyncio.sleep(0.15)
            yield "2. सुबह के समय केवल जड़ों में सिंचाई करें ताकि पत्तियां सूखी रहें और हवा का संचार बना रहे।\n"
            await asyncio.sleep(0.15)
            if weather.rain_expected:
                yield "3. अगले 48 घंटों में बारिश की संभावना है — बारिश रुकने के बाद नीम का तेल (3 मिली/लीटर) छिड़कें।\n"
            else:
                yield "3. मौसम सूखा है — सुबह के समय नीम का तेल (3 मिली/लीटर) या जैविक फफूंदनाशी का छिड़काव करें।\n"
            return

        if is_healthy:
            yield "No immediate yield loss expected (0%) — your crop appears healthy.\n\n"
        else:
            yield f"Estimated 15-30% potential yield loss on your {farm_size}-acre {crop} crop if left untreated.\n\n"

        for idx, step in enumerate(rag_steps[:3], start=1):
            await asyncio.sleep(0.15)
            yield f"{idx}. {step}\n"

        if rag_note:
            await asyncio.sleep(0.1)
            yield f"\nWeather Advisory ({weather.fungal_risk} fungal risk): {rag_note} [Source: {rag_source}]"
        return

    prompt = f"""
You are AgriLens AI, an agricultural advisor helping a farmer with a {farm_size}-acre {crop} farm.
Detected condition: {crop} — {disease}.
Local 48-hour weather: {weather.summary} (Fungal outbreak risk: {weather.fungal_risk}).

Verified Agricultural Reference ({rag_source}):
- Pathogen: {guideline.get('pathogen', 'Unknown')}
- Verified Steps: {' | '.join(rag_steps)}
- Weather Guidance: {rag_note}

Instructions:
1. First line: Write one clear sentence estimating potential yield loss percentage if untreated (or 0% if healthy).
2. Next: Provide a numbered 3-step organic treatment plan grounded strictly in the verified reference above and tailored to the 48-hour weather forecast.
3. Keep language simple, practical, and easy to follow. Do not use JSON or markdown bold asterisks.
"""
    if language == "hi":
        prompt += "\nRespond completely in simple, natural Hindi (Devanagari script)."

    try:
        from google import genai
        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content_stream(
            model="gemini-2.5-flash",
            contents=prompt,
        )
        for chunk in response:
            if chunk.text:
                yield chunk.text
                await asyncio.sleep(0)
    except Exception:
        yield "Estimated 15-30% potential yield loss if untreated.\n\n"
        for idx, step in enumerate(rag_steps[:3], start=1):
            yield f"{idx}. {step}\n"
        yield f"\nWeather Note: {rag_note}"
