import { useMemo, useState } from "react";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import Img from "../components/Img.jsx";
import SaveButton from "../components/SaveButton.jsx";
import { useSaved } from "../context/SavedContext.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import { resolveSaved } from "../data/index.js";

const TABS = [
  ["all", "All"], ["destination", "Destinations"], ["attraction", "Attractions"], ["activity", "Activities"], ["story", "Stories"], ["itinerary", "Itineraries"],
];

export default function Saved() {
  usePageTitle("Saved places");
  const { items, clear } = useSaved();
  const [tab, setTab] = useState("all");
  const rows = useMemo(() => items.map(resolveSaved).filter(Boolean), [items]);
  const shown = rows.filter((r) => tab === "all" || r.type === tab);
  const n = (t) => (t === "all" ? rows.length : rows.filter((r) => r.type === t).length);

  return (
    <div className="wrap dash">
      <Breadcrumbs items={[{ label: "Saved places" }]} />
      <div className="dash-head">
        <h1>Saved places</h1>
        {rows.length > 0 && <button type="button" className="btn btn-line" onClick={() => { if (window.confirm("Remove everything you have saved?")) clear(); }}>Clear all</button>}
      </div>
      <p className="muted">Saved on this device only. They are not linked to your account, so they won't appear on another browser.</p>

      {rows.length === 0 ? (
        <div className="empty">
          <h2>Nothing saved yet</h2>
          <p>Tap the heart on any destination, attraction, activity, story or itinerary to keep it here.</p>
          <div className="btn-row center-row"><a className="btn btn-solid" href="#/destinations">Browse destinations</a><a className="btn btn-line" href="#/stories">Read stories</a></div>
        </div>
      ) : (
        <>
          <div className="chips" role="tablist" aria-label="Saved type">
            {TABS.map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} className={`chip-f ${tab === id ? "on" : ""}`} onClick={() => setTab(id)}>{label} ({n(id)})</button>
            ))}
          </div>
          {shown.length === 0 ? <p className="muted">Nothing saved in this category.</p> : (
            <ul className="saved-grid">
              {shown.map((r) => (
                <li key={r.type + r.id} className="saved-item">
                  <div className="story-media"><Img k={r.img} alt="" ratio="4 / 3" w={600} caption={r.title} /><SaveButton type={r.type} id={r.id} title={r.title} /></div>
                  <p className="card-kicker">{r.label}</p>
                  <h3><a className="stretch" href={r.href}>{r.title}</a></h3>
                  <p className="meta">{r.sub}</p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
