"""Turn the saved results into a report:  python -m evaluation.summarize
Writes evaluation/REPORT.md, plain-text plans (for human scoring) and a rubric CSV."""
import csv
import glob
import json
import os
import statistics

HERE = os.path.dirname(os.path.abspath(__file__))
RESULTS = os.path.join(HERE, "results")


def _current_references() -> dict:
    """reference_total per case id from the CURRENT cases.json (so you can fill it in
    after the plans were already generated)."""
    path = os.path.join(HERE, "cases.json")
    try:
        cases = json.load(open(path, encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return {c["id"]: c["reference_total"] for c in cases if c.get("reference_total")}


def apply_references(results: list, refs: dict) -> list:
    """Recompute the reference error from each saved total; no need to re-run plans."""
    for r in results:
        m = r.get("metrics", {})
        ref = refs.get(r.get("case", {}).get("id"))
        if ref and m.get("total") is not None:
            m["reference_error_pct"] = round(abs(m["total"] - ref) / ref * 100, 1)
    return results


def load_results(config_dir: str):
    out = []
    for p in sorted(glob.glob(os.path.join(config_dir, "*.json"))):
        out.append(json.load(open(p, encoding="utf-8")))
    return apply_references(out, _current_references())


def _vals(rs, key):
    return [r["metrics"][key] for r in rs if r["metrics"].get(key) is not None]


def _rate(rs, key):
    v = _vals(rs, key)
    return sum(1 for x in v if x) / len(v) if v else None


def _avg(rs, key):
    v = _vals(rs, key)
    return sum(v) / len(v) if v else None


def aggregate(results: list) -> dict:
    n = len(results)
    ok = [r for r in results if r["metrics"].get("completed")]
    lat = [r["latency_sec"] for r in results if r.get("latency_sec") is not None]
    return {
        "cases": n,
        "completion_rate": len(ok) / n if n else None,
        "days_correct_rate": (sum(1 for r in results if r["metrics"].get("days_correct")) / n) if n else None,
        "pace_ok_share": _avg(ok, "pace_ok_share"),
        "duplicates_per_plan": _avg(ok, "duplicate_activities"),
        "grounded_share": _avg(ok, "grounded_share"),
        "within_budget_rate": _rate(ok, "within_budget"),
        "budget_behaviour_ok_rate": _rate(ok, "budget_behaviour_ok"),
        "unflagged_over_budget": sum(1 for r in ok if r["metrics"]["within_budget"] is False
                                     and not r["metrics"]["over_budget_flagged"]),
        "sourced_share": _avg(ok, "sourced_share"),
        "downgraded_lines_per_plan": _avg(ok, "downgraded_lines"),
        "reference_error_pct": _avg(ok, "reference_error_pct"),
        "latency_mean_s": (sum(lat) / len(lat)) if lat else None,
        "latency_median_s": statistics.median(lat) if lat else None,
    }


ROWS = [
    ("Cases run", "cases", "n"),
    ("Completed without error", "completion_rate", "pct"),
    ("Correct number of days", "days_correct_rate", "pct"),
    ("Activities per day match pace (avg share of days)", "pace_ok_share", "pct"),
    ("Repeated places per plan (avg, lower is better)", "duplicates_per_plan", "num"),
    ("Itinerary places found in research brief (agent only)", "grounded_share", "pct"),
    ("Plans within the user's budget", "within_budget_rate", "pct"),
    ("Budget behaviour correct (fits, or honestly says it can't)", "budget_behaviour_ok_rate", "pct"),
    ("Over budget WITHOUT telling the user (count, lower is better)", "unflagged_over_budget", "n"),
    ("Cost lines backed by a verified source (avg share)", "sourced_share", "pct"),
    ("Claims relabelled as estimates by the checker (avg per plan)", "downgraded_lines_per_plan", "num"),
    ("Budget error vs your reference totals (avg %, if you filled them)", "reference_error_pct", "num"),
    ("Time per plan, mean (seconds)", "latency_mean_s", "num"),
    ("Time per plan, median (seconds)", "latency_median_s", "num"),
]


def fmt(v, kind):
    if v is None:
        return "n/a"
    if kind == "pct":
        return f"{v * 100:.0f}%"
    if kind == "n":
        return str(int(v))
    return f"{v:.1f}"


def plan_to_text(r: dict) -> str:
    c = r["case"]
    lines = [f"CASE: {c['id']}   CONFIG: {r['config']}   STATUS: {r['status']}",
             f"Request: {c['destination']}, {c['num_days']} days, {c.get('travelers', 1)} traveller(s), "
             f"budget {c['budget']:g} {c['currency']}, interests: {', '.join(c.get('interests', []))}", ""]
    if r.get("itinerary"):
        for d in r["itinerary"]["days"]:
            lines.append(f"Day {d['day']}: {d['title']}")
            for a in d["activities"]:
                lines.append(f"   {a['time']:10} {a['name']}  - {a.get('description', '')}")
    if r.get("budget"):
        lines += ["", "BUDGET"]
        for l in r["budget"]["lines"]:
            src = (l.get("source") or {}).get("url") or ""
            lines.append(f"   {l['category']:14} {l['amount']:10.2f} {l['currency']} [{l['kind']}] {l['description']} {src}")
        total = sum(l["amount"] for l in r["budget"]["lines"])
        lines.append(f"   TOTAL {total:.2f} vs budget {c['budget']:g}")
    for n in r.get("notes") or []:
        lines.append(f"NOTE: {n}")
    if r.get("error"):
        lines.append(f"ERROR: {r['error']}")
    return "\n".join(lines)


def write_plans_and_rubric(all_results: dict):
    rubric_path = os.path.join(HERE, "human_rubric.csv")
    existing = os.path.exists(rubric_path)
    rows = []
    for name, rs in all_results.items():
        d = os.path.join(HERE, "plans", name)
        os.makedirs(d, exist_ok=True)
        for r in rs:
            open(os.path.join(d, f"{r['case']['id']}.txt"), "w", encoding="utf-8").write(plan_to_text(r))
            if r["metrics"].get("completed"):
                rows.append([r["case"]["id"], name, "", "", "", "", ""])
    if not existing:  # never overwrite scores you already typed in
        with open(rubric_path, "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["case_id", "config", "feasibility_1to5", "interest_match_1to5",
                        "budget_realism_1to5", "clarity_1to5", "comments"])
            w.writerows(rows)


def rubric_summary():
    p = os.path.join(HERE, "human_rubric.csv")
    if not os.path.exists(p):
        return {}
    by = {}
    for row in csv.DictReader(open(p, encoding="utf-8")):
        for col in ("feasibility_1to5", "interest_match_1to5", "budget_realism_1to5", "clarity_1to5"):
            try:
                val = float(row[col])      # blank cells (not scored yet) are skipped
            except (ValueError, TypeError, KeyError):
                continue
            by.setdefault(row["config"], {}).setdefault(col, []).append(val)
    return {cfg: {k: sum(v) / len(v) for k, v in cols.items() if v} for cfg, cols in by.items()}


def build_report(all_results: dict, intake_rows=None) -> str:
    names = list(all_results)
    aggs = {n: aggregate(all_results[n]) for n in names}
    md = ["# Evaluation report", "",
          "Generated by `python -m evaluation.summarize`. Every number comes from the saved result files.", "",
          "## 1. Trip planning: configurations compared", "",
          "| Metric | " + " | ".join(names) + " |", "|---|" + "---|" * len(names)]
    for label, key, kind in ROWS:
        md.append(f"| {label} | " + " | ".join(fmt(aggs[n][key], kind) for n in names) + " |")

    rub = rubric_summary()
    if rub:
        md += ["", "### Human rubric (average of the scores you entered, 1 to 5)", "",
               "| Criterion | " + " | ".join(names) + " |", "|---|" + "---|" * len(names)]
        for col in ("feasibility_1to5", "interest_match_1to5", "budget_realism_1to5", "clarity_1to5"):
            md.append(f"| {col} | " + " | ".join(
                f"{rub[n][col]:.2f}" if n in rub and col in rub[n] else "n/a" for n in names) + " |")

    md += ["", "## 2. Per-case results", ""]
    ids = sorted({r["case"]["id"] for rs in all_results.values() for r in rs})
    md += ["| Case | " + " | ".join(f"{n}: status / total / within budget / sourced" for n in names) + " |",
           "|---|" + "---|" * len(names)]
    for cid in ids:
        cells = []
        for n in names:
            r = next((x for x in all_results[n] if x["case"]["id"] == cid), None)
            if not r:
                cells.append("not run")
            elif not r["metrics"]["completed"]:
                cells.append(f"FAILED ({(r['error'] or '')[:40]})")
            else:
                m = r["metrics"]
                cells.append(f"{r['status']} / {m['total']:.0f} / {'yes' if m['within_budget'] else 'NO'} / {m['sourced_share'] * 100:.0f}%")
        md.append(f"| {cid} | " + " | ".join(cells) + " |")

    fails = [(n, r) for n in names for r in all_results[n] if not r["metrics"].get("completed")]
    md += ["", "## 3. Failures", ""]
    md += [f"- `{n}` / `{r['case']['id']}`: {r['error']}" for n, r in fails] or ["- none"]

    if intake_rows:
        passed = sum(r["passed"] for r in intake_rows)
        status_ok = sum(r["checks"].get("status", False) for r in intake_rows)
        md += ["", "## 4. Intake agent (free text to structured request)", "",
               f"- Fully correct: **{passed}/{len(intake_rows)}**",
               f"- Right outcome (ready / needs info / off-topic): **{status_ok}/{len(intake_rows)}**",
               f"- Invented fields (hallucinations): **{sum(r['hallucinated'] for r in intake_rows)}**", ""]
        bad = [r for r in intake_rows if not r["passed"]]
        md += [f"- FAIL `{r['id']}`: \"{r['text']}\" -> got `{r['got_status']}`, failed checks: "
               f"{[k for k, v in r['checks'].items() if not v] or r.get('error')}" for r in bad]
    md += ["", "## 5. How to read this", "",
           "- `baseline` = one LLM call, no tools, no agents. `agent` = the full system.",
           "- Prices in the baseline are never `sourced` by design (it has no tools).",
           "- A failed case counts against completion; failures caused by provider outages (503/429) are listed above.",
           "- Results come from one run per case on a free-tier LLM, so small differences may be noise."]
    return "\n".join(md)


def main():
    all_results = {}
    for d in sorted(glob.glob(os.path.join(RESULTS, "*"))):
        if os.path.isdir(d):
            rs = load_results(d)
            if rs:
                all_results[os.path.basename(d)] = rs
    intake_path = os.path.join(HERE, "results_intake", "results.json")
    intake_rows = json.load(open(intake_path, encoding="utf-8")) if os.path.exists(intake_path) else None
    if not all_results and not intake_rows:
        print("No results yet. Run evaluation.run_eval first.")
        return
    write_plans_and_rubric(all_results)
    report = build_report(all_results, intake_rows)
    open(os.path.join(HERE, "REPORT.md"), "w", encoding="utf-8").write(report)
    print(report)
    print("\nSaved evaluation/REPORT.md, evaluation/plans/ and evaluation/human_rubric.csv")


if __name__ == "__main__":
    main()
