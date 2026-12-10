import math
import re
from urllib.parse import urlparse

from crewai import Agent, Task, Crew, Process

from app import config
from app.llm import get_llm
from app.schemas.trip import (
    TripRequest, DestinationBrief, Itinerary, Budget, BudgetLine,
    BudgetCategory, CostKind,
)
from app.schemas.draft import DraftBudget
from app.agents.crew_tools import search_web_tool, make_search_tool
from app.agents import prefetch
from app.tools.currency import convert_currency
from app.agents.intake import SUPPORTED_CURRENCIES

BUFFER_PERCENT = 0.10


def build_budget_agent(llm, search_tool=None) -> Agent:
    return Agent(
        role="Travel Budget Analyst",
        goal="Estimate trip costs honestly, marking what is sourced and what is a guess",
        backstory=(
            "You are a careful travel budget analyst. You look up real prices with "
            "your search tool. If you cannot find a price in the search results, you "
            "give a clearly labelled estimate. You never pretend a guess is a fact."
        ),
        tools=[search_tool or search_web_tool],
        llm=llm,
        max_iter=config.MAX_AGENT_ITERATIONS + 5,
        allow_delegation=False,
        verbose=True,
    )


def _itinerary_text(it: Itinerary) -> str:
    return "\n".join(
        f"Day {d.day}: " + "; ".join(a.name for a in d.activities) for d in it.days
    )


def build_budget_task(agent: Agent, req: TripRequest, brief: DestinationBrief,
                      itinerary: Itinerary, feedback: str = "", prices: list = None) -> Task:
    nights = max(0, req.num_days - 1)
    rooms = math.ceil(req.travelers / 2)
    person_days = req.travelers * req.num_days
    per_person_day = req.budget / person_days
    return Task(
        description=(
            f"Estimate the cost of this trip to {req.destination}. The traveler's total "
            f"budget is {req.budget:g} {req.currency} "
            f"(about {per_person_day:.0f} {req.currency} per person per day).\n"
            f"Itinerary:\n{_itinerary_text(itinerary)}\n\n"
            "Make these lines. Give UNIT prices; do not multiply or add anything yourself:\n"
            + (f"1. accommodation: price per room per night, quantity = {nights * rooms} "
               f"({nights} nights x {rooms} room(s)). Choose a class (hostel / budget / "
               "mid-range) that fits the budget per day above.\n"
               if nights > 0 else
               "1. NO accommodation line: this is a day trip with no overnight stay.\n")
            +
            f"2. food: price per person per day, quantity = {person_days}.\n"
            f"3. transport: local transport price per person per day, quantity = {person_days}.\n"
            f"4. activities: one line per attraction with a paid entry in the itinerary "
            f"(museums, towers...), quantity = {req.travelers}. Skip free ones.\n\n"
            "How to work:\n"
            + (
                "- Real price searches for the accommodation, food and transport lines are "
                "ALREADY below ('Search results already gathered'). Use them first. You may "
                "call search_web at most 2 more times, for example for entry fees of paid "
                "attractions.\n"
                if prices else
                "- Use search_web (at most 6 searches) to find real prices, e.g. "
                f"'average hotel price per night {req.destination}', "
                f"'cost of meals per day {req.destination}', "
                f"'{req.destination} public transport day ticket price'.\n"
            ) +
            "- kind='sourced' ONLY if the number comes from a search result you actually "
            "saw; then you MUST fill source with that result's real title and URL, and "
            "unit_cost MUST be a number written in that result's title or snippet, in "
            "the same currency (copy it exactly). The system checks this and will "
            "relabel unverifiable lines as estimates.\n"
            "- Otherwise kind='estimate' and source=null. Do not invent sources.\n"
            "- 'currency' is the currency of unit_cost (e.g. EUR for Paris). Do not convert.\n"
            "- Do NOT add a buffer or contingency line; the system adds it."
            + (f"\n- IMPORTANT: {feedback}" if feedback else "")
            + (f"\n\nSearch results already gathered (real search output; you may cite "
               f"them as sources):\n{prefetch.prices_for_prompt(prices)}" if prices else "")
        ),
        expected_output="A list of cost lines with unit_cost, quantity, currency, kind and source.",
        agent=agent,
        output_pydantic=DraftBudget,
    )


def _norm_url(u) -> str:
    if not u:
        return ""
    p = urlparse(u.strip().lower())
    return (p.netloc.replace("www.", "") + p.path).rstrip("/")


# Symbols/words that signal which currency a price is written in.
_DOLLARS = {"USD", "AUD", "CAD", "SGD", "NZD", "HKD", "MXN"}
SYMBOL_CURRENCIES = {"₹": {"INR"}, "$": _DOLLARS, "€": {"EUR"}, "£": {"GBP"},
                     "¥": {"JPY", "CNY"}}
WORD_CURRENCIES = {
    "rs": {"INR"}, "rupee": {"INR"}, "rupees": {"INR"},
    "dollar": _DOLLARS, "dollars": _DOLLARS,
    "euro": {"EUR"}, "euros": {"EUR"}, "pound": {"GBP"}, "pounds": {"GBP"},
    "yen": {"JPY"}, "yuan": {"CNY"}, "rmb": {"CNY"}, "baht": {"THB"},
}


