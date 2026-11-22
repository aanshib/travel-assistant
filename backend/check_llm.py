"""Run once: python check_llm.py  -> proves CrewAI + Gemini work together."""
from crewai import Agent, Task, Crew
from app.llm import get_llm

llm = get_llm()

agent = Agent(
    role="Travel Helper",
    goal="Answer travel questions briefly and correctly",
    backstory="You are a concise travel expert.",
    llm=llm,
    max_iter=2,
    verbose=True,
)

task = Task(
    description="Name 3 famous attractions in Paris, one line each.",
    expected_output="A list of 3 attractions with one line each.",
    agent=agent,
)

crew = Crew(agents=[agent], tasks=[task], verbose=True)
print("\n=== RESULT ===")
print(crew.kickoff())
