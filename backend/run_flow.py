"""Full workflow with human approval in the terminal.
   python run_flow.py Paris 3 1000
"""
import sys
from app.schemas.trip import TripRequest
from app.flows.trip_flow import run_trip_flow, revise_trip, approve_trip

place = sys.argv[1] if len(sys.argv) > 1 else "Paris"
days = int(sys.argv[2]) if len(sys.argv) > 2 else 3
budget = float(sys.argv[3]) if len(sys.argv) > 3 else 1000
req = TripRequest(destination=place, num_days=days, budget=budget,
                  currency="USD", interests=["food", "museums"])


def show(plan):
    print("\n" + "=" * 60)
    print(f"STATUS: {plan.status.value}   (revisions: {plan.revision_count})")
    if plan.error:
        print("ERROR:", plan.error)
        return
    for d in plan.itinerary.days:
        print(f"\nDay {d.day}: {d.title}")
        for a in d.activities:
            print(f"  {a.time:10} {a.name}")
    print("\nBUDGET")
    for l in plan.budget.lines:
        print(f"  {l.category.value:14} {l.amount:8.2f} {l.currency} [{l.kind.value}] {l.description}")
    b = plan.budget
    print(f"  TOTAL {b.total} {b.currency} | YOUR BUDGET {b.user_budget:g} | within: {b.within_budget}")
    for n in plan.notes:
        print("NOTE:", n)


plan = run_trip_flow(req)
show(plan)

while plan.status.value == "awaiting_approval":
    ans = input("\nType 'a' to APPROVE, 'q' to quit, or describe the change you want: ").strip()
    if ans.lower() == "a":
        plan = approve_trip(plan)
        print("Plan APPROVED.")
    elif ans.lower() == "q":
        break
    elif len(ans) >= 3:
        plan = revise_trip(plan, ans)
        show(plan)
