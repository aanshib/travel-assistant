"""Run the trip test set.
  python -m evaluation.run_eval --config baseline
  python -m evaluation.run_eval --config agent --sleep 10
Results are saved one file per case, so a run can be stopped and resumed."""
import argparse
import json
import os
import time

from app import config
from app.flows.trip_flow import run_trip_flow
from app.schemas.trip import TripRequest
from evaluation.baseline import run_baseline
from evaluation.metrics import compute_metrics

HERE = os.path.dirname(os.path.abspath(__file__))


def case_to_request(case: dict) -> TripRequest:
    return TripRequest(
        destination=case["destination"], num_days=case["num_days"],
        travelers=case.get("travelers", 1), budget=case["budget"],
        currency=case["currency"], interests=case.get("interests", []),
        pace=case.get("pace", "moderate"),
    )


def _dump(x):
    return x.model_dump(mode="json") if x is not None else None


def run_case(case: dict, config_name: str) -> dict:
    req = case_to_request(case)
    itinerary = budget = brief = None
    notes, status, error = [], "failed", None
    t0 = time.time()
    try:
        if config_name == "agent":
            plan = run_trip_flow(req)
            status, error = plan.status.value, plan.error
            itinerary, budget, notes, brief = plan.itinerary, plan.budget, plan.notes, plan.brief
        else:
            itinerary, budget, notes = run_baseline(req)
            status = "awaiting_approval"
    except Exception as e:
        error = str(e)[:500]
    latency = round(time.time() - t0, 1)

    from app import llm as llm_mod
    provider = llm_mod._cached[1] if getattr(llm_mod, "_cached", None) else None
    return {
        "case": case, "config": config_name, "provider": provider,
        "model": config.GROQ_MODEL if provider == "groq" else config.GEMINI_MODEL,
        "status": status, "error": error, "latency_sec": latency,
        "itinerary": _dump(itinerary), "budget": _dump(budget), "brief": _dump(brief),
        "notes": notes,
        "metrics": compute_metrics(case, itinerary, budget, notes, brief),
    }


def is_done(path: str) -> bool:
    if not os.path.exists(path):
        return False
    try:
        return bool(json.load(open(path, encoding="utf-8"))["metrics"]["completed"])
    except Exception:
        return False


def run_all(cases, config_name, out_dir, sleep=3.0, force=False, log=print):
    os.makedirs(out_dir, exist_ok=True)
    done = 0
    for i, case in enumerate(cases, 1):
        path = os.path.join(out_dir, f"{case['id']}.json")
        if not force and is_done(path):
            log(f"[{i}/{len(cases)}] {case['id']}: already done, skipping")
            continue
        log(f"[{i}/{len(cases)}] {case['id']} ({config_name}) ...")
        result = run_case(case, config_name)
        json.dump(result, open(path, "w", encoding="utf-8"), indent=2, ensure_ascii=False)
        m = result["metrics"]
        log(f"    -> {'OK' if m['completed'] else 'FAILED'} in {result['latency_sec']}s"
            + (f" | total {m['total']} | within budget: {m['within_budget']}" if m["completed"]
               else f" | {result['error']}"))
        done += 1
        if sleep and i < len(cases):
            time.sleep(sleep)
    return done


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", choices=["agent", "baseline"], required=True)
    ap.add_argument("--cases", default=os.path.join(HERE, "cases.json"))
    ap.add_argument("--only", help="comma-separated case ids")
    ap.add_argument("--limit", type=int)
    ap.add_argument("--tag", default="", help="suffix for the results folder, e.g. 'strong'")
    ap.add_argument("--model", help="override GEMINI_MODEL for this run")
    ap.add_argument("--provider", choices=["gemini", "groq"], help="force one LLM provider")
    ap.add_argument("--sleep", type=float, default=5.0, help="seconds between cases")
    ap.add_argument("--force", action="store_true", help="re-run finished cases too")
    args = ap.parse_args(argv)

    if args.provider:
        config.LLM_PROVIDER = args.provider
    if args.model:
        config.GEMINI_MODEL = args.model
    cases = json.load(open(args.cases, encoding="utf-8"))
    if args.only:
        wanted = set(args.only.split(","))
        cases = [c for c in cases if c["id"] in wanted]
    if args.limit:
        cases = cases[: args.limit]
    name = args.config + (f"_{args.tag}" if args.tag else "")
    out_dir = os.path.join(HERE, "results", name)
    print(f"Running {len(cases)} case(s) with '{name}' -> {out_dir}")
    run_all(cases, args.config, out_dir, args.sleep, args.force)
    print("Done. Now run: python -m evaluation.summarize")


if __name__ == "__main__":
    main()
