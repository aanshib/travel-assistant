"""Controlled workflow: research -> itinerary -> budget -> budget check (loop) ->
wait for human approval. Built with CrewAI Flows."""
import time
import uuid
from datetime import datetime
from typing import List, Optional

from crewai.flow.flow import Flow, listen, start
from pydantic import BaseModel, Field

from app import config
from app.agents.research import run_research as _run_research
from app.agents.itinerary import run_itinerary as _run_itinerary
from app.agents.budget import run_budget as _run_budget
from app.agents import prefetch
from app.schemas.trip import (
    TripRequest, DestinationBrief, Itinerary, Budget, TripPlan, TripStatus,
)


TRANSIENT_MARKERS = ("503", "unavailable", "429", "overloaded", "high demand",
                     "rate limit", "timed out", "timeout", "resource_exhausted")
RETRY_WAITS = (8, 16, 30)    # seconds to wait before retry 1, 2, 3


def with_retry(fn, waits=RETRY_WAITS, sleep=time.sleep, backup=None):
    """Wrap an agent step. If the LLM provider is briefly overloaded (503/429), wait and
    retry. If it still fails, ask `backup()` (switch to Groq) and try once more."""
    if backup is None:
        from app.llm import switch_to_backup as backup

    def wrapper(*args, **kwargs):
        switched = False
        while True:
            for i in range(len(waits) + 1):
                try:
                    return fn(*args, **kwargs)
                except Exception as e:
                    transient = any(m in str(e).lower() for m in TRANSIENT_MARKERS)
                    if not transient:
                        raise
                    if i == len(waits):
                        if switched or not backup():
                            raise
                        switched = True
                        break                      # restart the waits on the backup LLM
                    print(f"[retry] provider busy, waiting {waits[i]}s then retrying ({i + 1}/{len(waits)})")
                    sleep(waits[i])
    return wrapper


run_research = with_retry(_run_research)
run_itinerary = with_retry(_run_itinerary)
run_budget = with_retry(_run_budget)


def plan_with_budget_check(req, brief, user_feedback, log, started_at, price_future=None):
    """Itinerary + budget, retried (limited) while the plan is over budget.
    Returns (itinerary, budget, notes)."""
    notes: List[str] = []
    best = None  # (itinerary, budget) with the lowest total so far
    feedback = user_feedback
    attempts = config.MAX_BUDGET_LOOPS + 1
    prices = None   # price searches, started earlier and running in the background

    for attempt in range(1, attempts + 1):
        log(f"itinerary agent: attempt {attempt}/{attempts}")
        itinerary = run_itinerary(req, brief, feedback)
        log("budget agent: estimating costs")
        budget_feedback = (
            "The previous plan was over budget. Choose cheaper options "
            "(hostel/budget accommodation, cheap local food, free attractions)."
            if attempt > 1 else ""
        )
        if prices is None:
            prices = prefetch.get_prices(price_future)
        if prices:
            budget = run_budget(req, brief, itinerary, budget_feedback, prices=prices)
        else:
            budget = run_budget(req, brief, itinerary, budget_feedback)
        log(f"budget check: total {budget.total} {budget.currency} "
            f"vs your budget {req.budget:g} -> "
            f"{'OK' if budget.within_budget else 'OVER'}")

        if best is None or budget.total < best[1].total:
            best = (itinerary, budget)
        if budget.within_budget:
            return itinerary, budget, notes + budget.warnings

        over = round(budget.total - req.budget, 2)
        feedback = (
            f"{user_feedback} The estimated total {budget.total} {budget.currency} is "
            f"over the budget {req.budget:g} by {over}. Make the plan cheaper: replace "
            "expensive paid attractions with free or cheaper ones. "
            f"Keep exactly {req.num_days} days."
        ).strip()

        if time.time() - started_at > config.MAX_FLOW_SECONDS:
            log("time limit reached, stopping retries")
            break

    itinerary, budget = best
    gap = round(budget.total - req.budget, 2)
    notes.append(
        f"Could not fit the budget after {attempts} attempt(s). Cheapest estimate: "
        f"{budget.total} {budget.currency} vs your budget {req.budget:g} "
        f"(about {gap} over). Consider a higher budget or fewer days."
    )
    return itinerary, budget, notes + budget.warnings