def _currencies_near(text: str, start: int, end: int) -> set:
    """Which currencies are written right next to the number at text[start:end]?"""
    window = text[max(0, start - 8):start] + " " + text[end:end + 8]
    found = set()
    for sym, cs in SYMBOL_CURRENCIES.items():
        if sym in window:
            found |= cs
    for w in re.findall(r"[a-z]+", window.lower()):
        found |= WORD_CURRENCIES.get(w, set())
    # ISO codes only when written in capitals (so the word "try" is not read as TRY)
    for code in re.findall(r"\b[A-Z]{3}\b", window):
        if code in SUPPORTED_CURRENCIES:
            found.add(code)
    return found


def _price_matches(text: str, unit_cost: float, currency: str):
    """Is `unit_cost` written in `text` in the right currency?
    Returns (matched, currency_conflict).
    - number found next to a matching currency marker -> matched
    - number found with NO currency marker nearby     -> matched (ambiguous, accepted)
    - number found only next to a DIFFERENT currency   -> not matched, conflict=True"""
    tol = max(0.5, unit_cost * 0.01)
    conflict = False
    for m in re.finditer(r"\d[\d,]*(?:\.\d+)?", text or ""):
        try:
            n = float(m.group().replace(",", ""))
        except ValueError:
            continue
        if abs(n - unit_cost) > tol:
            continue
        near = _currencies_near(text, m.start(), m.end())
        if not near or currency in near:
            return True, False
        conflict = True
    return False, conflict


def verify_sources(draft: DraftBudget, seen_results: list):
    """A 'sourced' line is kept ONLY if (1) its URL was really in the search results
    the agent saw and (2) its unit price appears in that result's title/snippet,
    not written in a conflicting currency.
    Otherwise it is relabelled 'estimate'. Returns (new_draft, warnings)."""
    by_url = {}
    for r in seen_results:
        by_url.setdefault(_norm_url(r.get("url")), []).append(r)

    new_lines, warnings = [], []
    for line in draft.lines:
        if line.kind != CostKind.sourced:
            new_lines.append(line)
            continue
        hits = by_url.get(_norm_url(line.source.url if line.source else None), [])
        if not hits:
            reason = "the cited page was not among the search results"
        else:
            text = " ".join(f"{h.get('title') or ''} {h.get('snippet') or ''}" for h in hits)
            cur = line.currency.upper()
            ok, conflict = _price_matches(text, line.unit_cost, cur)
            if ok:
                new_lines.append(line)
                continue
            if conflict:
                reason = (f"the number {line.unit_cost:g} appears in the cited page but "
                          f"in a different currency than {cur}")
            else:
                reason = f"the price {line.unit_cost:g} was not found in the cited page's text"
        warnings.append(
            f"'{line.description}' was labelled sourced but {reason}, "
            "so it is shown as an estimate."
        )
        new_lines.append(line.model_copy(update={"kind": CostKind.estimate, "source": None}))
    return DraftBudget(lines=new_lines), warnings


def finalize_budget(draft: DraftBudget, req: TripRequest, seen_results=None) -> Budget:
    """Do all the maths in code: verify sources, multiply, convert currency, add buffer."""
    warnings = []
    if seen_results is not None:
        draft, warnings = verify_sources(draft, seen_results)
    lines = []
    for d in draft.lines:
        if d.category == BudgetCategory.buffer:
            continue  # the system adds its own buffer
        amount = d.unit_cost * d.quantity
        cur = d.currency.upper()
        if cur != req.currency.upper():
            conv = convert_currency(amount, cur, req.currency)
            if "error" in conv:
                raise RuntimeError(f"Could not convert {cur} to {req.currency}: {conv['error']}")
            amount = conv["converted"]
        lines.append(BudgetLine(
            category=d.category,
            description=f"{d.description} ({d.quantity:g} x {d.unit_cost:g} {cur})",
            amount=round(amount, 2),
            currency=req.currency.upper(),
            kind=d.kind,
            source=d.source,
        ))
    subtotal = sum(l.amount for l in lines)
    lines.append(BudgetLine(
        category=BudgetCategory.buffer,
        description=f"{int(BUFFER_PERCENT * 100)}% contingency buffer",
        amount=round(subtotal * BUFFER_PERCENT, 2),
        currency=req.currency.upper(),
        kind=CostKind.estimate,
    ))
    return Budget(lines=lines, user_budget=req.budget, currency=req.currency.upper(),
                  warnings=warnings)


def run_budget(req: TripRequest, brief: DestinationBrief, itinerary: Itinerary,
               feedback: str = "", prices: list = None) -> Budget:
    llm = get_llm()
    seen_results: list = []
    prefetch.prices_to_sink(prices, seen_results)
    agent = build_budget_agent(llm, make_search_tool(seen_results))
    task = build_budget_task(agent, req, brief, itinerary, feedback, prices)
    crew = Crew(agents=[agent], tasks=[task], process=Process.sequential, verbose=True)
    result = crew.kickoff()
    if result.pydantic is None:
        raise RuntimeError("Budget agent did not return valid cost lines")
    return finalize_budget(result.pydantic, req, seen_results)
