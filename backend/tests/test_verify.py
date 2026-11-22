from unittest.mock import patch

import app.agents.budget as b
import app.agents.crew_tools as ct
from app.schemas.draft import DraftBudget, DraftLine
from app.schemas.trip import Source, TripRequest

SEEN = [
    {"title": "Budget Hotels in Chennai from ₹1097/ night - EaseMyTrip",
     "url": "https://www.easemytrip.com/hotels/budget-hotels-in-chennai/",
     "snippet": "Book budget hotels in Chennai."},
    {"title": "Chennai Travel Cost", "url": "https://www.budgetyourtrip.com/india/chennai",
     "snippet": "Food costs on average ₹1,926 per person per day."},
]


def line(cost, url, kind="sourced", cat="accommodation"):
    return DraftLine(category=cat, description="d", unit_cost=cost, quantity=1, currency="INR",
                     kind=kind, source=Source(title="t", url=url) if kind == "sourced" else None)


def test_number_in_snippet_kept():
    d, w = b.verify_sources(DraftBudget(lines=[line(1097, "https://easemytrip.com/hotels/budget-hotels-in-chennai")]), SEEN)
    assert d.lines[0].kind.value == "sourced" and w == []


def test_comma_number_matches():
    d, w = b.verify_sources(DraftBudget(lines=[line(1926, "https://www.budgetyourtrip.com/india/chennai/", cat="food")]), SEEN)
    assert d.lines[0].kind.value == "sourced" and w == []


def test_wrong_number_downgraded():
    # the exact case from our real run: source says 1097, agent used 1500
    d, w = b.verify_sources(DraftBudget(lines=[line(1500, "https://www.easemytrip.com/hotels/budget-hotels-in-chennai/")]), SEEN)
    assert d.lines[0].kind.value == "estimate" and d.lines[0].source is None
    assert len(w) == 1 and "not found" in w[0]


def test_unseen_url_downgraded():
    d, w = b.verify_sources(DraftBudget(lines=[line(1097, "https://made-up-site.com/prices")]), SEEN)
    assert d.lines[0].kind.value == "estimate"
    assert "not among the search results" in w[0]


def test_estimates_untouched_and_no_results_downgrades_all():
    est = line(100, None, kind="estimate")
    d, w = b.verify_sources(DraftBudget(lines=[est]), SEEN)
    assert d.lines[0].kind.value == "estimate" and w == []
    d, w = b.verify_sources(DraftBudget(lines=[line(1097, "https://www.easemytrip.com/x")]), [])
    assert d.lines[0].kind.value == "estimate" and len(w) == 1


def test_finalize_integration():
    req = TripRequest(destination="Chennai", num_days=3, travelers=2, budget=40000, currency="INR")
    draft = DraftBudget(lines=[
        line(1500, "https://www.easemytrip.com/hotels/budget-hotels-in-chennai/"),
        line(1926, "https://www.budgetyourtrip.com/india/chennai", cat="food"),
    ])
    bud = b.finalize_budget(draft, req, SEEN)
    kinds = [l.kind.value for l in bud.lines]
    assert kinds == ["estimate", "sourced", "estimate"]  # hotel downgraded, food kept, buffer
    assert len(bud.warnings) == 1
    # without seen_results nothing is checked (old behaviour)
    assert b.finalize_budget(draft, req).warnings == []


def test_search_tool_records_results():
    sink = []
    fake = {"query": "q", "results": [{"title": "T", "url": "http://u", "snippet": "s"}], "source": "x"}
    with patch.object(ct, "web_search", lambda q, max_results=5: fake):
        tool = ct.make_search_tool(sink)
        out = tool.run(query="hotel prices")
    assert sink == fake["results"] and "http://u" in out


# ---------- currency checks ----------
def seen(snippet):
    return [{"title": "Prices", "url": "https://site.com/p", "snippet": snippet}]


def run_line(snippet, cost, cur):
    ln = DraftLine(category="activities", description="d", unit_cost=cost, quantity=1,
                   currency=cur, kind="sourced", source=Source(title="t", url="https://site.com/p"))
    d, w = b.verify_sources(DraftBudget(lines=[ln]), seen(snippet))
    return d.lines[0].kind.value, w


def test_currency_conflict_downgraded():
    kind, w = run_line("Tickets cost $35 per adult.", 35, "INR")
    assert kind == "estimate" and "different currency" in w[0]
    kind, w = run_line("Entry: USD 35", 35, "INR")
    assert kind == "estimate" and "different currency" in w[0]


def test_matching_currency_kept():
    assert run_line("Entry fee: €35", 35, "EUR")[0] == "sourced"
    assert run_line("Entry fee Rs. 20 for Indians", 20, "INR")[0] == "sourced"
    assert run_line("Price: 20 INR", 20, "INR")[0] == "sourced"
    assert run_line("Tickets from $35", 35, "AUD")[0] == "sourced"  # "$" fits several dollars


def test_no_marker_is_accepted_as_ambiguous():
    assert run_line("Entry fee 20 for adults", 20, "INR")[0] == "sourced"


def test_word_try_is_not_a_currency():
    assert run_line("try this 35", 35, "INR")[0] == "sourced"


def test_one_good_match_beats_one_conflict():
    assert run_line("Costs $35 abroad but ₹35 locally", 35, "INR")[0] == "sourced"
