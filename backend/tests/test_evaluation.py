import json
import os

import pytest

import evaluation.run_eval as ev
from app.agents.intake import SUPPORTED_CURRENCIES
from app.schemas.intake import IntakeResult
from app.schemas.trip import *
from app.schemas.draft import DraftBudget, DraftLine
from evaluation import baseline as bl
from evaluation.intake_grade import grade_intake
from evaluation.metrics import compute_metrics
from evaluation.summarize import aggregate, build_report

HERE = os.path.dirname(ev.__file__)


def load(name):
    return json.load(open(os.path.join(HERE, name), encoding="utf-8"))


def make_it(n_days, per_day=3, dup=False):
    days = []
    for d in range(1, n_days + 1):
        acts = [Activity(name=f"Place {d}-{i}") for i in range(per_day)]
        if dup and d == 2:
            acts[0] = Activity(name="Place 1-0")
        days.append(DayPlan(day=d, title="t", activities=acts))
    return Itinerary(days=days)


def make_budget(total, kinds=("estimate",)):
    lines = [BudgetLine(category="food", description="f", amount=total / len(kinds), kind=k,
                        source=Source(title="t", url="http://u") if k == "sourced" else None)
             for k in kinds]
    return Budget(lines=lines, user_budget=1)


CASE = {"id": "c", "destination": "Paris", "num_days": 3, "budget": 1000, "currency": "USD",
        "pace": "moderate", "expected_feasible": True}


# ---------- test set sanity ----------
def test_cases_are_valid():
    cases = load("cases.json")
    assert len(cases) == 20 and len({c["id"] for c in cases}) == 20
    for c in cases:
        ev.case_to_request(c)
        assert c["currency"] in SUPPORTED_CURRENCIES
    assert any(c["expected_feasible"] is False for c in cases)


def test_intake_cases_are_valid():
    cases = load("intake_cases.json")
    assert len(cases) == 20 and len({c["id"] for c in cases}) == 20
    assert all(c["expect"]["status"] in {"ready", "needs_info", "off_topic"} for c in cases)


# ---------- metrics ----------
def test_metrics_good_plan():
    m = compute_metrics(CASE, make_it(3), make_budget(800), [])
    assert m["completed"] and m["days_correct"] and m["pace_ok_share"] == 1.0
    assert m["duplicate_activities"] == 0 and m["within_budget"] is True
    assert m["budget_behaviour_ok"] is True


def test_metrics_wrong_days_duplicates_and_pace():
    m = compute_metrics(CASE, make_it(2, per_day=6, dup=True), make_budget(800), [])
    assert m["days_correct"] is False and m["pace_ok_share"] == 0.0
    assert m["duplicate_activities"] == 1


def test_over_budget_flagged_vs_unflagged():
    note = ["Could not fit the budget after 3 attempt(s)."]
    flagged = compute_metrics({**CASE, "expected_feasible": None}, make_it(3), make_budget(1500), note)
    assert flagged["within_budget"] is False and flagged["over_budget_flagged"] is True
    assert flagged["budget_behaviour_ok"] is True
    silent = compute_metrics({**CASE, "expected_feasible": None}, make_it(3), make_budget(1500), [])
    assert silent["over_budget_flagged"] is False and silent["budget_behaviour_ok"] is False


def test_impossible_budget_expectations():
    imp = {**CASE, "expected_feasible": False}
    # fits an "impossible" budget -> suspicious
    assert compute_metrics(imp, make_it(3), make_budget(500), [])["budget_behaviour_ok"] is False
    # honestly over -> good
    assert compute_metrics(imp, make_it(3), make_budget(2000), ["Could not fit the budget"])["budget_behaviour_ok"] is True
    # expected feasible but ended over, even if honest -> not ok
    assert compute_metrics(CASE, make_it(3), make_budget(2000), ["Could not fit the budget"])["budget_behaviour_ok"] is False


