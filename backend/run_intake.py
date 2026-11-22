"""Chat with the Intake Agent in the terminal:  python run_intake.py
Type a travel request; it asks follow-ups until the request is complete."""
from app.agents.intake import parse_intake

previous = None
print("Describe your trip (or 'q' to quit).")
while True:
    text = input("\nYou: ").strip()
    if text.lower() == "q":
        break
    res = parse_intake(text, previous)
    print(f"[{res.status}] {res.message}")
    if res.status == "ready":
        print(res.request.model_dump_json(indent=2))
        break
    if res.status == "needs_info":
        previous = res.partial
