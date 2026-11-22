from app.agents.intake import resolve_intake, merge_intake
from app.schemas.intake import ParsedIntake


def test_ready():
    r = resolve_intake(ParsedIntake(destination="Goa", num_days=5, travelers=2,
                                    budget=30000, currency="inr", interests=["beaches"]))
    assert r.status == "ready"
    assert r.request.currency == "INR" and r.request.travelers == 2


def test_off_topic():
    assert resolve_intake(ParsedIntake(is_travel_request=False)).status == "off_topic"


def test_missing_fields_asked():
    r = resolve_intake(ParsedIntake(destination="Goa"))
    assert r.status == "needs_info"
    assert "number of days" in r.missing and "budget" in r.missing


def test_budget_without_currency_asks_currency():
    r = resolve_intake(ParsedIntake(destination="Goa", num_days=3, budget=20000))
    assert r.status == "needs_info" and any("currency" in m for m in r.missing)


def test_invalid_days_rejected_and_cleared():
    r = resolve_intake(ParsedIntake(destination="Goa", num_days=100, budget=500, currency="USD"))
    assert r.status == "needs_info"
    assert "between 1 and 30" in r.message
    assert r.partial.num_days is None


def test_unsupported_currency():
    r = resolve_intake(ParsedIntake(destination="Dubai", num_days=3, budget=500, currency="XYZ"))
    assert r.status == "needs_info" and r.partial.currency is None


def test_merge_follow_up():
    old = ParsedIntake(destination="Goa", interests=["beaches"])
    new = ParsedIntake(num_days=4, budget=20000, currency="INR", interests=["food"])
    m = merge_intake(old, new)
    assert m.destination == "Goa" and m.num_days == 4
    assert m.interests == ["beaches", "food"]
    assert resolve_intake(m).status == "ready"


def test_text_null_becomes_none():
    p = ParsedIntake(destination="Goa", origin="null", currency="None", pace="N/A",
                     interests=["Food", "null", " Beaches "])
    assert p.origin is None and p.currency is None and p.pace is None
    assert p.interests == ["food", "beaches"]


def test_destination_capitalised_and_origin_clean():
    r = resolve_intake(ParsedIntake(destination="mumbai", num_days=5, travelers=4,
                                    budget=50000, currency="INR", origin="null"))
    assert r.status == "ready"
    assert r.request.destination == "Mumbai" and r.request.origin is None


def test_invented_origin_removed():
    from app.agents.intake import ground_parsed
    p = ParsedIntake(destination="Manali", origin="delhi")
    assert ground_parsed(p, "plan a trip to manali for 5 days").origin is None
    assert ground_parsed(p, "trip from Delhi to Manali").origin == "delhi"


def test_origin_same_as_destination_removed():
    from app.agents.intake import ground_parsed
    p = ParsedIntake(destination="Chennai", origin="chennai")
    assert ground_parsed(p, "plan a trip to chennai for 5 days").origin is None


def test_invented_pace_removed_but_stated_pace_kept():
    from app.agents.intake import ground_parsed
    p = ParsedIntake(destination="Goa", pace="relaxed")
    assert ground_parsed(p, "trip to goa for 3 days").pace is None
    assert ground_parsed(p, "a relaxed trip to goa").pace == "relaxed"
    assert ground_parsed(p, "slow paced goa holiday").pace == "relaxed"
