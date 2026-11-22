import threading
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import BackgroundTasks, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app import config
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
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ParseBody(BaseModel):
    text: str = Field(..., max_length=1000)
    previous: Optional[ParsedIntake] = None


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


# ---------- endpoints ----------
@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/parse", response_model=IntakeResult)
def parse(body: ParseBody):
    """Free text -> structured trip request (or a follow-up question)."""
    return parse_intake(body.text, body.previous)


@app.post("/plan", response_model=PlanStarted, status_code=202)
def create_plan(req: TripRequest, background: BackgroundTasks):
    """Start planning. Returns an id immediately; poll GET /plan/{id}."""
    _acquire_slot()
    try:
        import uuid
        plan = TripPlan(id=uuid.uuid4().hex[:12], status=TripStatus.running, request=req)
        store.save_plan(plan)
    except Exception:
        _slots.release()
        raise
    background.add_task(_job_new_plan, plan.id, req)
    return PlanStarted(id=plan.id, status=plan.status)


@app.get("/plans")
def list_plans(limit: int = 20):
    return store.list_plans(max(1, min(limit, 100)))


@app.get("/plan/{plan_id}", response_model=TripPlan)
def get_plan(plan_id: str):
    plan = store.get_plan(plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    return plan


@app.post("/plan/{plan_id}/approve", response_model=TripPlan)
def approve(plan_id: str):
    plan = store.get_plan(plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    try:
        plan = approve_trip(plan)
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e))
    store.save_plan(plan)
    return plan


@app.post("/plan/{plan_id}/revise", response_model=PlanStarted, status_code=202)
def revise(plan_id: str, body: RevisionRequest, background: BackgroundTasks):
    plan = store.get_plan(plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    if plan.status != TripStatus.awaiting_approval:
        raise HTTPException(status_code=409, detail=f"Cannot revise a plan with status '{plan.status.value}'")
    _acquire_slot()
    plan.status = TripStatus.revision_requested
    store.save_plan(plan)
    background.add_task(_job_revise, plan_id, body.feedback)
    return PlanStarted(id=plan.id, status=plan.status)
