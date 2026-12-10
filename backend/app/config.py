import os
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
# "auto" = try Gemini first, fall back to Groq. Or force "gemini" / "groq".
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "auto").lower()
MAX_AGENT_ITERATIONS = int(os.getenv("MAX_AGENT_ITERATIONS", "3"))
REQUEST_TIMEOUT_SECONDS = int(os.getenv("REQUEST_TIMEOUT_SECONDS", "20"))
# Flow limits
MAX_BUDGET_LOOPS = int(os.getenv("MAX_BUDGET_LOOPS", "1"))     # extra tries if over budget
MAX_FLOW_SECONDS = int(os.getenv("MAX_FLOW_SECONDS", "900"))   # stop looping after this
# API / storage
DB_PATH = os.getenv("DB_PATH", "travel.db")
MAX_CONCURRENT_PLANS = int(os.getenv("MAX_CONCURRENT_PLANS", "2"))
# Login / signup
AUTH_SECRET = os.getenv("AUTH_SECRET", "")          # long random text; auto-created if empty
TOKEN_DAYS = int(os.getenv("TOKEN_DAYS", "7"))
# Speed: run independent web lookups at the same time, before the agents need them.
# Set PREFETCH_TOOLS=0 to go back to the agents doing every lookup one by one.
PREFETCH = os.getenv("PREFETCH_TOOLS", "1") == "1"