class FlowState(BaseModel):
    request: Optional[TripRequest] = None
    brief: Optional[DestinationBrief] = None
    itinerary: Optional[Itinerary] = None
    budget: Optional[Budget] = None
    notes: List[str] = Field(default_factory=list)
    log: List[str] = Field(default_factory=list)
    error: Optional[str] = None
    started_at: float = 0.0


class TripPlannerFlow(Flow[FlowState]):
    def _log(self, msg: str):
        line = f"{datetime.now().strftime('%H:%M:%S')} {msg}"
        self.state.log.append(line)
        print(f"[flow] {line}")
        cb = getattr(self, "_on_log", None)
        if cb:
            try:
                cb(line)
            except Exception:
                pass  # a logging problem must never break the plan

    @start()
    def research(self):
        self.state.started_at = time.time()
        # price searches only need the destination: run them while research + itinerary work
        self._price_future = prefetch.start_price_prefetch(self.state.request.destination)
        try:
            self._log(f"research agent: {self.state.request.destination}")
            self.state.brief = run_research(self.state.request)
        except Exception as e:
            self.state.error = f"Research failed: {e}"
            self._log(self.state.error)

    @listen(research)
    def plan_and_budget(self):
        if self.state.error:
            return
        try:
            it, bud, notes = plan_with_budget_check(
                self.state.request, self.state.brief, "", self._log,
                self.state.started_at, price_future=getattr(self, "_price_future", None),
            )
            self.state.itinerary, self.state.budget = it, bud
            self.state.notes.extend(notes)
        except Exception as e:
            self.state.error = f"Planning failed: {e}"
            self._log(self.state.error)

    @listen(plan_and_budget)
    def wait_for_approval(self):
        if self.state.error:
            self._log("flow stopped with an error")
        else:
            self._log("draft ready: waiting for human approval")


# ---------- public functions the API will call ----------
def _to_plan(state: FlowState, plan_id: str, revisions: int = 0) -> TripPlan:
    return TripPlan(
        id=plan_id,
        status=TripStatus.failed if state.error else TripStatus.awaiting_approval,
        request=state.request,
        brief=state.brief,
        itinerary=state.itinerary,
        budget=state.budget,
        error=state.error,
        notes=state.notes,
        log=state.log,
        revision_count=revisions,
    )


def run_trip_flow(req: TripRequest, plan_id: Optional[str] = None, on_log=None) -> TripPlan:
    flow = TripPlannerFlow()
    flow._on_log = on_log
    flow.state.request = req
    flow.kickoff()
    return _to_plan(flow.state, plan_id or uuid.uuid4().hex[:12])


def revise_trip(plan: TripPlan, feedback: str, on_log=None) -> TripPlan:
    """Human asked for changes: re-plan with their feedback (research is reused)."""
    log: List[str] = list(plan.log)

    def _log(msg):
        line = f"{datetime.now().strftime('%H:%M:%S')} {msg}"
        log.append(line)
        print(f"[flow] {line}")
        if on_log:
            try:
                on_log(line)
            except Exception:
                pass

    _log(f"revision requested: {feedback}")
    try:
        it, bud, notes = plan_with_budget_check(
            plan.request, plan.brief, f"User request: {feedback}.", _log, time.time(),
            price_future=prefetch.start_price_prefetch(plan.request.destination),
        )
        plan.itinerary, plan.budget, plan.notes = it, bud, notes
        plan.error = None
        plan.status = TripStatus.awaiting_approval
    except Exception as e:
        plan.error = f"Revision failed: {e}"
        plan.status = TripStatus.failed
        _log(plan.error)
    plan.revision_count += 1
    plan.log = log
    return plan


def approve_trip(plan: TripPlan) -> TripPlan:
    if plan.status != TripStatus.awaiting_approval:
        raise ValueError(f"Cannot approve a plan with status '{plan.status.value}'")
    plan.status = TripStatus.approved
    plan.log.append(f"{datetime.now().strftime('%H:%M:%S')} plan approved by user")
    return plan
