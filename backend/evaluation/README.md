# Evaluation

Run from the `backend` folder with the venv active.

1. Quick check (3 cases):  `python -m evaluation.run_eval --config baseline --limit 3`
2. Baseline, all 20:       `python -m evaluation.run_eval --config baseline`
3. Agent system, all 20:   `python -m evaluation.run_eval --config agent --sleep 10`
4. Intake agent (20 msgs): `python -m evaluation.run_intake_eval`
5. Report:                 `python -m evaluation.summarize`

Runs are resumable: finished cases are skipped; failed ones are retried.
Optional third configuration: `--model <name> --tag strong` (another Gemini model).
Fill `reference_total` in `cases.json` for a few cases (look up a real trip cost) to get a budget-error metric.
Score some plans 1-5 in `human_rubric.csv` (read them in `plans/`), then run step 5 again.
Do not edit prompts to make specific test cases pass; fix general causes only.
