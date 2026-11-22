"""Test the Budget Agent:  python run_budget.py Paris 3 1000
(place, days, total budget). Research + itinerary results are cached in .cache/."""
import sys, os
from app.schemas.trip import TripRequest, DestinationBrief, Itinerary
from app.agents.research import run_research
from app.agents.itinerary import run_itinerary
from app.agents.budget import run_budget

place = sys.argv[1] if len(sys.argv) > 1 else "Paris"
days = int(sys.argv[2]) if len(sys.argv) > 2 else 3
budget_amt = float(sys.argv[3]) if len(sys.argv) > 3 else 1000
req = TripRequest(destination=place, num_days=days, budget=budget_amt,
                  currency="USD", interests=["food", "museums"])

os.makedirs(".cache", exist_ok=True)
key = place.lower().replace(" ", "_")
bpath, ipath = f".cache/brief_{key}.json", f".cache/itinerary_{key}_{days}.json"

if os.path.exists(bpath):
    brief = DestinationBrief.model_validate_json(open(bpath, encoding="utf-8").read())
    print("[cache] research brief")
else:
    brief = run_research(req)
    open(bpath, "w", encoding="utf-8").write(brief.model_dump_json(indent=2))

if os.path.exists(ipath):
    itinerary = Itinerary.model_validate_json(open(ipath, encoding="utf-8").read())
    print("[cache] itinerary")
else:
    itinerary = run_itinerary(req, brief)
    open(ipath, "w", encoding="utf-8").write(itinerary.model_dump_json(indent=2))

budget = run_budget(req, brief, itinerary)

print("\n=== BUDGET ===")
for l in budget.lines:
    src = l.source.url if l.source and l.source.url else ("-" if l.kind.value == "estimate" else l.source.title)
    print(f"{l.category.value:14} {l.amount:9.2f} {l.currency}  [{l.kind.value:8}] {l.description}  | {src}")
for w in budget.warnings:
    print("WARNING:", w)
print(f"\nTOTAL: {budget.total} {budget.currency}   YOUR BUDGET: {budget.user_budget:g}   "
      f"WITHIN BUDGET: {budget.within_budget}")
