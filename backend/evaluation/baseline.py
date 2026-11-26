"""Baseline configuration: ONE LLM call, no tools, no agents, no checks.
Same output format and same final maths as the agent system, so the comparison is fair."""
import json
import math
import re

from pydantic import BaseModel

from app.agents.budget import finalize_budget
from app.agents.itinerary import ACTIVITIES_PER_DAY
from app.llm import get_llm
from app.schemas.draft import DraftBudget
from app.schemas.trip import Itinerary, CostKind

EXAMPLE = (
    '{"itinerary": {"days": [{"day": 1, "title": "...", "activities": [{"time": "Morning", '
    '"name": "...", "description": "...", "estimated_cost": 0}]}]}, '
    '"budget": {"lines": [{"category": "accommodation", "description": "...", "unit_cost": 100, '
    '"quantity": 2, "currency": "EUR", "kind": "estimate", "source": null}]}}'
)


class BaselineOutput(BaseModel):
    itinerary: Itinerary
    budget: DraftBudget


def build_prompt(req, error: str = "") -> str:
    nights = max(0, req.num_days - 1)
    rooms = math.ceil(req.travelers / 2)
    person_days = req.travelers * req.num_days
    prompt = (
        f"Plan a trip to {req.destination}: {req.num_days} days, {req.travelers} traveler(s), "
        f"total budget {req.budget:g} {req.currency} "
        f"(about {req.budget / person_days:.0f} per person per day), pace {req.pace.value}, "
        f"interests: {', '.join(req.interests) or 'general'}.\n\n"
        f"Itinerary rules: exactly {req.num_days} days numbered 1..{req.num_days}; "
        f"{ACTIVITIES_PER_DAY[req.pace.value]} activities per day; do not repeat places; "
        "group nearby places on the same day; set estimated_cost to 0.\n"
        "Budget rules: give UNIT prices only (do not multiply). Lines: "
        + (f"accommodation (price per room per night, quantity {nights * rooms}), " if nights > 0
           else "NO accommodation line (day trip, no overnight stay), ") +
        f"food (per person per day, quantity {person_days}), "
        f"transport (per person per day, quantity {person_days}), "
        f"and one 'activities' line per paid attraction (quantity {req.travelers}). "
        "'currency' is the currency of unit_cost. kind must be 'estimate' and source null. "
        "No buffer line.\n\n"
        f"Return ONLY a JSON object with exactly this shape:\n{EXAMPLE}"
    )
    if error:
        prompt += f"\n\nYour previous answer was invalid ({error}). Return only valid JSON."
    return prompt


def extract_json(text: str) -> dict:
    t = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip())
    i, j = t.find("{"), t.rfind("}")
    if i < 0 or j <= i:
        raise ValueError("no JSON object found")
    return json.loads(t[i:j + 1])


def parse_baseline(text: str) -> BaselineOutput:
    data = extract_json(text)
    # The baseline has no tools, so it cannot have sources: force every line to
    # 'estimate' BEFORE validation (otherwise a 'sourced' label without a source
    # would reject the whole answer and unfairly count as a failure).
    for line in (data.get("budget") or {}).get("lines", []):
        if isinstance(line, dict):
            line["kind"] = "estimate"
            line["source"] = None
    return BaselineOutput.model_validate(data)


def run_baseline(req):
    """Returns (itinerary, budget, notes). Up to 2 attempts to get valid JSON."""
    llm = get_llm()
    error = ""
    out = None
    for _ in range(2):
        raw = llm.call(build_prompt(req, error))
        try:
            out = parse_baseline(str(raw))
            break
        except Exception as e:
            error = str(e)[:300]
    if out is None:
        raise RuntimeError(f"Baseline output was not valid after 2 attempts: {error}")
    lines = [l.model_copy(update={"kind": CostKind.estimate, "source": None})
             for l in out.budget.lines]
    return out.itinerary, finalize_budget(DraftBudget(lines=lines), req), []
