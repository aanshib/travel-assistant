"""Test the Itinerary Agent:  python run_itinerary.py Paris
Research result is cached in .cache/ so you don't re-spend API calls."""
import sys, os
from app.schemas.trip import TripRequest, DestinationBrief
from app.agents.research import run_research
from app.agents.itinerary import run_itinerary

place = sys.argv[1] if len(sys.argv) > 1 else "Paris"
req = TripRequest(destination=place, num_days=3, budget=1000, interests=["food", "museums"])

os.makedirs(".cache", exist_ok=True)
path = f".cache/brief_{place.lower().replace(' ', '_')}.json"
if os.path.exists(path):
    brief = DestinationBrief.model_validate_json(open(path, encoding="utf-8").read())
    print("[cache] using saved research brief")
else:
    brief = run_research(req)
    open(path, "w", encoding="utf-8").write(brief.model_dump_json(indent=2))

itinerary = run_itinerary(req, brief)
print("\n=== ITINERARY ===")
for d in itinerary.days:
    print(f"\nDay {d.day}: {d.title}")
    for a in d.activities:
        print(f"  {a.time:12} {a.name} - {a.description}")
