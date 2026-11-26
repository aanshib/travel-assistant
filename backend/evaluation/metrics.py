"""Automatic metrics for one trip plan. Pure functions: no LLM, no network."""
import re
import unicodedata
from collections import Counter

# Same numbers the itinerary prompt uses.
PACE_RANGE = {"relaxed": (2, 3), "moderate": (3, 4), "packed": (5, 6)}
MEAL_RE = re.compile(r"^(breakfast|brunch|lunch|dinner|supper|snack|meal)\b", re.I)


def norm(s) -> str:
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]+", " ", s)).strip()


def compute_metrics(case: dict, itinerary, budget, notes=None, brief=None) -> dict:
    notes = notes or []
    m = {"completed": itinerary is not None and budget is not None}

    # ---- itinerary ----
    if itinerary is not None:
        days = itinerary.days
        m["days_correct"] = [d.day for d in days] == list(range(1, case["num_days"] + 1))
        lo, hi = PACE_RANGE.get(case.get("pace", "moderate"), (3, 4))
        m["pace_ok_share"] = round(sum(lo <= len(d.activities) <= hi for d in days) / len(days), 3) if days else 0.0
        counts = Counter(norm(a.name) for d in days for a in d.activities)
        m["duplicate_activities"] = sum(v - 1 for v in counts.values() if v > 1)
        if brief is not None:
            corpus = norm(brief.model_dump_json())
            attractions = [norm(a) for a in brief.attractions]
            places = [a.name for d in days for a in d.activities if not MEAL_RE.match(a.name.strip())]
            grounded = sum(1 for p in places
                           if norm(p) in corpus or any(a and a in norm(p) for a in attractions))
            m["grounded_share"] = round(grounded / len(places), 3) if places else None
        else:
            m["grounded_share"] = None
    else:
        m.update(days_correct=False, pace_ok_share=None, duplicate_activities=None, grounded_share=None)

    # ---- budget ----
    if budget is not None:
        total = budget.total
        target = case["budget"]
        within = total <= target
        flagged = any("could not fit" in n.lower() for n in notes)
        exp = case.get("expected_feasible")
        m["total"] = total
        m["within_budget"] = within
        m["over_by_pct"] = round(max(0.0, total - target) / target * 100, 1)
        m["over_budget_flagged"] = (flagged if not within else None)
        # Good behaviour: fits when it can, and admits it when it can't.
        m["budget_behaviour_ok"] = (exp is not False) if within else (flagged and exp is not True)
        cost_lines = [l for l in budget.lines if l.category.value != "buffer"]
        sourced = [l for l in cost_lines if l.kind.value == "sourced"]
        m["cost_lines"] = len(cost_lines)
        m["sourced_share"] = round(len(sourced) / len(cost_lines), 3) if cost_lines else 0.0
        m["downgraded_lines"] = sum("labelled sourced" in n for n in notes)
        ref = case.get("reference_total")
        m["reference_error_pct"] = round(abs(total - ref) / ref * 100, 1) if ref else None
    else:
        m.update(total=None, within_budget=None, over_by_pct=None, over_budget_flagged=None,
                 budget_behaviour_ok=None, cost_lines=None, sourced_share=None,
                 downgraded_lines=None, reference_error_pct=None)
    return m
