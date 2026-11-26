"""Grade one Intake Agent result against what we expect."""


def _close(a, b, tol=0.01):
    return a is not None and abs(float(a) - float(b)) <= max(0.5, abs(float(b)) * tol)


def grade_intake(case: dict, res) -> dict:
    exp = case["expect"]
    checks = {"status": res.status == exp["status"]}
    hallucinated = False

    if exp["status"] == "ready" and res.status == "ready":
        req = res.request
        if "destination" in exp:
            checks["destination"] = exp["destination"] in req.destination.lower()
        if "num_days" in exp:
            checks["num_days"] = req.num_days == exp["num_days"]
        if "travelers" in exp:
            checks["travelers"] = req.travelers == exp["travelers"]
        if "budget" in exp:
            checks["budget"] = _close(req.budget, exp["budget"])
        if "currency" in exp:
            checks["currency"] = req.currency == exp["currency"]
        if "pace" in exp:
            checks["pace"] = req.pace.value == exp["pace"]
        if "origin" in exp:
            got = (req.origin or "").lower()
            if exp["origin"] is None:
                checks["origin"] = got == ""
                hallucinated = got != ""
            else:
                checks["origin"] = exp["origin"] in got
        if "interests_include" in exp:
            checks["interests"] = all(any(w in i for i in req.interests) for w in exp["interests_include"])
    elif exp["status"] == "needs_info" and res.status == "ready":
        hallucinated = True   # it filled in details the user never gave
    elif exp["status"] == "needs_info" and res.status == "needs_info":
        joined = " ".join(res.missing).lower()
        checks["missing"] = all(k in joined for k in exp.get("missing_contains", []))

    return {"id": case["id"], "passed": all(checks.values()), "checks": checks,
            "got_status": res.status, "hallucinated": hallucinated, "message": res.message}
