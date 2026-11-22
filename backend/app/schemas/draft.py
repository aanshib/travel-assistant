"""What the Budget Agent returns. The agent gives unit prices and quantities;
CODE does the multiplication, currency conversion and totals."""
from typing import List, Optional
from pydantic import BaseModel, Field, model_validator

from app.schemas.trip import BudgetCategory, CostKind, Source


class DraftLine(BaseModel):
    category: BudgetCategory
    description: str
    unit_cost: float = Field(..., ge=0)
    quantity: float = Field(..., gt=0)
    currency: str = Field(..., min_length=3, max_length=3)  # currency of unit_cost
    kind: CostKind
    source: Optional[Source] = None

    @model_validator(mode="after")
    def sourced_needs_source(self):
        if self.kind == CostKind.sourced and self.source is None:
            raise ValueError("A 'sourced' line must include a source")
        return self


class DraftBudget(BaseModel):
    lines: List[DraftLine]
