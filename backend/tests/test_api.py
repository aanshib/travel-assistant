import pytest
from fastapi.testclient import TestClient

import app.main as m
import app.flows.trip_flow as tf
from app import config
from app.schemas.intake import IntakeResult
from app.schemas.trip import *


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DB_PATH", str(tmp_path / "t.db"))

    def fake_research(r): return DestinationBrief(summary="s")

    def fake_itin(r, b, fb=""):
        return Itinerary(days=[DayPlan(day=i, title="t", activities=[Activity(name=f"x{i}")])
                               for i in range(1, r.num_days + 1)])

    def fake_budget(r, b, it, fb=""):
        return Budget(lines=[BudgetLine(category="other", description="d", amount=100, kind="estimate")],
                      user_budget=r.budget)

    monkeypatch.setattr(tf, "run_research", fake_research)
    monkeypatch.setattr(tf, "run_itinerary", fake_itin)
    monkeypatch.setattr(tf, "run_budget", fake_budget)
    with TestClient(m.app) as c:
        r = c.post("/auth/signup", json={"name": "Test", "email": "t@example.com", "password": "password123"})
        c.headers.update({"Authorization": "Bearer " + r.json()["token"]})
        yield c


BODY = {"destination": "Paris", "num_days": 2, "budget": 500, "currency": "USD"}


def test_full_lifecycle(client):
    r = client.post("/plan", json=BODY)
    assert r.status_code == 202
    pid = r.json()["id"]

    plan = client.get(f"/plan/{pid}").json()
    assert plan["status"] == "awaiting_approval"
    assert len(plan["itinerary"]["days"]) == 2
    assert any("waiting for human approval" in l for l in plan["log"])

    # revise -> back to awaiting_approval, revision counted
    assert client.post(f"/plan/{pid}/revise", json={"feedback": "more food"}).status_code == 202
    plan = client.get(f"/plan/{pid}").json()
    assert plan["status"] == "awaiting_approval" and plan["revision_count"] == 1

    # approve, then approving/revising again is blocked
    assert client.post(f"/plan/{pid}/approve").json()["status"] == "approved"
    assert client.post(f"/plan/{pid}/approve").status_code == 409
    assert client.post(f"/plan/{pid}/revise", json={"feedback": "again"}).status_code == 409

    assert client.get("/plans").json()[0]["destination"] == "Paris"


def test_errors(client):
    assert client.get("/plan/nope").status_code == 404
    assert client.post("/plan/nope/approve").status_code == 404
    assert client.post("/plan", json={**BODY, "num_days": 0}).status_code == 422
    assert client.post("/plan", json={**BODY, "budget": -5}).status_code == 422


def test_busy_returns_429(client, monkeypatch):
    import threading
    monkeypatch.setattr(m, "_slots", threading.BoundedSemaphore(0))
    assert client.post("/plan", json=BODY).status_code == 429


def test_parse_endpoint(client, monkeypatch):
    monkeypatch.setattr(m, "parse_intake",
                        lambda text, prev: IntakeResult(status="needs_info", message="need days"))
    r = client.post("/parse", json={"text": "trip to goa"})
    assert r.json()["status"] == "needs_info"
    assert client.post("/parse", json={"text": "x" * 1001}).status_code == 422
