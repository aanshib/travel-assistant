"""Tiny SQLite store: one row per trip plan (the plan is saved as JSON)."""
import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime
from typing import List, Optional

from app import config
from app.schemas.trip import TripPlan

_lock = threading.Lock()


@contextmanager
def _conn():
    c = sqlite3.connect(config.DB_PATH, timeout=10)
    try:
        yield c
        c.commit()
    finally:
        c.close()


def init_db():
    with _lock, _conn() as c:
        c.execute(
            "CREATE TABLE IF NOT EXISTS plans ("
            "id TEXT PRIMARY KEY, status TEXT, data TEXT NOT NULL, "
            "created_at TEXT, updated_at TEXT)"
        )


def _save(c, plan: TripPlan):
    now = datetime.utcnow().isoformat()
    c.execute(
        "INSERT INTO plans (id, status, data, created_at, updated_at) VALUES (?,?,?,?,?) "
        "ON CONFLICT(id) DO UPDATE SET status=excluded.status, data=excluded.data, "
        "updated_at=excluded.updated_at",
        (plan.id, plan.status.value, plan.model_dump_json(), plan.created_at.isoformat(), now),
    )


def save_plan(plan: TripPlan):
    with _lock, _conn() as c:
        _save(c, plan)


def get_plan(plan_id: str) -> Optional[TripPlan]:
    with _lock, _conn() as c:
        row = c.execute("SELECT data FROM plans WHERE id=?", (plan_id,)).fetchone()
    return TripPlan.model_validate_json(row[0]) if row else None


def append_log(plan_id: str, line: str):
    """Add one log line to a stored plan (used for live progress)."""
    with _lock, _conn() as c:
        row = c.execute("SELECT data FROM plans WHERE id=?", (plan_id,)).fetchone()
        if not row:
            return
        plan = TripPlan.model_validate_json(row[0])
        plan.log.append(line)
        _save(c, plan)


def list_plans(limit: int = 20) -> List[dict]:
    with _lock, _conn() as c:
        rows = c.execute(
            "SELECT id, status, data, created_at FROM plans ORDER BY created_at DESC LIMIT ?",
            (limit,),
        ).fetchall()
    out = []
    for pid, status, data, created in rows:
        req = TripPlan.model_validate_json(data).request
        out.append({"id": pid, "status": status, "destination": req.destination,
                    "num_days": req.num_days, "created_at": created})
    return out
