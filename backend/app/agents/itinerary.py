from crewai import Agent, Task, Crew, Process

from app import config
from app.llm import get_llm
from app.schemas.trip import TripRequest, DestinationBrief, Itinerary
from app.agents.crew_tools import distance_tool

ACTIVITIES_PER_DAY = {"relaxed": "2-3", "moderate": "3-4", "packed": "5-6"}


def build_itinerary_agent(llm) -> Agent:
    return Agent(
        role="Itinerary Planner",
        goal="Build a realistic day-by-day travel plan that fits the traveler's pace and interests",
        backstory=(
            "You are an experienced trip planner. You group nearby places on the same "
            "day, avoid long travel between stops, and never invent places."
        ),
        tools=[distance_tool],
        llm=llm,
        max_iter=config.MAX_AGENT_ITERATIONS + 3,
        allow_delegation=False,
        verbose=True,
    )


def build_itinerary_task(agent: Agent, req: TripRequest, brief: DestinationBrief,
                         feedback: str = "") -> Task:
    per_day = ACTIVITIES_PER_DAY[req.pace.value]
    extra = f"\nIMPORTANT revision request to follow: {feedback}\n" if feedback else ""
    return Task(
        description=(
            f"Create a {req.num_days}-day itinerary for {req.destination} "
            f"({req.travelers} traveler(s), pace: {req.pace.value}, "
            f"interests: {', '.join(req.interests) or 'general'}).\n"
            f"Use ONLY places from this research brief:\n{brief.model_dump_json(indent=1)}\n"
            f"{extra}"
            "Rules:\n"
            f"- Produce exactly {req.num_days} days, numbered 1..{req.num_days}.\n"
            f"- {per_day} activities per day, each with a time like 'Morning', "
            "'Lunch', 'Afternoon', 'Evening' or a clock time.\n"
            "- Group places that are close together on the same day. Use the "
            "distance_between_places tool when unsure whether two places are near.\n"
            "- You MUST call distance_between_places at least twice to check that stops "
            "on the same day are close (under ~5 km). Re-order days if they are not.\n"
            "- Use each place only ONCE in the whole trip. No filler like 'evening stroll'.\n"
            "- Meals: name a specific restaurant, market or dish only if it appears in the "
            "brief; otherwise write 'Lunch in <area of that day>' and do not invent a name.\n"
            "- Read the brief's weather_note: put indoor activities (museums) on cold or "
            "rainy days and outdoor ones on the best days.\n"
            "- Do NOT invent places not found in the brief. Do NOT put prices: "
            "set estimated_cost to 0 (a separate budget agent will estimate costs)."
        ),
        expected_output=f"An itinerary with exactly {req.num_days} day plans.",
        agent=agent,
        output_pydantic=Itinerary,
    )


def run_itinerary(req: TripRequest, brief: DestinationBrief, feedback: str = "") -> Itinerary:
    llm = get_llm()
    agent = build_itinerary_agent(llm)
    task = build_itinerary_task(agent, req, brief, feedback)
    crew = Crew(agents=[agent], tasks=[task], process=Process.sequential, verbose=True)
    result = crew.kickoff()
    it = result.pydantic
    if it is None:
        raise RuntimeError("Itinerary agent did not return a valid itinerary")
    if len(it.days) != req.num_days:
        raise RuntimeError(
            f"Itinerary has {len(it.days)} days but {req.num_days} were requested"
        )
    names = [a.name.lower().strip() for d in it.days for a in d.activities]
    dupes = {n for n in names if names.count(n) > 1}
    if dupes:
        print(f"[warning] repeated activities in itinerary: {sorted(dupes)}")
    return it
