import httpx
from app.config import REQUEST_TIMEOUT_SECONDS

URL = "https://api.frankfurter.dev/v1/latest"


def convert_currency(amount: float, from_cur: str, to_cur: str) -> dict:
    """Convert an amount between currencies (ECB rates via Frankfurter)."""
    from_cur, to_cur = from_cur.upper(), to_cur.upper()
    if from_cur == to_cur:
        return {"amount": amount, "converted": amount, "rate": 1.0,
                "from": from_cur, "to": to_cur, "source": "same currency"}
    try:
        r = httpx.get(
            URL,
            params={"base": from_cur, "symbols": to_cur},
            timeout=REQUEST_TIMEOUT_SECONDS,
        )
        r.raise_for_status()
        data = r.json()
        rate = data["rates"][to_cur]
        return {
            "amount": amount,
            "converted": round(amount * rate, 2),
            "rate": rate,
            "from": from_cur,
            "to": to_cur,
            "date": data.get("date"),
            "source": "Frankfurter (ECB rates)",
        }
    except Exception as e:
        return {"error": f"Currency conversion failed: {e}"}
