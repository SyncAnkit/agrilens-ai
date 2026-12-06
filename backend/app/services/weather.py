import httpx
from app.models.schemas import WeatherContext


async def get_weather_forecast(latitude: float, longitude: float) -> WeatherContext:
    """
    Fetches 48-hour temperature, precipitation, and relative humidity from Open-Meteo
    and computes a fungal outbreak risk indicator.
    """
    url = (
        "https://api.open-meteo.com/v1/forecast"
        f"?latitude={latitude}&longitude={longitude}"
        "&hourly=temperature_2m,precipitation,relative_humidity_2m&forecast_days=2"
    )

    async with httpx.AsyncClient(timeout=8.0) as client:
        try:
            response = await client.get(url)
            response.raise_for_status()
            data = response.json()

            hourly = data.get("hourly", {})
            temps = hourly.get("temperature_2m", [])
            precip = hourly.get("precipitation", [])
            humidity = hourly.get("relative_humidity_2m", [])

            if not temps:
                return WeatherContext(summary="Weather data unavailable.")

            min_temp = round(min(temps), 1)
            max_temp = round(max(temps), 1)
            total_precip = round(sum(precip), 1)
            avg_humidity = round(sum(humidity) / len(humidity)) if humidity else None
            rain_expected = total_precip > 3.0

            if rain_expected or (avg_humidity is not None and avg_humidity >= 75):
                fungal_risk = "High"
            elif avg_humidity is not None and avg_humidity >= 55:
                fungal_risk = "Moderate"
            else:
                fungal_risk = "Low"

            humidity_str = f" Avg humidity: {avg_humidity}%." if avg_humidity is not None else ""
            rain_str = " Rain expected — delay foliar spraying." if rain_expected else " Dry spray window available."
            summary = (
                f"Temp: {min_temp}°C to {max_temp}°C.{humidity_str} "
                f"48h Rain: {total_precip}mm.{rain_str}"
            )

            return WeatherContext(
                temp_min_c=min_temp,
                temp_max_c=max_temp,
                avg_humidity_pct=avg_humidity,
                total_precip_mm=total_precip,
                rain_expected=rain_expected,
                fungal_risk=fungal_risk,
                summary=summary,
            )

        except Exception as e:
            return WeatherContext(
                summary=f"Live weather unavailable ({type(e).__name__}); verify local rain before spraying."
            )
