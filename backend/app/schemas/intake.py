from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator

from app.schemas.trip import TripRequest


NULL_WORDS = {"", "null", "none", "n/a", "na", "unknown", "not specified",
              "not stated", "unspecified", "nil"}


class ParsedIntake(BaseModel):
    """What the LLM extracted from the user's message. null = not stated."""
    is_travel_request: bool = True
    destination: Optional[str] = None
    num_days: Optional[int] = None
    travelers: Optional[int] = None
    budget: Optional[float] = None
    currency: Optional[str] = None
    interests: List[str] = Field(default_factory=list)
    pace: Optional[str] = None
    origin: Optional[str] = None

    # LLMs sometimes write the TEXT "null" instead of a real null: clean that up.
    @field_validator("destination", "currency", "pace", "origin", mode="before")
    @classmethod
    def text_null_to_none(cls, v):
        if isinstance(v, str):
            v = v.strip()
            if v.lower() in NULL_WORDS:
                return None
        return v

    @field_validator("interests", mode="before")
    @classmethod
    def clean_interests(cls, v):
        if not v:
            return []
        return [i.strip().lower() for i in v
                if isinstance(i, str) and i.strip().lower() not in NULL_WORDS]


class IntakeResult(BaseModel):
    status: Literal["ready", "needs_info", "off_topic"]
    message: str = ""
    request: Optional[TripRequest] = None   # set when status == "ready"
    partial: Optional[ParsedIntake] = None  # what we know so far
    missing: List[str] = Field(default_factory=list)