def test_sourced_share_and_downgrades_and_reference():
    b = make_budget(600, kinds=("sourced", "estimate", "estimate", "estimate"))
    case = {**CASE, "reference_total": 500}
    m = compute_metrics(case, make_it(3), b, ["'x' was labelled sourced but ..."])
    assert m["sourced_share"] == pytest.approx(0.25) or m["sourced_share"] == 0.25
    assert m["downgraded_lines"] == 1 and m["reference_error_pct"] == 20.0


def test_grounded_share():
    brief = DestinationBrief(summary="s", attractions=["Eiffel Tower", "Louvre"])
    it = Itinerary(days=[DayPlan(day=1, title="t", activities=[
        Activity(name="Eiffel Tower"), Activity(name="Louvre Museum"),
        Activity(name="Lunch in Paris"), Activity(name="Invented Palace")])])
    m = compute_metrics({**CASE, "num_days": 1}, it, make_budget(100), [], brief)
    assert m["grounded_share"] == pytest.approx(2 / 3, abs=0.01)  # meal excluded


def test_failed_run_metrics():
    m = compute_metrics(CASE, None, None, [])
    assert m["completed"] is False and m["total"] is None


# ---------- baseline ----------
GOOD_JSON = json.dumps({
    "itinerary": {"days": [{"day": d, "title": "t", "activities": [
        {"time": "Morning", "name": f"P{d}", "description": "", "estimated_cost": 0}]} for d in (1, 2, 3)]},
    "budget": {"lines": [
        {"category": "food", "description": "meals", "unit_cost": 30, "quantity": 3,
         "currency": "USD", "kind": "sourced", "source": None}]}})


def test_parse_baseline_handles_code_fences_and_bad_json():
    out = bl.parse_baseline("```json\n" + GOOD_JSON + "\n```")
    assert len(out.itinerary.days) == 3
    with pytest.raises(Exception):
        bl.parse_baseline("sorry, I cannot do that")


def test_run_baseline_retries_then_forces_estimates(monkeypatch):
    replies = iter(["not json at all", GOOD_JSON])

    class FakeLLM:
        def call(self, prompt):
            return next(replies)

    monkeypatch.setattr(bl, "get_llm", lambda: FakeLLM())
    req = ev.case_to_request(CASE)
    it, bud, notes = bl.run_baseline(req)
    assert len(it.days) == 3 and notes == []
    food = [l for l in bud.lines if l.category.value == "food"][0]
    assert food.kind.value == "estimate" and food.source is None and food.amount == 90


def test_run_baseline_gives_up(monkeypatch):
    class Bad:
        def call(self, prompt):
            return "nope"
    monkeypatch.setattr(bl, "get_llm", lambda: Bad())
    with pytest.raises(RuntimeError):
        bl.run_baseline(ev.case_to_request(CASE))


# ---------- runner: save, resume, failures ----------
def test_run_all_saves_resumes_and_retries_failures(tmp_path, monkeypatch):
    calls = {"n": 0}

    def fake_flow(req):
        calls["n"] += 1
        if calls["n"] == 1:   # first call fails
            return TripPlan(id="x", status=TripStatus.failed, request=req, error="503 busy")
        return TripPlan(id="x", status=TripStatus.awaiting_approval, request=req,
                        itinerary=make_it(req.num_days), budget=make_budget(500))

    monkeypatch.setattr(ev, "run_trip_flow", fake_flow)
    cases = [{**CASE, "id": "a"}, {**CASE, "id": "b"}]
    logs = []
    ev.run_all(cases, "agent", str(tmp_path), sleep=0, log=logs.append)
    assert calls["n"] == 2
    failed = json.load(open(tmp_path / "a.json"))
    assert failed["metrics"]["completed"] is False and "503" in failed["error"]
    # resume: 'a' failed so it is retried, 'b' is done so it is skipped
    ev.run_all(cases, "agent", str(tmp_path), sleep=0, log=logs.append)
    assert calls["n"] == 3
    assert json.load(open(tmp_path / "a.json"))["metrics"]["completed"] is True
    assert any("skipping" in l for l in logs)


