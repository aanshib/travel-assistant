import pytest
from fastapi.testclient import TestClient

import app.main as m
import app.flows.trip_flow as tf
from app import auth, config
from app.schemas.trip import *


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DB_PATH", str(tmp_path / "t.db"))
    monkeypatch.setattr(auth, "_secret_cache", None)
    auth._fails.clear()
    monkeypatch.setattr(tf, "run_research", lambda r: DestinationBrief(summary="s"))
    monkeypatch.setattr(tf, "run_itinerary", lambda r, b, fb="": Itinerary(days=[
        DayPlan(day=i, title="t", activities=[Activity(name=f"x{i}")]) for i in range(1, r.num_days + 1)]))
    monkeypatch.setattr(tf, "run_budget", lambda r, b, it, fb="": Budget(
        lines=[BudgetLine(category="other", description="d", amount=100, kind="estimate")],
        user_budget=r.budget))
    with TestClient(m.app) as c:
        yield c


def signup(c, email="a@example.com", name="Asha", password="password123"):
    return c.post("/auth/signup", json={"name": name, "email": email, "password": password})


def hdr(r):
    return {"Authorization": "Bearer " + r.json()["token"]}


BODY = {"destination": "Paris", "num_days": 2, "budget": 500, "currency": "USD"}


def test_password_hash_is_salted_and_verifies():
    h1, h2 = auth.hash_password("secret-pass"), auth.hash_password("secret-pass")
    assert h1 != h2 and "secret-pass" not in h1
    assert auth.verify_password("secret-pass", h1)
    assert not auth.verify_password("wrong-pass", h1)
    assert not auth.verify_password("x", "garbage")


def test_token_roundtrip_expiry_and_tampering(monkeypatch):
    monkeypatch.setattr(config, "AUTH_SECRET", "unit-test-secret")
    t = auth.create_token("u1", days=1, now=1000)
    assert auth.verify_token(t, now=1000 + 100) == "u1"
    assert auth.verify_token(t, now=1000 + 2 * 86400) is None          # expired
    payload, sig = t.split(".")
    assert auth.verify_token(payload + "." + sig[:-2] + "AA") is None   # tampered signature
    assert auth.verify_token("nonsense") is None


def test_signup_login_me(client):
    r = signup(client)
    assert r.status_code == 201 and r.json()["user"]["email"] == "a@example.com"
    assert "password" not in r.text
    ok = client.post("/auth/login", json={"email": "A@Example.com", "password": "password123"})
    assert ok.status_code == 200
    me = client.get("/auth/me", headers=hdr(ok))
    assert me.json()["name"] == "Asha"


def test_signup_validation_and_duplicate(client):
    assert signup(client, email="bad").status_code == 422
    assert signup(client, password="short").status_code == 422
    assert signup(client, name=" ").status_code == 422
    assert signup(client).status_code == 201
    assert signup(client).status_code == 409


def test_wrong_password_and_lockout(client):
    signup(client)
    for _ in range(5):
        assert client.post("/auth/login", json={"email": "a@example.com", "password": "nope-nope"}).status_code == 401
    assert client.post("/auth/login", json={"email": "a@example.com", "password": "password123"}).status_code == 429


def test_endpoints_need_login(client):
    for method, url in [("get", "/plans"), ("get", "/plan/x"), ("post", "/plan/x/approve"), ("get", "/auth/me")]:
        assert getattr(client, method)(url).status_code == 401
    assert client.post("/plan", json=BODY).status_code == 401
    assert client.post("/parse", json={"text": "hi"}).status_code == 401
    assert client.get("/health").status_code == 200
    assert client.get("/plans", headers={"Authorization": "Bearer junk"}).status_code == 401


def test_users_only_see_their_own_plans(client):
    a, b = hdr(signup(client, "a@example.com")), hdr(signup(client, "b@example.com"))
    pid = client.post("/plan", json=BODY, headers=a).json()["id"]
    assert client.get(f"/plan/{pid}", headers=a).status_code == 200
    assert client.get(f"/plan/{pid}", headers=b).status_code == 404
    assert client.post(f"/plan/{pid}/approve", headers=b).status_code == 404
    assert client.post(f"/plan/{pid}/revise", json={"feedback": "cheaper"}, headers=b).status_code == 404
    assert len(client.get("/plans", headers=a).json()) == 1
    assert client.get("/plans", headers=b).json() == []


def test_budget_total_is_in_api_response(client):
    h = hdr(signup(client))
    pid = client.post("/plan", json=BODY, headers=h).json()["id"]
    b = client.get(f"/plan/{pid}", headers=h).json()["budget"]
    assert b["total"] == 100 and b["within_budget"] is True
