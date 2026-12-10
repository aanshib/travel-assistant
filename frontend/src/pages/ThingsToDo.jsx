import { useState } from "react";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import Img from "../components/Img.jsx";
import { ActivityCard } from "../components/Cards.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import { ACTIVITIES, ACTIVITY_CATEGORIES, CONTINENTS, bySlug } from "../data/index.js";

export default function ThingsToDo({ query }) {
  usePageTitle("Things to do");
  const [cat, setCat] = useState(ACTIVITY_CATEGORIES.some((c) => c.id === query.cat) ? query.cat : "");
  const [continent, setContinent] = useState("");
  const list = ACTIVITIES.filter((a) => (!cat || a.cat === cat) && (!continent || bySlug[a.dest]?.continent === continent));
  const current = ACTIVITY_CATEGORIES.find((c) => c.id === cat);

  return (
    <>
      <div className="page-head wrap">
        <Breadcrumbs items={[{ label: "Things to do" }]} />
        <h1>Things to do</h1>
        <p className="lede">Experiences worth planning a day around, from rapids to ruins to night markets.</p>
      </div>

      <section className="wrap">
        <div className="cat-tiles" role="group" aria-label="Activity categories">
          {ACTIVITY_CATEGORIES.map((c) => (
            <button key={c.id} type="button" className={`cat-tile ${cat === c.id ? "on" : ""}`} aria-pressed={cat === c.id} onClick={() => setCat(cat === c.id ? "" : c.id)}>
              <Img k={c.img} alt="" ratio="1 / 1" w={400} />
              <span>{c.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="sec-tight wrap" aria-live="polite">
        <div className="results-bar">
          <h2 className="h3">{current ? current.label : "All experiences"}<span className="count-inline">{list.length}</span></h2>
          <label className="select inline"><span>Continent</span>
            <select value={continent} onChange={(e) => setContinent(e.target.value)}>
              <option value="">All</option>
              {CONTINENTS.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          {(cat || continent) && <button type="button" className="textlink" onClick={() => { setCat(""); setContinent(""); }}>Clear filters</button>}
        </div>
        {list.length ? (
          <div className="grid-3 gap-lg" role="list">{list.map((a) => <ActivityCard key={a.slug} a={a} />)}</div>
        ) : (
          <div className="empty"><h2>No experiences match</h2><p>Try another category or continent.</p></div>
        )}
      </section>
    </>
  );
}
