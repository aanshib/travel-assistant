# Tripledger

### AI Travel Planning and Budget Assistant

*Type one sentence. Get a day-by-day itinerary and a budget where every price says whether it is **sourced** or an **estimate**.*

**[Live demo]((https://travel-assistant-7j70.onrender.com/))** · Neural Networks and Deep Learning Lab · Mini project #26 (agentic AI)

> Note: The demo runs on a free server that sleeps after 15 minutes idle, so the first load can take about a minute.

---

## What it does

> *"3 days in Goa for 2 people under 30000 INR, we like beaches and seafood"*

1. **Intake agent** understands your message and asks if something is missing.
2. **Research agent** collects attractions, weather, safety notes and tips.
3. **Itinerary agent** builds the days to match your pace (relaxed, moderate or packed).
4. **Budget agent** finds prices. Plain Python code then does the maths and checks the sources.
5. **You approve** the plan or ask for a change, such as "make it cheaper".

## The key idea

> **The LLM only reads, searches and suggests. Code does the checking and the arithmetic.**

| Problem with LLMs | What we do about it |
|---|---|
| They invent details | **Grounding:** days, travellers, budget and currency must appear in the user's own text |
| They break rules | **Validation:** the itinerary is checked in code (days, activities per day, no repeats) and retried with feedback |
| They make up prices | **Source check:** a price stays *Sourced* only if the URL and the number appear in a search result the agent really saw, otherwise it becomes *Estimate* |
| They are bad at maths | **Code does the sums:** unit price x quantity, currency conversion (ECB rates), 10% buffer, total |
| They can be wrong | **Human in the loop:** nothing is final until the user approves |

## Architecture

```
Browser (React + Vite)
   |  JSON over HTTP (/api/...)
   v
FastAPI backend (Uvicorn)  --->  SQLite (users, plans)
   |
   v
CrewAI Flow:  research -> itinerary (+ code checks) -> budget (+ code maths) -> human approval
   |                          |
   |                          +--> LLMs: Gemini (main), Groq (fallback)
   +--> Tools: web search, Wikivoyage, weather, currency rates
```

**How one request flows**

1. `POST /api/parse` turns the sentence into a structured request.
2. `POST /api/plan` saves the plan as *running*, starts the work in the background and answers at once with an id (HTTP 202).
3. The CrewAI Flow runs the agents and saves progress lines to the database.
4. The browser polls `GET /api/plan/{id}` until the plan is ready.
5. `POST /api/plan/{id}/approve` or `/revise` finishes or repeats the itinerary and budget steps.

In production one server serves both the API (under `/api`) and the built website.

## Tech stack

| Part | Technology |
|---|---|
| Agents and workflow | CrewAI (agents, tasks, flows), Pydantic structured output |
| LLMs | Google Gemini (flash-lite), Groq (`openai/gpt-oss-20b`) as automatic fallback |
| Backend | Python 3.10, FastAPI, Uvicorn |
| Database | SQLite (built-in `sqlite3`) |
| Auth | Salted PBKDF2-SHA256 hashes, HMAC-signed expiring tokens, login throttling |
| Frontend | React 18, Vite 5, hash routing |
| Data sources | DuckDuckGo, Wikivoyage, Open-Meteo, Frankfurter (ECB) |
| Hosting | Render (free web service) |

### Project structure

```
travel-assistant/
├── backend/
│   ├── server.py              production entry: API at /api + built website at /
│   ├── app/
│   │   ├── main.py            all HTTP endpoints, background jobs, concurrency limit
│   │   ├── config.py          settings from environment variables
│   │   ├── llm.py             Gemini / Groq setup and automatic fallback
│   │   ├── auth.py            password hashing, tokens, login throttling
│   │   ├── agents/            intake, research, itinerary, budget agents (+ tools, prefetch)
│   │   ├── flows/trip_flow.py CrewAI Flow, retries, approve and revise
│   │   ├── tools/             search, weather, geocoding, distance, currency, Wikivoyage
│   │   ├── schemas/           Pydantic data models
│   │   └── db/store.py        SQLite storage
│   ├── tests/                 pytest tests
│   ├── evaluation/            baseline vs agent evaluation scripts
│   └── run_*.py               try a single agent from the terminal
├── frontend/                  React app (src/api.js is the only file that calls the backend)
├── start.bat                  starts backend and frontend together on Windows
└── README.md
```

## Run it locally (Windows)

**You need:** Python 3.10, Node.js (LTS) and a free API key from [Google AI Studio](https://aistudio.google.com/) and/or [Groq](https://console.groq.com/).

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env      # then edit .env and add your keys
cd ..
start.bat                   # starts backend and frontend together
```

Open **http://localhost:5173**.

**Run the parts separately**

```powershell
# backend (from the backend folder, venv active)
uvicorn app.main:app --reload          # http://127.0.0.1:8000  (API docs at /docs)

# frontend (from the frontend folder)
npm install
npm run dev                            # http://localhost:5173
```

### Environment variables

| Name | Meaning |
|---|---|
| `GEMINI_API_KEY`, `GROQ_API_KEY` | LLM keys (at least one is needed) |
| `GEMINI_MODEL`, `GROQ_MODEL` | Model names, e.g. `gemini-3.5-flash-lite` and `openai/gpt-oss-20b` |
| `LLM_PROVIDER` | `auto` (Gemini first, Groq as backup), `gemini` or `groq` |
| `AUTH_SECRET` | Long random text for signing login tokens (auto-created locally if empty) |
| `DEMO_EMAIL`, `DEMO_PASSWORD`, `DEMO_NAME` | Optional: creates a demo account at server start |
| `MAX_AGENT_ITERATIONS`, `MAX_BUDGET_LOOPS`, `MAX_CONCURRENT_PLANS`, `TOKEN_DAYS`, `PREFETCH_TOOLS` | Optional tuning, see `backend/app/config.py` |

Never commit `.env`, `.auth_secret` or `travel.db`. They are in `.gitignore`.

## Deployment (Render)

One free Render web service serves both the website and the API.

| Setting | Value |
|---|---|
| Build command | `pip install -r backend/requirements.txt` |
| Start command | `cd backend && uvicorn server:root --host 0.0.0.0 --port $PORT` |
| Environment | the variables above, plus `PYTHON_VERSION=3.10.13` |

The built website (`frontend/dist`) is committed so the server can serve it. After changing the frontend, run `npm run build` in `frontend` and commit it again with `git add -f frontend/dist`.

> Vercel and Netlify were not used for the backend: plans take minutes, work continues after the response, and the app needs a writable disk, while those platforms run short serverless functions.

## Testing

```powershell
cd backend
python -m pytest tests -q
```

98 tests are collected. **91 run offline** and 7 (`test_tools.py`) need the internet. Real AI calls are replaced by fakes, and each test uses a temporary database.

| File | Covers |
|---|---|
| `test_schemas.py` | data models and validation |
| `test_intake.py` | understanding the message, missing info, off-topic, currency, budget grounding |
| `test_itinerary.py` | itinerary checks, retry on temporary LLM errors |
| `test_verify.py` | source verification of prices |
| `test_auth.py` | hashing, tokens, signup, login, lockout |
| `test_api.py` | full plan lifecycle through the API |
| `test_server.py` | website and API served together, demo account |
| `test_prefetch.py` | parallel lookups |
| `test_evaluation.py` | evaluation scripts |
| `test_tools.py` | real outside APIs (internet needed) |

## Evaluation

Three setups were compared on the same 20 test trips (`backend/evaluation/`):

- **baseline:** one LLM call, no tools
- **agent_v1:** the first version of the agent system
- **agent_v2:** the final agent system (validation with retries, grounding, budget fixes, retry and Groq fallback)

| Measure | baseline | agent_v1 | agent_v2 |
|---|---|---|---|
| Average budget error vs reference trip costs (lower is better, 4 trips) | 44.3% | 29.1% | 38.7% |

- The intake agent handled **19 of 20** test messages correctly.
- Reference totals come from budgetyourtrip.com daily averages for Chennai, Goa, Mumbai and Tokyo, so this is an indication, not proof.
- The agent systems also label sourced versus estimated prices and check their own output. The baseline cannot.

```powershell
python -m evaluation.run_eval --config baseline
python -m evaluation.run_eval --config agent --sleep 10
python -m evaluation.run_intake_eval
python -m evaluation.summarize          # writes the report
```

## Limitations

- Only a minority of price lines (roughly a quarter) end up **Sourced**. The rest are estimates, because free web search often returns no clear price.
- Estimates can be roughly 30 to 45% away from published daily averages.
- Meal lines are generic (for example "Meals (10 x 600 INR)"), not named restaurants.
- Web search results vary, so two runs of the same request can differ.
- Flights are not included.
- A plan takes a few minutes on free LLM tiers, which can also be overloaded (the Groq fallback helps).
- Evaluation used only 20 trips and 4 reference totals.
- On the free host the SQLite file is wiped on restart, so accounts and plans are lost (the demo account is recreated). A hosted database such as PostgreSQL would fix this.
- Many pages of the website (destinations, stories, inspiration) use sample content that lives only in the frontend. The working features are signup and login, the planner, plan view with approve and revise, and My trips.


Both members understand and can explain the whole project.

## Use of AI assistance

An AI assistant (Claude) was used while developing this project for code, debugging, evaluation scripts and documentation. The team reviewed, tested and can explain the submitted code. The travel plans themselves are generated at run time by Gemini or Groq through CrewAI agents.

## Credits

DuckDuckGo search, Wikivoyage, Open-Meteo and Frankfurter (ECB exchange rates). Website photos are hotlinked from Unsplash.
