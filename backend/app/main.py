import threading
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app import auth, config
from app.agents.intake import parse_intake
from app.db import store
from app.flows.trip_flow import run_trip_flow, revise_trip, approve_trip
from app.schemas.intake import IntakeResult, ParsedIntake
from app.schemas.trip import TripRequest, TripPlan, TripStatus, RevisionRequest

# Limit how many plans run at once (free LLM quotas are small).
_slots = threading.BoundedSemaphore(config.MAX_CONCURRENT_PLANS)


@asynccontextmanager
async def lifespan(app: FastAPI):
    store.init_db()
    yield


app = FastAPI(title="AI Travel Planning and Budget Assistant", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ParseBody(BaseModel):
    text: str = Field(..., max_length=1000)
    previous: Optional[ParsedIntake] = None


class SignupBody(BaseModel):
    name: str = Field(..., max_length=80)
    email: str = Field(..., max_length=200)
    password: str = Field(..., max_length=200)


class LoginBody(BaseModel):
    email: str = Field(..., max_length=200)
    password: str = Field(..., max_length=200)


class PlanStarted(BaseModel):
    id: str
    status: TripStatus


def _acquire_slot():
    if not _slots.acquire(blocking=False):
        raise HTTPException(status_code=429, detail="The server is busy planning other trips. Please try again in a minute.")


# ---------- background jobs ----------
def _job_new_plan(plan_id: str, req: TripRequest):
    try:
        plan = run_trip_flow(req, plan_id=plan_id, on_log=lambda l: store.append_log(plan_id, l))
        old = store.get_plan(plan_id)
        if old:
            plan.created_at = old.created_at
        store.save_plan(plan)
    except Exception as e:
        plan = store.get_plan(plan_id)
        if plan:
            plan.status, plan.error = TripStatus.failed, f"Unexpected error: {e}"
            store.save_plan(plan)
    finally:
        _slots.release()


def _job_revise(plan_id: str, feedback: str):
    try:
        plan = store.get_plan(plan_id)
        plan = revise_trip(plan, feedback, on_log=lambda l: store.append_log(plan_id, l))
        store.save_plan(plan)
    except Exception as e:
        plan = store.get_plan(plan_id)
        if plan:
            plan.status, plan.error = TripStatus.failed, f"Unexpected error: {e}"
            store.save_plan(plan)
    finally:
        _slots.release()


def _own_plan(plan_id: str, user_id: str) -> TripPlan:
    """The plan, but only if it belongs to this user (else 404, so ids can't be probed)."""
    plan = store.get_plan(plan_id)
    if not plan or store.get_owner(plan_id) != user_id:
        raise HTTPException(status_code=404, detail="Plan not found")
    return plan


# ---------- endpoints ----------
@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/auth/signup", status_code=201)
def signup(body: SignupBody):
    err = auth.check_signup_fields(body.name, body.email, body.password)
    if err:
        raise HTTPException(status_code=422, detail=err)
    user = store.create_user(body.name, body.email, auth.hash_password(body.password))
    if user is None:
        raise HTTPException(status_code=409, detail="An account with this email already exists. Please log in.")
    return {"token": auth.create_token(user["id"]), "user": user}


@app.post("/auth/login")
def login(body: LoginBody):
    email = body.email.strip().lower()
    if auth.too_many_failures(email):
        raise HTTPException(status_code=429, detail="Too many wrong attempts. Please wait a few minutes and try again.")
    row = store.get_user_by_email(email)
    if not row or not auth.verify_password(body.password, row["password_hash"]):
        auth.record_failure(email)
        raise HTTPException(status_code=401, detail="Wrong email or password.")
    auth.clear_failures(email)
    return {"token": auth.create_token(row["id"]),
            "user": {"id": row["id"], "name": row["name"], "email": row["email"]}}


@app.get("/auth/me")
def me(user_id: str = Depends(auth.current_user_id)):
    user = store.get_user(user_id)
    if not user:
        raise HTTPException(status_code=401, detail="Please log in again.")
    return user


@app.post("/parse", response_model=IntakeResult)
def parse(body: ParseBody, user_id: str = Depends(auth.current_user_id)):
    """Free text -> structured trip request (or a follow-up question)."""
    return parse_intake(body.text, body.previous)


@app.post("/plan", response_model=PlanStarted, status_code=202)
def create_plan(req: TripRequest, background: BackgroundTasks,
                user_id: str = Depends(auth.current_user_id)):
    """Start planning. Returns an id immediately; poll GET /plan/{id}."""
    _acquire_slot()
    try:
        import uuid
        plan = TripPlan(id=uuid.uuid4().hex[:12], status=TripStatus.running, request=req)
        store.save_plan(plan)
        store.set_owner(plan.id, user_id)
    except Exception:
        _slots.release()
        raise
    background.add_task(_job_new_plan, plan.id, req)
    return PlanStarted(id=plan.id, status=plan.status)


@app.get("/plans")
def list_plans(limit: int = 20, user_id: str = Depends(auth.current_user_id)):
    return store.list_plans(max(1, min(limit, 100)), user_id=user_id)


@app.get("/plan/{plan_id}", response_model=TripPlan)
def get_plan(plan_id: str, user_id: str = Depends(auth.current_user_id)):
    return _own_plan(plan_id, user_id)


@app.post("/plan/{plan_id}/approve", response_model=TripPlan)
def approve(plan_id: str, user_id: str = Depends(auth.current_user_id)):
    plan = _own_plan(plan_id, user_id)
    try:
        plan = approve_trip(plan)
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e))
    store.save_plan(plan)
    return plan


@app.post("/plan/{plan_id}/revise", response_model=PlanStarted, status_code=202)
def revise(plan_id: str, body: RevisionRequest, background: BackgroundTasks,
           user_id: str = Depends(auth.current_user_id)):
    plan = _own_plan(plan_id, user_id)
    if plan.status != TripStatus.awaiting_approval:
        raise HTTPException(status_code=409, detail=f"Cannot revise a plan with status '{plan.status.value}'")
    _acquire_slot()
    plan.status = TripStatus.revision_requested
    store.save_plan(plan)
    background.add_task(_job_revise, plan_id, body.feedback)
    return PlanStarted(id=plan.id, status=plan.status)
