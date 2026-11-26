"""Test the Intake Agent on 20 messy messages:  python -m evaluation.run_intake_eval"""
import json
import os
import time

from app.agents.intake import parse_intake
from evaluation.intake_grade import grade_intake

HERE = os.path.dirname(os.path.abspath(__file__))


def main(sleep=3.0):
    cases = json.load(open(os.path.join(HERE, "intake_cases.json"), encoding="utf-8"))
    rows = []
    for c in cases:
        try:
            res = parse_intake(c["text"], None)
            g = grade_intake(c, res)
            g["error"] = None
        except Exception as e:
            g = {"id": c["id"], "passed": False, "checks": {}, "got_status": "error",
                 "hallucinated": False, "message": "", "error": str(e)[:300]}
        g["text"] = c["text"]
        rows.append(g)
        bad = [k for k, v in g["checks"].items() if not v]
        print(f"{c['id']} {'PASS' if g['passed'] else 'FAIL'}  got={g['got_status']:10} "
              f"{('failed: ' + ','.join(bad)) if bad else ''} {g['error'] or ''}")
        time.sleep(sleep)
    passed = sum(r["passed"] for r in rows)
    print(f"\nIntake: {passed}/{len(rows)} passed; hallucinated fields: {sum(r['hallucinated'] for r in rows)}")
    out = os.path.join(HERE, "results_intake")
    os.makedirs(out, exist_ok=True)
    json.dump(rows, open(os.path.join(out, "results.json"), "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    print("Saved. Now run: python -m evaluation.summarize")


if __name__ == "__main__":
    main()
