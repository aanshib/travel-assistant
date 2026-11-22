"""Test the Research Agent alone:  python run_research.py Paris"""
import sys
from app.schemas.trip import TripRequest
from app.agents.research import run_research

place = sys.argv[1] if len(sys.argv) > 1 else "Paris"
req = TripRequest(destination=place, num_days=3, budget=1000, interests=["food", "museums"])
brief = run_research(req)
print("\n=== BRIEF ===")
print(brief.model_dump_json(indent=2))
