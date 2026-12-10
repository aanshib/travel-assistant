from crewai import Agent, Task, Crew, Process

from app import config
from app.llm import get_llm
from app.schemas.trip import TripRequest, DestinationBrief
from app.agents.crew_tools import (
    search_web_tool, destination_guide_tool, weather_tool,
)
from app.agents import prefetch


def build_research_agent(llm, with_lookup_tools: bool = True) -> Agent:
    return Agent(
        role="Destination Research Specialist",
        goal="Collect accurate, sourced travel information about a destination",
        backstory=(
            "You are a careful travel researcher. You only state facts you found "
            "with your tools, and you always record where each fact came from."
        ),
        tools=([destination_guide_tool, search_web_tool, weather_tool] if with_lookup_tools
               else [search_web_tool]),
        llm=llm,
        max_iter=config.MAX_AGENT_ITERATIONS + 3,
        allow_delegation=False,
        verbose=True,
    )


def min_places(num_days: int) -> int:
    """How many distinct places the brief should contain for a trip this long."""
    return min(24, max(8, 3 * num_days))


def build_research_task(agent: Agent, req: TripRequest, context: dict = None) -> Task:
    need = min_places(req.num_days)
    interests = ", ".join(req.interests) if req.interests else "general sightseeing"
    return Task(
        description=(
            f"Research the destination '{req.destination}' for a {req.num_days}-day trip "
            f"for {req.travelers} traveler(s). Interests: {interests}.\n"
            + (
                "Steps:\n"
                "1. The travel guide, the weather forecast and a safety/best-season search were "
                "ALREADY fetched for you (see 'Already gathered' below). Do NOT look them up again.\n"
                "2. Use search_web ONE search PER INTEREST (e.g. 'best food and restaurants in "
                "<place>', 'best museums in <place>') to find specific named places.\n"
                if context else
                "Steps:\n"
                "1. Use get_destination_guide to read the travel guide.\n"
                "2. Use get_weather_forecast for current weather.\n"
                "3. Use search_web once for best season / safety, and then ONE search PER "
                "INTEREST (e.g. 'best food and restaurants in <place>', 'best museums in "
                "<place>') to find specific named places.\n"
            ) +
            "Rules:\n"
            "- Attractions and tips MUST match the traveler's interests (e.g. food and "
            "museums): pick specific named places/dishes from the guide's See/Eat/Do sections.\n"
            f"- The brief must list AT LEAST {need} different named places (the trip is "
            f"{req.num_days} days long and each day needs several). Take them from the guide's "
            "See/Do/Eat sections and from searches; spread across the interests.\n"
            "- List each place ONCE (never both 'Louvre' and 'Musee du Louvre').\n"
            "- Only use facts from tool results. Do NOT invent facts or URLs. If the tools "
            "gave no safety information, write 'No safety information found in sources'.\n"
            "- For the weather source use title 'Open-Meteo Forecast API' with url "
            "'https://open-meteo.com'.\n"
            "- Every source you list must be a real title/URL returned by a tool.\n"
            "- If a tool returns an error, say so in the summary and continue."
            + (f"\n\nAlready gathered (real tool results; cite their titles/URLs as sources):\n"
               f"{prefetch.context_for_prompt(context)}" if context else "")
        ),
        expected_output=(
            f"A destination brief with: summary, best season, at least {need} attractions matching "
            "the interests, local tips, safety notes, a weather note, and sources."
        ),
        agent=agent,
        output_pydantic=DestinationBrief,
    )


def dedupe_places(places):
    """Remove duplicates like 'Louvre' / 'Musee du Louvre' (code, not LLM)."""
    import unicodedata

    def norm(x):
        x = unicodedata.normalize("NFKD", x).encode("ascii", "ignore").decode().lower()
        for w in ("musee du ", "musee d'", "the ", "basilique du ", "basilique de "):
            x = x.replace(w, "")
        return x.strip()

    kept, keys = [], []
    for p in places:
        k = norm(p)
        if any(k in o or o in k for o in keys):
            continue
        kept.append(p)
        keys.append(k)
    return kept


def run_research(req: TripRequest) -> DestinationBrief:
    llm = get_llm()
    context = prefetch.fetch_research_context(req)     # None when PREFETCH_TOOLS=0
    agent = build_research_agent(llm, with_lookup_tools=context is None)
    task = build_research_task(agent, req, context)
    crew = Crew(agents=[agent], tasks=[task], process=Process.sequential, verbose=True)
    result = crew.kickoff()
    if result.pydantic is None:
        raise RuntimeError("Research agent did not return a valid brief")
    brief = result.pydantic
    brief.attractions = dedupe_places(brief.attractions)
    return brief