# ---------- intake grading ----------
def ready(**kw):
    base = dict(destination="Goa", num_days=5, travelers=2, budget=30000, currency="INR")
    base.update(kw)
    return IntakeResult(status="ready", request=TripRequest(**base))


def test_grade_intake_pass_and_fail_and_hallucination():
    case = {"id": "i", "expect": {"status": "ready", "destination": "goa", "num_days": 5,
                                  "budget": 30000, "currency": "INR", "origin": None}}
    assert grade_intake(case, ready())["passed"] is True
    g = grade_intake(case, ready(origin="Delhi"))
    assert g["passed"] is False and g["hallucinated"] is True
    assert grade_intake(case, ready(num_days=4))["passed"] is False
    wrong_status = grade_intake(case, IntakeResult(status="off_topic"))
    assert wrong_status["passed"] is False


def test_grade_intake_needs_info_and_off_topic():
    need = {"id": "i", "expect": {"status": "needs_info", "missing_contains": ["day", "budget"]}}
    res = IntakeResult(status="needs_info", missing=["number of days", "budget"])
    assert grade_intake(need, res)["passed"] is True
    assert grade_intake(need, IntakeResult(status="needs_info", missing=["budget"]))["passed"] is False
    off = {"id": "i", "expect": {"status": "off_topic"}}
    assert grade_intake(off, IntakeResult(status="off_topic"))["passed"] is True


# ---------- report ----------
def test_aggregate_and_report():
    def res(cfg, cid, completed, within, sourced, lat):
        m = compute_metrics({**CASE, "id": cid, "expected_feasible": None},
                            make_it(3) if completed else None,
                            make_budget(800 if within else 1500,
                                        kinds=("sourced",) * sourced + ("estimate",)) if completed else None,
                            [] if within else ["Could not fit the budget"])
        return {"case": {**CASE, "id": cid}, "config": cfg, "status": "awaiting_approval" if completed else "failed",
                "error": None if completed else "boom", "latency_sec": lat, "metrics": m}
    agent = [res("agent", "a", True, True, 1, 90), res("agent", "b", False, None, 0, 10)]
    a = aggregate(agent)
    assert a["completion_rate"] == 0.5 and a["within_budget_rate"] == 1.0
    assert a["latency_mean_s"] == 50
    report = build_report({"agent": agent, "baseline": [res("baseline", "a", True, True, 0, 5)]},
                          [{"id": "i1", "passed": True, "checks": {"status": True}, "hallucinated": False,
                            "got_status": "ready", "text": "t"}])
    assert "| Completed without error | 50% | 100% |" in report
    assert "Intake agent" in report and "boom" in report


def test_rubric_summary_ignores_blank_scores(tmp_path, monkeypatch):
    import evaluation.summarize as sm
    monkeypatch.setattr(sm, "HERE", str(tmp_path))
    (tmp_path / "human_rubric.csv").write_text(
        "case_id,config,feasibility_1to5,interest_match_1to5,budget_realism_1to5,clarity_1to5,comments\n"
        "a,agent,,,,,\n"            # not scored yet (this used to crash)
        "b,agent,4,5,3,4,ok\n"
        "c,baseline,,,,,\n", encoding="utf-8")
    out = sm.rubric_summary()
    assert out["agent"]["feasibility_1to5"] == 4.0
    assert "baseline" not in out or out["baseline"] == {}


def test_reference_error_recomputed_from_saved_total():
    from evaluation.summarize import apply_references
    rs = [{"case": {"id": "a"}, "metrics": {"total": 8000.0, "reference_error_pct": None}},
          {"case": {"id": "b"}, "metrics": {"total": None}},
          {"case": {"id": "c"}, "metrics": {"total": 50.0}}]
    apply_references(rs, {"a": 10000, "b": 100})
    assert rs[0]["metrics"]["reference_error_pct"] == 20.0
    assert "reference_error_pct" not in rs[1]["metrics"] and "reference_error_pct" not in rs[2]["metrics"]
