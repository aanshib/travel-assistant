# Tripledger frontend (React + Vite)

## Run it (two terminals)

Terminal 1, backend (from `backend`, venv active):
    uvicorn app.main:app --reload

Terminal 2, frontend (from `frontend`):
    npm install        (first time only)
    npm run dev

Open http://localhost:5173

The browser calls `/api/...`; Vite forwards that to http://127.0.0.1:8000 (see `vite.config.js`).
To point at another backend: set `BACKEND_URL` (dev) or `VITE_API_URL` (production build).

## Pages
- Log in / Create account
- New trip: type a message, check the understood details, plan
- Plan: live progress, budget (Sourced vs Estimate), day-by-day plan, approve or ask for a change
- My trips: your earlier plans
