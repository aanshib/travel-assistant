from app.tools.geocoding import geocode
from app.tools.weather import get_weather


def test_geocode_found():
    r = geocode("Paris")
    assert "error" not in r
    assert abs(r["latitude"] - 48.85) < 1


def test_geocode_not_found():
    assert "error" in geocode("asdfghjklqwerty123")


def test_weather():
    r = get_weather("Tokyo", days=3)
    assert "error" not in r
    assert len(r["forecast"]) == 3


from app.tools.currency import convert_currency
from app.tools.wikivoyage import get_destination_info
from app.tools.search import web_search
from app.tools.distance import distance_km


def test_currency():
    r = convert_currency(100, "USD", "INR")
    assert "error" not in r
    assert r["converted"] > 100


def test_wikivoyage():
    r = get_destination_info("Paris")
    assert "error" not in r
    assert len(r["text"]) > 200


def test_search():
    r = web_search("best time to visit Japan")
    assert "error" not in r
    assert len(r["results"]) > 0


def test_distance():
    # Delhi to Mumbai is roughly 1150 km in a straight line
    d = distance_km(28.61, 77.21, 19.07, 72.88)
    assert 1100 < d < 1200
