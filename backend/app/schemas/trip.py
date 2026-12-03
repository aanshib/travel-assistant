from datetime import datetime
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field, computed_field, model_validator


# ---------- Input ----------
class Pace(str, Enum):
    relaxed = "relaxed"
    moderate = "moderate"
    packed = "packed"


class TripRequest(BaseModel):
    destination: str = Field(..., min_length=2, max_length=100)
    num_days: int = Field(..., ge=1, le=30)
    travelers: int = Field(1, ge=1, le=20)
    budget: float = Field(..., gt=0)
    currency: str = Field("USD", min_length=3, max_length=3)
    interests: List[str] = Field(default_factory=list)
    pace: Pace = Pace.moderate
    origin: Optional[str] = None


# ---------- Sources ----------
class Source(BaseModel):
    title: str
    url: Optional[str] = None


# ---------- Research agent output ----------
class DestinationBrief(BaseModel):
    summary: str
    best_season: str = ""
    attractions: List[str] = Field(default_factory=list)
    local_tips: List[str] = Field(default_factory=list)
    safety_notes: List[str] = Field(default_factory=list)
    weather_note: str = ""
    sources: List[Source] = Field(default_factory=list)


# ---------- Itinerary agent output ----------
class Activity(BaseModel):
    time: str = ""  # e.g. "09:00" or "Morning"
    name: str
    description: str = ""
    estimated_cost: float = 0.0


class DayPlan(BaseModel):
    day: int = Field(..., ge=1)
    title: str
    activities: List[Activity]


class Itinerary(BaseModel):
    days: List[DayPlan]


# ---------- Budget agent output ----------
class BudgetCategory(str, Enum):
    accommodation = "accommodation"
    food = "food"
    transport = "transport"
    activities = "activities"
    other = "other"
    buffer = "buffer"


class CostKind(str, Enum):
    sourced = "sourced"    # from an API or dataset
    estimate = "estimate"  # LLM or rule-of-thumb guess


class BudgetLine(BaseModel):
    category: BudgetCategory
    description: str
    amount: float = Field(..., ge=0)
    currency: str = "USD"
    kind: CostKind
    source: Optional[Source] = None

    @model_validator(mode="after")
    def sourced_needs_source(self):
        if self.kind == CostKind.sourced and self.source is None:
            raise ValueError("A 'sourced' budget line must include a source")
        return self


class Budget(BaseModel):
    lines: List[BudgetLine]
    user_budget: float
    currency: str = "USD"
    warnings: List[str] = Field(default_factory=list)  # e.g. relabelled lines

    @computed_field
    @property
    def total(self) -> float:
        return round(sum(line.amount for line in self.lines), 2)

    @computed_field
    @property
    def within_budget(self) -> bool:
        return self.total <= self.user_budget


# ---------- Whole trip ----------
class TripStatus(str, Enum):
    running = "running"
    awaiting_approval = "awaiting_approval"
    approved = "approved"
    revision_requested = "revision_requested"
    failed = "failed"


class TripPlan(BaseModel):
    id: str
    status: TripStatus = TripStatus.running
    request: TripRequest
    brief: Optional[DestinationBrief] = None
    itinerary: Optional[Itinerary] = None
    budget: Optional[Budget] = None
    error: Optional[str] = None
    notes: List[str] = Field(default_factory=list)   # warnings for the user
    log: List[str] = Field(default_factory=list)     # step-by-step run log
    revision_count: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)


class RevisionRequest(BaseModel):
    feedback: str = Field(..., min_length=3, max_length=500)
