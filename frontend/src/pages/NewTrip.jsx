import { useState } from "react";
import { api } from "../api.js";
import { go } from "../route.js";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import Img from "../components/Img.jsx";
import RouteHero from "../components/RouteHero.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import { DESTINATIONS } from "../data/index.js";

const CURRENCIES = ["AUD","BGN","BRL","CAD","CHF","CNY","CZK","DKK","EUR","GBP","HKD","HUF","IDR","ILS","INR",
  "ISK","JPY","KRW","MXN","MYR","NOK","NZD","PHP","PLN","RON","SEK","SGD","THB","TRY","USD","ZAR"];

const EXAMPLES = [
  "5 days in Goa for 2 people under 30000 INR, we like beaches and seafood",
  "3 days in Paris, budget 1000 USD, museums and food",
  "Relaxed week in Bali for two, 1500 USD",
];
const INTERESTS = ["beaches", "food", "museums", "history", "nightlife", "shopping", "trekking", "wildlife", "photography", "wellness", "culture", "adventure"];
const STYLES = ["budget stays", "mid-range stays", "luxury stays"];
const GROUPS = ["solo", "couple", "family with kids", "friends"];

const EMPTY = { destination: "", num_days: 3, travelers: 1, budget: "", currency: "INR", pace: "moderate",
  interests: "", origin: "", start: "", end: "", style: "", group: "" };

function fromRequest(r) {
  return {
    ...EMPTY,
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

// Same payload shape the backend already accepts. Style and group are sent as extra interest tags;
// dates are only used here to work out the number of days.
function toRequest(f) {
  const extra = [f.style, f.group].filter(Boolean);
  const own = f.interests.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return {
    destination: f.destination.trim(),
    num_days: Number(f.num_days),
    travelers: Number(f.travelers),
    budget: Number(f.budget),
    currency: f.currency,
    pace: f.pace,
    interests: [...new Set([...own, ...extra])],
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

const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000) + 1;
const today = () => new Date().toISOString().slice(0, 10);

function prefill(q) {
  if (!q.dest) return null;
  const days = Math.min(30, Math.max(1, parseInt(q.days, 10) || 3));
  const per = Number(q.budget);
  return { ...EMPTY, destination: q.dest, num_days: days, budget: per > 0 ? Math.round(per) : "" };
}

export default function NewTrip({ query = {} }) {
  usePageTitle("Plan a trip");
  const [text, setText] = useState("");
  const [previous, setPrevious] = useState(null);   // what we already understood
  const [reply, setReply] = useState("");           // what the assistant says back
  const [form, setForm] = useState(() => prefill(query)); // editable request (null = not shown yet)
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const interestList = form ? form.interests.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean) : [];

  function toggleInterest(name) {
    const next = interestList.includes(name) ? interestList.filter((x) => x !== name) : [...interestList, name];
    setForm({ ...form, interests: next.join(", ") });
  }
  function setDate(k, v) {
    const f = { ...form, [k]: v };
    if (f.start && f.end && f.end >= f.start) f.num_days = Math.min(30, daysBetween(f.start, f.end));
    setForm(f);
  }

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
    <>
      <header className="planner-hero">
        <div className="wrap planner-hero-in">
          <div>
            <Breadcrumbs light items={[{ label: "Plan a trip" }]} />
            <h1>Where to?</h1>
            <p className="lede-lg">Describe it the way you would tell a friend. We find places, check prices and keep the total honest.</p>
          </div>
          <div className="planner-route"><RouteHero /></div>
        </div>
      </header>

      <div className="wrap planner">
        {!form && (
          <>
            <form onSubmit={understand} className="panel stack-sm">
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

            <section className="pick" aria-labelledby="pick-h">
              <h2 id="pick-h">Or start from a destination</h2>
              <div className="pick-grid">
                {DESTINATIONS.slice(0, 12).map((d) => (
                  <button key={d.slug} type="button" className="pick-tile" onClick={() => setForm({ ...EMPTY, destination: d.name, num_days: d.days })}>
                    <Img k={d.slug} alt="" ratio="1 / 1" w={300} />
                    <span>{d.name}</span>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {form && (
          <form onSubmit={plan} className="panel stack-sm">
            <h2>Check your trip</h2>
            <p className="muted">Change anything that's wrong, then plan it. Nothing is generated until you press the button.</p>
            <div className="grid">
              <label className="span2">Destination
                <input list="dest-list" value={form.destination} onChange={set("destination")} required />
                <datalist id="dest-list">{DESTINATIONS.map((d) => <option key={d.slug} value={d.name} />)}</datalist>
              </label>
              <label>Travelling from (optional)
                <input value={form.origin} onChange={set("origin")} />
              </label>
              <label>Travellers
                <input type="number" min="1" max="20" value={form.travelers} onChange={set("travelers")} />
              </label>
              <label>Start date (optional)
                <input type="date" min={today()} value={form.start} onChange={(e) => setDate("start", e.target.value)} />
              </label>
              <label>End date (optional)
                <input type="date" min={form.start || today()} value={form.end} onChange={(e) => setDate("end", e.target.value)} />
              </label>
              <label>Days
                <input type="number" min="1" max="30" value={form.num_days} onChange={set("num_days")} />
                <small>Filled in from your dates. Dates themselves are not sent to the planner.</small>
              </label>
              <label>Pace
                <select value={form.pace} onChange={set("pace")}>
                  <option value="relaxed">Relaxed (2-3 stops a day)</option>
                  <option value="moderate">Moderate (3-4 stops a day)</option>
                  <option value="packed">Packed (5-6 stops a day)</option>
                </select>
              </label>
              <label>Total budget
                <input type="number" min="1" step="any" value={form.budget} onChange={set("budget")} required />
              </label>
              <label>Currency
                <select value={form.currency} onChange={set("currency")}>
                  {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>

              <fieldset className="span2 pills">
                <legend>Who is going?</legend>
                {GROUPS.map((g) => <button key={g} type="button" className={`chip-f ${form.group === g ? "on" : ""}`} aria-pressed={form.group === g} onClick={() => setForm({ ...form, group: form.group === g ? "" : g })}>{g}</button>)}
              </fieldset>
              <fieldset className="span2 pills">
                <legend>Where do you like to stay?</legend>
                {STYLES.map((g) => <button key={g} type="button" className={`chip-f ${form.style === g ? "on" : ""}`} aria-pressed={form.style === g} onClick={() => setForm({ ...form, style: form.style === g ? "" : g })}>{g}</button>)}
              </fieldset>
              <fieldset className="span2 pills">
                <legend>Interests</legend>
                {INTERESTS.map((g) => <button key={g} type="button" className={`chip-f ${interestList.includes(g) ? "on" : ""}`} aria-pressed={interestList.includes(g)} onClick={() => toggleInterest(g)}>{g}</button>)}
              </fieldset>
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
    </>
  );
}
