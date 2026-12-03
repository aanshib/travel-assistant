import { useEffect, useState } from "react";
import { api } from "../api.js";
import { go } from "../route.js";
import { STATUS_LABEL } from "../format.js";
import Progress from "../components/Progress.jsx";
import BudgetPanel from "../components/BudgetPanel.jsx";
import ItineraryView from "../components/ItineraryView.jsx";
import BriefView from "../components/BriefView.jsx";

const BUSY = ["running", "revision_requested"];

export default function PlanView({ id }) {
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);        // bump to restart polling
  const [feedback, setFeedback] = useState("");
  const [acting, setActing] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let alive = true;
    let timer;
    async function load() {
      try {
        const p = await api.getPlan(id);
        if (!alive) return;
        setPlan(p);
        setError("");
        if (BUSY.includes(p.status)) timer = setTimeout(load, 3000);
      } catch (e) {
        if (!alive) return;
        setError(e.message);
        if (e.status !== 404 && e.status !== 401) timer = setTimeout(load, 6000);
      }
    }
    load();
    return () => { alive = false; clearTimeout(timer); };
  }, [id, reload]);

  if (error && !plan) {
    return (
      <div className="stack">
        <p className="error" role="alert">{error}</p>
        <a href="#/trips">Back to My trips</a>
      </div>
    );
  }
  if (!plan) return <p className="muted">Loading your plan…</p>;

  const r = plan.request;
  const busy = BUSY.includes(plan.status);

  async function approve() {
    setActing(true); setActionError("");
    try { setPlan(await api.approve(id)); }
    catch (e) { setActionError(e.message); }
    finally { setActing(false); }
  }

  async function revise(e) {
    e.preventDefault();
    setActing(true); setActionError("");
    try {
      await api.revise(id, feedback.trim());
      setFeedback("");
      setPlan({ ...plan, status: "revision_requested" });
      setReload((n) => n + 1);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setActing(false);
    }
  }

  async function retry() {
    setActing(true); setActionError("");
    try {
      const started = await api.createPlan(r);
      go(`/plan/${started.id}`);
    } catch (e) {
      setActionError(e.message);
      setActing(false);
    }
  }

  return (
    <div className="stack">
      <header className="plan-head">
        <div>
          <h1>{r.destination}</h1>
          <p className="muted">
            {r.num_days} {r.num_days === 1 ? "day" : "days"}, {r.travelers} {r.travelers === 1 ? "traveller" : "travellers"},
            budget {r.budget.toLocaleString()} {r.currency}
            {r.interests?.length > 0 && <>, {r.interests.join(", ")}</>}
          </p>
        </div>
        <span className={`status ${plan.status}`}>
          {STATUS_LABEL[plan.status] || plan.status}
          {plan.revision_count > 0 && ` (revision ${plan.revision_count})`}
        </span>
      </header>

      {busy && <Progress log={plan.log} revising={plan.status === "revision_requested"} />}

      {plan.status === "failed" && (
        <section className="panel">
          <h2>The plan couldn't be finished</h2>
          <p className="error">{plan.error || "Something went wrong."}</p>
          <p className="muted">This is often a busy AI service. Trying again usually works.</p>
          {actionError && <p className="error" role="alert">{actionError}</p>}
          <button className="primary" onClick={retry} disabled={acting}>
            {acting ? "Starting…" : "Try again"}
          </button>
        </section>
      )}

      {!busy && plan.status !== "failed" && (
        <>
          {plan.notes?.length > 0 && (
            <section className="panel notice">
              <h2>Things to know</h2>
              <ul className="notes">{plan.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
            </section>
          )}

          {plan.budget && <BudgetPanel budget={plan.budget} />}
          {plan.itinerary && <ItineraryView itinerary={plan.itinerary} />}
          {plan.brief && <BriefView brief={plan.brief} destination={r.destination} />}

          {plan.status === "awaiting_approval" && (
            <section className="panel actions">
              <h2>Happy with this plan?</h2>
              {actionError && <p className="error" role="alert">{actionError}</p>}
              <button className="primary" onClick={approve} disabled={acting}>Approve plan</button>
              <form onSubmit={revise} className="stack-sm">
                <label>Or ask for a change
                  <textarea rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)}
                    maxLength={500} placeholder="For example: make it cheaper, or add more food places" />
                </label>
                <div className="row">
                  <button className="secondary" disabled={acting || feedback.trim().length < 3}>Update the plan</button>
                </div>
              </form>
            </section>
          )}

          {plan.status === "approved" && (
            <section className="panel actions">
              <h2>Plan approved</h2>
              <p className="muted">Save it for the trip.</p>
              <button className="primary" onClick={() => window.print()}>Print or save as PDF</button>
            </section>
          )}
        </>
      )}
    </div>
  );
}
