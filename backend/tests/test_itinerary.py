from app.schemas.trip import TripRequest, Itinerary, DayPlan, Activity
from app.agents.itinerary import validate_itinerary
from app.agents.research import min_places


def _it(counts, names=None):
    days, n = [], 0
    for i, c in enumerate(counts, 1):
        acts = []
        for _ in range(c):
            n += 1
            acts.append(Activity(time="Morning", name=(names or {}).get(n, f"Place {n}"),
                                 description="x", estimated_cost=0))
        days.append(DayPlan(day=i, title=f"D{i}", activities=acts))
    return Itinerary(days=days)


def _req(days, pace="moderate"):
    return TripRequest(destination="Paris", num_days=days, travelers=1, budget=100,
                       currency="USD", pace=pace, interests=[])


def test_good_itinerary_has_no_problems():
    assert validate_itinerary(_it([3, 4]), _req(2)) == []


def test_wrong_days_pace_and_duplicates_found():
    p = validate_itinerary(_it([3, 6], names={1: "A", 2: "a"}), _req(3))
    text = " ".join(p)
    assert "3 are required" in text and "activities" in text and "repeated" in text


def test_min_places_scales_with_days():
    assert min_places(1) == 8 and min_places(5) == 15 and min_places(30) == 24


def test_one_day_trip_has_no_accommodation_prompt():
    from app.agents.budget import build_budget_task
    import inspect
    assert "max(0, req.num_days - 1)" in inspect.getsource(build_budget_task)


def test_retry_waits_on_503_then_succeeds():
    from app.flows.trip_flow import with_retry
    calls, slept = [], []

    def flaky():
        calls.append(1)
        if len(calls) < 3:
            raise RuntimeError("503 UNAVAILABLE high demand")
        return "ok"
    assert with_retry(flaky, waits=(1, 2, 3), sleep=slept.append)() == "ok"
    assert slept == [1, 2]


def test_retry_does_not_hide_real_errors():
    import pytest
    from app.flows.trip_flow import with_retry
    slept = []

    def bad():
        raise ValueError("bad schema")
    with pytest.raises(ValueError):
        with_retry(bad, waits=(1,), sleep=slept.append)()
    assert slept == []


def test_backup_used_when_retries_run_out():
    from app.flows.trip_flow import with_retry
    state = {"switched": False, "calls": 0}

    def fn():
        state["calls"] += 1
        if not state["switched"]:
            raise RuntimeError("503 UNAVAILABLE")
        return "from groq"

    def backup():
        state["switched"] = True
        return True
    assert with_retry(fn, waits=(0, 0), sleep=lambda s: None, backup=backup)() == "from groq"
    assert state["calls"] == 3 + 1   # 3 tries on Gemini, then 1 on Groq


def test_no_backup_available_raises():
    import pytest
    from app.flows.trip_flow import with_retry
    with pytest.raises(RuntimeError):
        with_retry(lambda: (_ for _ in ()).throw(RuntimeError("503")), waits=(0,),
                   sleep=lambda s: None, backup=lambda: False)()


def test_switch_to_backup_needs_groq_key(monkeypatch):
    from app import llm, config
    monkeypatch.setattr(config, "GROQ_API_KEY", "")
    assert llm.switch_to_backup() is False
