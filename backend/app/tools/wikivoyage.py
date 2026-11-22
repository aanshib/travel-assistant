import httpx
from app.config import REQUEST_TIMEOUT_SECONDS

API = "https://en.wikivoyage.org/w/api.php"
HEADERS = {"User-Agent": "TravelAssistantStudentProject/1.0 (college project)"}


def get_destination_info(place: str, max_chars: int = 3000) -> dict:
    """Get a travel guide text for a destination from Wikivoyage."""
    try:
        r = httpx.get(
            API,
            params={
                "action": "query",
                "format": "json",
                "prop": "extracts",
                "explaintext": 1,
                "exchars": max_chars,
                "redirects": 1,
                "titles": place,
            },
            headers=HEADERS,
            timeout=REQUEST_TIMEOUT_SECONDS,
        )
        r.raise_for_status()
        pages = r.json()["query"]["pages"]
        page = next(iter(pages.values()))
        if "missing" in page or not page.get("extract"):
            return {"error": f"No Wikivoyage page for: {place}"}
        title = page["title"]
        return {
            "title": title,
            "text": page["extract"],
            "source": "Wikivoyage",
            "url": "https://en.wikivoyage.org/wiki/" + title.replace(" ", "_"),
        }
    except Exception as e:
        return {"error": f"Wikivoyage failed: {e}"}
