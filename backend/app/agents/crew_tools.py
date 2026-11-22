"""Wraps our plain Python tools so CrewAI agents can call them.
Each tool returns a JSON string (LLMs read text)."""
import json
from crewai.tools import tool

from app.tools.search import web_search
from app.tools.wikivoyage import get_destination_info
from app.tools.weather import get_weather
from app.tools.currency import convert_currency
from app.tools.geocoding import geocode
from app.tools.distance import distance_km


def _j(data) -> str:
    return json.dumps(data, ensure_ascii=False)


@tool("search_web")
def search_web_tool(query: str) -> str:
    """Search the web for travel information. Input: a search query string.
    Returns result titles, URLs and snippets."""
    return _j(web_search(query, max_results=5))


@tool("get_destination_guide")
def destination_guide_tool(place: str) -> str:
    """Get a travel guide for a destination from Wikivoyage (attractions,
    climate, safety, getting around). Input: a city or country name."""
    return _j(get_destination_info(place, max_chars=9000))


@tool("get_weather_forecast")
def weather_tool(place: str) -> str:
    """Get the 7-day weather forecast for a place. Input: a city name."""
    return _j(get_weather(place, days=7))


@tool("convert_currency")
def currency_tool(amount: float, from_currency: str, to_currency: str) -> str:
    """Convert money between currencies using current exchange rates.
    Inputs: amount, from_currency code (e.g. USD), to_currency code (e.g. INR)."""
    return _j(convert_currency(amount, from_currency, to_currency))


@tool("distance_between_places")
def distance_tool(place_a: str, place_b: str) -> str:
    """Straight-line distance in km between two places (city names)."""
    a, b = geocode(place_a), geocode(place_b)
    if "error" in a:
        return _j(a)
    if "error" in b:
        return _j(b)
    km = distance_km(a["latitude"], a["longitude"], b["latitude"], b["longitude"])
    return _j({"from": place_a, "to": place_b, "distance_km": km,
               "note": "straight-line distance, not road distance"})


def make_search_tool(sink: list):
    """A search tool that also records every result it returns into `sink`,
    so code can later check what the agent really saw."""

    @tool("search_web")
    def recording_search_tool(query: str) -> str:
        """Search the web for travel information. Input: a search query string.
        Returns result titles, URLs and snippets."""
        res = web_search(query, max_results=5)
        if isinstance(res, dict) and "results" in res:
            sink.extend(res["results"])
        return _j(res)

    return recording_search_tool
