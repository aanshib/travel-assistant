import httpx
from app.config import REQUEST_TIMEOUT_SECONDS
from app.tools.geocoding import geocode

FORECAST_URL = "https://api.open-meteo.com/v1/forecast"


def get_weather(place: str, days: int = 7) -> dict:
    """Daily weather forecast for a place. Returns a dict, or {'error': ...}."""
    loc = geocode(place)
    if "error" in loc:
        return loc
    try:
        r = httpx.get(
            FORECAST_URL,
            params={
                "latitude": loc["latitude"],
                "longitude": loc["longitude"],
                "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum",
                "timezone": "auto",
                "forecast_days": max(1, min(days, 16)),
            },
            timeout=REQUEST_TIMEOUT_SECONDS,
        )
        r.raise_for_status()
        d = r.json()["daily"]
        forecast = [
            {
                "date": d["time"][i],
                "max_c": d["temperature_2m_max"][i],
                "min_c": d["temperature_2m_min"][i],
                "rain_mm": d["precipitation_sum"][i],
            }
            for i in range(len(d["time"]))
        ]
        return {
            "place": f"{loc['name']}, {loc['country']}",
            "forecast": forecast,
            "source": "Open-Meteo Forecast API",
        }
    except Exception as e:
        return {"error": f"Weather failed: {e}"}
