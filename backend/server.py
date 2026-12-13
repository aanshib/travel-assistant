"""Production entry point: ONE process serves the API (under /api) and the built website.

    uvicorn server:root --host 0.0.0.0 --port 7860

The website calls /api/... (same address), so no CORS setup is needed.
Local development still uses `uvicorn app.main:app` + `npm run dev` as before.
"""
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app import auth
from app.db import store
from app.main import app as api

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_DIST = os.path.join(HERE, "..", "frontend", "dist")


def ensure_demo_user() -> bool:
    """The free host wipes the database on every restart, so a demo account can be
    re-created automatically: set DEMO_EMAIL and DEMO_PASSWORD (8+ characters)."""
    email = os.getenv("DEMO_EMAIL", "").strip()
    password = os.getenv("DEMO_PASSWORD", "")
    if not email or not password:
        return False
    name = os.getenv("DEMO_NAME", "Demo Traveller")
    if auth.check_signup_fields(name, email, password):
        print("[server] DEMO_EMAIL / DEMO_PASSWORD are not valid, demo account skipped")
        return False
    if store.get_user_by_email(email):
        return False
    return store.create_user(name, email, auth.hash_password(password)) is not None


@asynccontextmanager
async def lifespan(_app: FastAPI):
    store.init_db()          # a mounted sub-app does not run its own startup, so do it here
    ensure_demo_user()
    yield


def create_root(dist_dir: str = None) -> FastAPI:
    dist_dir = dist_dir or os.getenv("FRONTEND_DIST") or DEFAULT_DIST
    root = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
    root.mount("/api", api)
    if os.path.isdir(dist_dir):
        root.mount("/", StaticFiles(directory=dist_dir, html=True), name="website")
    else:
        print(f"[server] website folder not found ({dist_dir}): only the API is served")
    return root


root = create_root()