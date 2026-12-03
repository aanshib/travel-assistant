import { useState } from "react";
import { api } from "../api.js";
import { go } from "../route.js";

const CURRENCIES = ["AUD","BGN","BRL","CAD","CHF","CNY","CZK","DKK","EUR","GBP","HKD","HUF","IDR","ILS","INR",
  "ISK","JPY","KRW","MXN","MYR","NOK","NZD","PHP","PLN","RON","SEK","SGD","THB","TRY","USD","ZAR"];

const EXAMPLES = [
  "5 days in Goa for 2 people under 30000 INR, we like beaches and seafood",
  "3 days in Paris, budget 1000 USD, museums and food",
  "Relaxed week in Bali for two, 1500 USD",
];

const EMPTY = { destination: "", num_days: 3, travelers: 1, budget: "", currency: "INR",
  pace: "moderate", interests: "", origin: "" };

function fromRequest(r) {
  return {
    destination: r.destination || "",
    num_days: r.num_days ?? 3,
    travelers: r.travelers ?? 1,
    budget: r.budget ?? "",
    currency: (r.currency || "INR").toUpperCase(),
    pace: r.pace || "moderate",
    interests: (r.interests || []).join(", "),
    origin: r.origin || "",
  };
}

function toRequest(f) {
  return {
    destination: f.destination.trim(),
    num_days: Number(f.num_days),
    travelers: Number(f.travelers),
    budget: Number(f.budget),
    currency: f.currency,
    pace: f.pace,
    interests: f.interests.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
    origin: f.origin.trim() || null,
  };
}

function check(r) {
  if (r.destination.length < 2) return "Please enter a destination.";
  if (!(r.num_days >= 1 && r.num_days <= 30)) return "Trips can be 1 to 30 days.";
  if (!(r.travelers >= 1 && r.travelers <= 20)) return "Travellers must be between 1 and 20.";
  if (!(r.budget > 0)) return "Please enter a budget greater than 0.";
  return "";
}

export default function NewTrip() {
  const [text, setText] = useState("");
  const [previous, setPrevious] = useState(null);   // what we already understood
  const [reply, setReply] = useState("");           // what the assistant says back
  const [form, setForm] = useState(null);           // editable request (null = not shown yet)
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function understand(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true); setError(""); setReply("");
    try {
      const res = await api.parse(text, previous);
      if (res.status === "ready") {
        setForm(fromRequest(res.request));
        setPrevious(res.partial);
        setText("");
      } else {
        setReply(res.message);
        if (res.status === "needs_info") { setPrevious(res.partial); setText(""); }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function plan(e) {
    e.preventDefault();
    const req = toRequest(form);
    const problem = check(req);
    if (problem) { setError(problem); return; }
    setBusy(true); setError("");
    try {
      const started = await api.createPlan(req);
      go(`/plan/${started.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  function startOver() {
    setText(""); setPrevious(null); setReply(""); setForm(null); setError("");
  }

  return (
    <div className="stack">
      <h1>Where to?</h1>

      {!form && (
        <form onSubmit={understand} className="stack-sm">
          <label className="big-label">
            Describe your trip in your own words
            <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
              placeholder={previous ? "Add the missing details…" : EXAMPLES[0]} />
          </label>
          {reply && <p className="reply" role="status">{reply}</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="row">
            <button className="primary" disabled={busy || !text.trim()}>
              {busy ? "Reading…" : previous ? "Send" : "Continue"}
            </button>
            <button type="button" className="link" onClick={() => setForm({ ...EMPTY })}>
              Fill in the details myself
            </button>
          </div>
          {!previous && (
            <div className="examples">
              <span>Try:</span>
              {EXAMPLES.map((ex) => (
                <button key={ex} type="button" className="chip" onClick={() => setText(ex)}>{ex}</button>
              ))}
            </div>
          )}
        </form>
      )}

      {form && (
        <form onSubmit={plan} className="panel stack-sm">
          <h2>Check your trip</h2>
          <p className="muted">Change anything that's wrong, then plan it.</p>
          <div className="grid">
            <label className="span2">Destination
              <input value={form.destination} onChange={set("destination")} required />
            </label>
            <label>Days
              <input type="number" min="1" max="30" value={form.num_days} onChange={set("num_days")} />
            </label>
            <label>Travellers
              <input type="number" min="1" max="20" value={form.travelers} onChange={set("travelers")} />
            </label>
            <label>Total budget
              <input type="number" min="1" step="any" value={form.budget} onChange={set("budget")} required />
            </label>
            <label>Currency
              <select value={form.currency} onChange={set("currency")}>
                {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label>Pace
              <select value={form.pace} onChange={set("pace")}>
                <option value="relaxed">Relaxed (2-3 stops a day)</option>
                <option value="moderate">Moderate (3-4 stops a day)</option>
                <option value="packed">Packed (5-6 stops a day)</option>
              </select>
            </label>
            <label>Travelling from (optional)
              <input value={form.origin} onChange={set("origin")} />
            </label>
            <label className="span2">Interests, separated by commas
              <input value={form.interests} onChange={set("interests")} placeholder="beaches, food, museums" />
            </label>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="row">
            <button className="primary" disabled={busy}>{busy ? "Starting…" : "Plan my trip"}</button>
            <button type="button" className="link" onClick={startOver}>Start over</button>
          </div>
        </form>
      )}
    </div>
  );
}
