import pytest
from pydantic import ValidationError
from app.schemas.trip import (
    TripRequest, BudgetLine, Budget, Source, CostKind, BudgetCategory,
)


def test_valid_request():
    r = TripRequest(destination="Paris", num_days=3, budget=1000)
    assert r.travelers == 1 and r.currency == "USD"


def test_bad_request_rejected():
    with pytest.raises(ValidationError):
        TripRequest(destination="Paris", num_days=0, budget=1000)
    with pytest.raises(ValidationError):
        TripRequest(destination="Paris", num_days=3, budget=-5)


def test_sourced_line_needs_source():
    with pytest.raises(ValidationError):
        BudgetLine(category=BudgetCategory.food, description="Meals",
                   amount=100, kind=CostKind.sourced)


def test_budget_total():
    lines = [
        BudgetLine(category=BudgetCategory.food, description="Meals", amount=100,
                   kind=CostKind.estimate),
        BudgetLine(category=BudgetCategory.transport, description="Metro", amount=50,
                   kind=CostKind.sourced, source=Source(title="Metro site")),
    ]
    b = Budget(lines=lines, user_budget=120)
    assert b.total == 150 and b.within_budget is False
