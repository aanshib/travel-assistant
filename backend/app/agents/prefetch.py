"""Speed-up: do the independent web lookups at the same time (threads), then hand the
results to the agents. The agents still reason, and can still search for more.
Any failure here is harmless: the agents fall back to doing the lookups themselves."""
import json
from concurrent.futures import Future, ThreadPoolExecutor
from typing import List, Optional

from app import config
from app.tools.search import web_search
from app.tools.weather import get_weather
from app.tools.wikivoyage import get_destination_info

_pool = ThreadPoolExecutor(max_workers=4, thread_name_prefix="prefetch")
SNIPPET_CHARS = 300


def _trim(res):
    """Keep search results short enough to put in a prompt."""
    if isinstance(res, dict) and isinstance(res.get("results"), list):
        return {"query": res.get("query"), "results": [
            {"title": r.get("title"), "url": r.get("url"),
             "snippet": (r.get("snippet") or "")[:SNIPPET_CHARS]} for r in res["results"]]}
    return res


def _run_parallel(jobs: dict) -> dict:
    """jobs = {name: callable}. Runs them together, returns {name: result or {'error':...}}."""
    with ThreadPoolExecutor(max_workers=max(1, len(jobs))) as ex:
        futs = {k: ex.submit(fn) for k, fn in jobs.items()}
        out = {}
        for k, f in futs.items():
            try:
                out[k] = f.result()
            except Exception as e:                      # a lookup failing must not stop the plan
                out[k] = {"error": f"{k} lookup failed: {e}"}
        return out


# ---------- price searches for the budget agent ----------
def price_queries(destination: str) -> List[str]:
    return [f"average hotel price per night {destination}",
            f"cost of meals per day {destination}",
            f"{destination} public transport day ticket price"]


def _fetch_prices(destination: str) -> List[dict]:
    qs = price_queries(destination)
    res = _run_parallel({q: (lambda q=q: web_search(q, max_results=5)) for q in qs})
    return [res[q] for q in qs]


def start_price_prefetch(destination: str) -> Optional[Future]:
    """Start the price searches in the background; call .result() when the budget needs them."""
    if not config.PREFETCH:
        return None
    return _pool.submit(_fetch_prices, destination)


def get_prices(future: Optional[Future], timeout: float = 45) -> Optional[List[dict]]:
    """The finished price searches, or None (then the budget agent searches by itself)."""
    if future is None:
        return None
    try:
        return future.result(timeout=timeout)
    except Exception:
        return None


def prices_for_prompt(prices: List[dict]) -> str:
    return json.dumps([_trim(p) for p in prices], ensure_ascii=False)


def prices_to_sink(prices: List[dict], sink: list):
    """Record these results as 'seen', so the source checker accepts citations of them."""
    for p in prices or []:
        if isinstance(p, dict) and isinstance(p.get("results"), list):
            sink.extend(p["results"])


# ---------- guide + weather + safety search for the research agent ----------
def fetch_research_context(req) -> Optional[dict]:
    """Travel guide, weather and a safety search, all fetched together."""
    if not config.PREFETCH:
        return None
    try:
        d = req.destination
        return _run_parallel({
            "guide": lambda: get_destination_info(d, max_chars=9000),
            "weather": lambda: get_weather(d, days=7),
            "safety_and_season": lambda: web_search(f"best time to visit and safety tips {d}", max_results=5),
        })
    except Exception:
        return None


def context_for_prompt(ctx: dict) -> str:
    return json.dumps({k: _trim(v) for k, v in ctx.items()}, ensure_ascii=False)
