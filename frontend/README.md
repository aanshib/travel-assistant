# Tripledger frontend (React + Vite)

A travel discovery and planning site: destination guides, travel stories, things to do, curated
trips and an AI trip planner with sourced-vs-estimated budgets.

## Run it (two terminals)

Terminal 1, backend (from `backend`, venv active):

    uvicorn app.main:app --reload

Terminal 2, frontend (from this folder):

    npm install        (first time only)
    npm run dev

Open http://localhost:5173

The browser calls `/api/...`; Vite forwards that to http://127.0.0.1:8000 (see `vite.config.js`).
To point at another backend: set `BACKEND_URL` (dev) or `VITE_API_URL` (production build).

    npm run build          production build
    npm run check:images   test every photo URL (needs internet)

## Routes (hash-based, e.g. `http://localhost:5173/#/destinations/bali`)

Public: `/` home, `/destinations`, `/destinations/:slug`, `/stories`, `/stories/:slug`, `/things-to-do`,
`/things-to-do/:slug`, `/inspiration`, `/inspiration/:slug`, `/itineraries`, `/itineraries/:slug`,
`/saved`, `/search?q=`, `/about`, `/tips`, `/contact`, `/login`, `/signup`

Needs an account: `/planner` (AI trip planner), `/plan/:id` (plan, budget, approve or revise),
`/trips` (My trips), `/profile`

## Folder structure

    src/
      api.js, format.js          unchanged: backend calls and formatters
      route.js                   hash router helpers
      context/                   AuthContext (token/session), SavedContext (localStorage wishlist)
      data/                      destinations, activities, stories, itineraries, collections, images
      components/                Header, Footer, cards, search box, original budget/itinerary views
      pages/                     one file per page
      utils/, hooks/             small helpers

## What is real and what is not

- Backend-connected: signup, login, session restore, `/parse`, creating plans, plan polling,
  approve, revise, My trips.
- Frontend-only: all guide, story, activity, itinerary and collection content (sample data in
  `src/data`), search (over that data), saved places (browser localStorage, not synced), the newsletter
  form (stores the address in this browser only) and the contact form (opens your email app).
- Daily budgets on destination guides are rough editorial guides, not live prices. Only the planner
  produces sourced prices.

## Photos

Photos are Unsplash images referenced by ID in `src/data/images.js`. If one fails to load, the site shows
a tinted placeholder instead of a broken image. Run `npm run check:images` and swap any failing ID.
