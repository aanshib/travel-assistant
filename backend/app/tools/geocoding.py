import httpx
from app.config import REQUEST_TIMEOUT_SECONDS

GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"


def geocode(place: str) -> dict:
    """Find latitude/longitude of a place. Returns a dict, or {'error': ...}."""
    try:
        r = httpx.get(
            GEOCODE_URL,
            params={"name": place, "count": 1},
            timeout=REQUEST_TIMEOUT_SECONDS,
        )
        r.raise_for_status()
        results = r.json().get("results")
        if not results:
            return {"error": f"Place not found: {place}"}
        p = results[0]
        return {
            "name": p["name"],
            "country": p.get("country", ""),
            "latitude": p["latitude"],
            "longitude": p["longitude"],
            "source": "Open-Meteo Geocoding API",
        }
    except Exception as e:
        return {"error": f"Geocoding failed: {e}"}
