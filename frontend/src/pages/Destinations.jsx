import { useMemo, useState } from "react";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import Icon from "../components/Icons.jsx";
import Scroller from "../components/Scroller.jsx";
import SectionHead from "../components/SectionHead.jsx";
import { DestinationCard } from "../components/Cards.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import { CONTINENTS, DESTINATIONS, TAG_LABEL, isAdventure, isBudget } from "../data/index.js";

const FILTERS = [
  { id: "trending", label: "Trending", test: (d) => d.lists.includes("trending") },
  { id: "hidden", label: "Hidden gems", test: (d) => d.lists.includes("hidden") },
  { id: "budget", label: "Budget-friendly", test: isBudget },
  { id: "adventure", label: "Adventure", test: isAdventure },
  ...["beach", "mountain", "city", "culture", "nature", "food", "wildlife"].map((t) => ({ id: t, label: TAG_LABEL[t], test: (d) => d.tags.includes(t) })),
];
const SORTS = {
  popular: { label: "Editors' order", fn: () => 0 },
  az: { label: "Name, A to Z", fn: (a, b) => a.name.localeCompare(b.name) },
  cheap: { label: "Lowest daily cost", fn: (a, b) => a.perDay - b.perDay },
  dear: { label: "Highest daily cost", fn: (a, b) => b.perDay - a.perDay },
};

export default function Destinations({ query }) {
  usePageTitle("Destinations");
  const [q, setQ] = useState("");
  const [continent, setContinent] = useState(CONTINENTS.includes(query.continent) ? query.continent : "");
  const [tag, setTag] = useState(FILTERS.some((f) => f.id === query.tag) ? query.tag : "");
  const [region, setRegion] = useState("");
  const [sort, setSort] = useState("popular");
  const [showAll, setShowAll] = useState(false);

  const active = Boolean(q.trim() || continent || tag || region);
  const results = useMemo(() => {
    const f = FILTERS.find((x) => x.id === tag);
    const w = q.trim().toLowerCase();
    return DESTINATIONS.filter((d) => (!continent || d.continent === continent) && (!region || d.region === region) && (!f || f.test(d))
      && (!w || [d.name, d.country, d.tagline, d.cities.join(" ")].join(" ").toLowerCase().includes(w)))
      .sort(SORTS[sort].fn);
  }, [q, continent, tag, region, sort]);

  function reset() { setQ(""); setContinent(""); setTag(""); setRegion(""); setSort("popular"); }

  const countries = useMemo(() => {
    const out = {};
    for (const d of DESTINATIONS) {
      out[d.continent] = out[d.continent] || {};
      (out[d.continent][d.country] = out[d.continent][d.country] || []).push(d);
    }
    return out;
  }, []);

  return (
    <>
      <div className="page-head wrap">
        <Breadcrumbs items={[{ label: "Destinations" }]} />
        <h1>Destinations</h1>
        <p className="lede">Guides to {DESTINATIONS.length} places across {CONTINENTS.length} continents, each with a realistic daily budget.</p>
      </div>

      <div className="wrap">
        <div className="filters" role="search" aria-label="Filter destinations">
          <label className="field-search">
            <Icon name="search" /><span className="sr-only">Search destinations</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by place, country or city" />
          </label>
          <label className="select"><span>Continent</span>
            <select value={continent} onChange={(e) => setContinent(e.target.value)}>
              <option value="">All continents</option>
              {CONTINENTS.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="select"><span>Region</span>
            <select value={region} onChange={(e) => setRegion(e.target.value)}>
              <option value="">India and international</option>
              <option>India</option>
              <option>International</option>
            </select>
          </label>
          <label className="select"><span>Sort by</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </label>
        </div>
        <div className="chips" role="group" aria-label="Destination type">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" className={`chip-f ${tag === f.id ? "on" : ""}`} aria-pressed={tag === f.id} onClick={() => setTag(tag === f.id ? "" : f.id)}>{f.label}</button>
          ))}
          {active && <button type="button" className="textlink" onClick={reset}>Clear filters</button>}
        </div>
      </div>

      {active || showAll ? (
        <section className="sec-tight wrap" aria-live="polite">
          <p className="count">{results.length} {results.length === 1 ? "destination" : "destinations"}</p>
          {results.length ? (
            <div className="grid-4" role="list">{results.map((d) => <DestinationCard key={d.slug} d={d} />)}</div>
          ) : (
            <div className="empty"><h2>No destinations match</h2><p>Try removing a filter, or search for a country instead.</p><button type="button" className="btn btn-line" onClick={reset}>Clear filters</button></div>
          )}
        </section>
      ) : (
        <>
          <section className="sec-tight wrap">
            <SectionHead title="Trending destinations" />
            <Scroller label="Trending">{DESTINATIONS.filter((d) => d.lists.includes("trending")).map((d) => <div className="snap w-card" key={d.slug}><DestinationCard d={d} /></div>)}</Scroller>
          </section>
          <section className="sec-tight wrap">
            <SectionHead title="Popular in India" text="The classics, from beaches to forts." />
            <Scroller label="India">{DESTINATIONS.filter((d) => d.region === "India").map((d) => <div className="snap w-card" key={d.slug}><DestinationCard d={d} /></div>)}</Scroller>
          </section>
          <section className="sec-tight wrap">
            <SectionHead title="Hidden destinations" text="Less crowded, just as rewarding." />
            <div className="grid-4" role="list">{DESTINATIONS.filter((d) => d.lists.includes("hidden")).map((d) => <DestinationCard key={d.slug} d={d} ratio="3 / 4" />)}</div>
          </section>
          <section className="sec-tight wrap">
            <SectionHead title="Budget-friendly destinations" text="About ₹4,500 a day or less." />
            <Scroller label="Budget">{DESTINATIONS.filter(isBudget).map((d) => <div className="snap w-card" key={d.slug}><DestinationCard d={d} /></div>)}</Scroller>
          </section>
          <section className="sec-tight wrap">
            <SectionHead title="Adventure destinations" />
            <div className="grid-4" role="list">{DESTINATIONS.filter(isAdventure).slice(0, 8).map((d) => <DestinationCard key={d.slug} d={d} ratio="3 / 4" />)}</div>
          </section>
          <div className="wrap center"><button type="button" className="btn btn-line" onClick={() => setShowAll(true)}>Show all {DESTINATIONS.length} destinations</button></div>

          <section className="sec wrap">
            <SectionHead title="Countries and popular cities" text="Every country we cover, with the places to start." />
            <div className="atlas">
              {CONTINENTS.map((c) => (
                <div key={c}>
                  <h3><a href={`#/destinations?continent=${encodeURIComponent(c)}`}>{c}</a></h3>
                  <dl>
                    {Object.entries(countries[c] || {}).map(([country, list]) => (
                      <div key={country}>
                        <dt>{country}</dt>
                        <dd>{list.map((d, i) => <span key={d.slug}><a href={`#/destinations/${d.slug}`}>{d.name}</a>{d.cities.length > 1 && <small> ({d.cities.slice(0, 3).join(", ")})</small>}{i < list.length - 1 ? "; " : ""}</span>)}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </>
  );
}
