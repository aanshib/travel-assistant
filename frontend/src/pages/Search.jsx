import { useEffect, useMemo, useState } from "react";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import Img from "../components/Img.jsx";
import Icon from "../components/Icons.jsx";
import SaveButton from "../components/SaveButton.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import { go } from "../route.js";
import { SEARCH_TYPES, search } from "../data/index.js";
import { findPlaces } from "../utils/places.js";

const SAVEABLE = new Set(["destination", "attraction", "activity", "story", "itinerary"]);

export default function Search({ query }) {
  const q = query.q || "";
  usePageTitle(q ? `Search: ${q}` : "Search");
  const [input, setInput] = useState(q);
  const [type, setType] = useState("");
  const [region, setRegion] = useState("");
  const all = useMemo(() => search(q), [q]);
  const filtered = all.filter((r) => (!region || r.region === region));
  const counts = Object.fromEntries(SEARCH_TYPES.map((t) => [t.id, filtered.filter((r) => r.type === t.id).length]));
  const shown = filtered.filter((r) => !type || r.type === type);

  // Places we have no guide for: looked up live (Wikipedia), so any location can be found.
  const [web, setWeb] = useState({ state: "idle", items: [] });
  useEffect(() => {
    if (q.trim().length < 2) { setWeb({ state: "idle", items: [] }); return undefined; }
    const ctl = new AbortController();
    setWeb({ state: "loading", items: [] });
    findPlaces(q.trim(), ctl.signal)
      .then((items) => setWeb({ state: "done", items }))
      .catch((e) => { if (e.name !== "AbortError") setWeb({ state: "error", items: [] }); });
    return () => ctl.abort();
  }, [q]);
  const localEmpty = shown.length === 0;

  function submit(e) { e.preventDefault(); go(`/search?q=${encodeURIComponent(input.trim())}`); }

  return (
    <div className="wrap dash">
      <Breadcrumbs items={[{ label: "Search" }]} />
      <h1>{q ? <>Results for “{q}”</> : "Search"}</h1>
      <form className="searchbox searchbox-page" role="search" onSubmit={submit}>
        <Icon name="search" className="sb-icon" />
        <label className="sr-only" htmlFor="page-q">Search</label>
        <input id="page-q" type="search" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Destinations, countries, cities, activities, stories" />
        <button className="sb-go">Search</button>
      </form>

      {!q ? (
        <div className="empty"><h2>What are you looking for?</h2><p>Try a place like “Bali”, an activity like “snorkelling” or a theme like “budget”.</p></div>
      ) : (
        <>
          <div className="chips" role="group" aria-label="Filter results">
            <button type="button" className={`chip-f ${!type ? "on" : ""}`} aria-pressed={!type} onClick={() => setType("")}>All ({filtered.length})</button>
            {SEARCH_TYPES.filter((t) => counts[t.id] > 0).map((t) => (
              <button key={t.id} type="button" className={`chip-f ${type === t.id ? "on" : ""}`} aria-pressed={type === t.id} onClick={() => setType(type === t.id ? "" : t.id)}>{t.label} ({counts[t.id]})</button>
            ))}
            <label className="select inline"><span>Region</span>
              <select value={region} onChange={(e) => setRegion(e.target.value)}>
                <option value="">India and international</option><option>India</option><option>International</option>
              </select>
            </label>
          </div>

          {shown.length > 0 && SEARCH_TYPES.filter((t) => shown.some((r) => r.type === t.id)).map((t) => (
            <section key={t.id} className="dash-sec" aria-live="polite">
              <h2 className="h3">{t.label}</h2>
              <ul className="results">
                {shown.filter((r) => r.type === t.id).map((r) => (
                  <li key={r.type + r.id} className="result">
                    <Img k={r.img} alt="" ratio="1 / 1" w={240} caption={r.title} />
                    <div><h3><a className="stretch" href={r.href}>{r.title}</a></h3><p className="muted">{r.sub}</p></div>
                    {SAVEABLE.has(r.type) && <SaveButton type={r.type} id={r.id} title={r.title} variant="plain" />}
                  </li>
                ))}
              </ul>
            </section>
          ))}

          {!type && (
            <section className="dash-sec" aria-live="polite">
              <h2 className="h3">{localEmpty ? "Places" : "More places"}</h2>
              {web.state === "loading" && <p className="muted">Looking up places…</p>}
              {web.state === "error" && <p className="muted">Couldn't look up other places right now. Check your connection and try again.</p>}
              {web.state === "done" && web.items.length > 0 && (
                <>
                  <p className="muted small">Live results from Wikipedia and OpenStreetMap (© OpenStreetMap contributors). We don't have a Tripledger guide for these yet.</p>
                  <ul className="results">
                    {web.items.map((p) => (
                      <li key={p.source + p.url} className="result place">
                        <Img src={p.image} k={p.imageKey} alt="" ratio="1 / 1" w={240} caption={p.title} />
                        <div>
                          <h3>{p.title}</h3>
                          <p className="muted">{p.extract}</p>
                          <div className="btn-row">
                            <a className="btn btn-sm btn-solid" href={`#/planner?dest=${encodeURIComponent(p.plan)}`}>Create itinerary</a>
                            <a className="btn btn-sm btn-line" href={p.url} target="_blank" rel="noopener noreferrer">{p.source === "Wikipedia" ? "Read more" : "View on map"}</a>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {web.state === "done" && web.items.length === 0 && localEmpty && (
                <div className="empty"><h2>No results for “{q}”</h2><p>Check the spelling, or plan a trip there anyway.</p>
                  <div className="btn-row center-row"><a className="btn btn-solid" href={`#/planner?dest=${encodeURIComponent(q)}`}>Create an itinerary for {q}</a><a className="btn btn-line" href="#/destinations">Browse destinations</a></div></div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
