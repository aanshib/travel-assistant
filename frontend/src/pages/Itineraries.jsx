import { useState } from "react";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import { ItineraryCard } from "../components/Cards.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import { ITINERARIES, ITINERARY_FILTERS, bySlug, tripCost } from "../data/index.js";

const TEST = {
  all: () => true,
  popular: (i) => i.tags.includes("popular"),
  international: (i) => i.kind === "international",
  domestic: (i) => i.kind === "domestic",
  short: (i) => i.days <= 4,
  long: (i) => i.days >= 8,
  adventure: (i) => i.tags.includes("adventure"),
  budget: (i) => i.tags.includes("budget") || tripCost(bySlug[i.dest], i.days) <= 20000,
  family: (i) => i.tags.includes("family"),
  solo: (i) => i.tags.includes("solo"),
};

export default function Itineraries({ query }) {
  usePageTitle("Trips and itineraries");
  const [f, setF] = useState(TEST[query.filter] ? query.filter : "all");
  const list = ITINERARIES.filter(TEST[f]);

  return (
    <>
      <div className="page-head wrap">
        <Breadcrumbs items={[{ label: "Trips" }]} />
        <h1>Trips and itineraries</h1>
        <p className="lede">Ready-made plans you can read, save or hand to the planner to adjust for your dates and budget.</p>
      </div>
      <div className="wrap">
        <div className="chips" role="group" aria-label="Trip filters">
          {ITINERARY_FILTERS.map((x) => (
            <button key={x.id} type="button" className={`chip-f ${f === x.id ? "on" : ""}`} aria-pressed={f === x.id} onClick={() => setF(x.id)}>{x.label}</button>
          ))}
        </div>
      </div>
      <section className="sec-tight wrap" aria-live="polite">
        <p className="count">{list.length} {list.length === 1 ? "trip" : "trips"}</p>
        {list.length ? <div className="grid-3 gap-lg" role="list">{list.map((it) => <ItineraryCard key={it.slug} it={it} />)}</div>
          : <div className="empty"><h2>No trips match</h2><p>Try another filter.</p></div>}
      </section>
      <section className="cta-band">
        <div className="wrap">
          <h2>Don't see your trip?</h2>
          <p>Describe it in your own words and the planner builds one with a checked budget.</p>
          <a className="btn btn-accent" href="#/planner">Plan a trip</a>
        </div>
      </section>
    </>
  );
}
