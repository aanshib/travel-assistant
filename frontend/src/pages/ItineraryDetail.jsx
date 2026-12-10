import Breadcrumbs from "../components/Breadcrumbs.jsx";
import Icon from "../components/Icons.jsx";
import Img from "../components/Img.jsx";
import SaveButton from "../components/SaveButton.jsx";
import SectionHead from "../components/SectionHead.jsx";
import { ItineraryCard } from "../components/Cards.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import NotFound from "./NotFound.jsx";
import { ITINERARIES, MONTHS, bySlug, inr, itineraryBySlug, plannerLink, tripCost } from "../data/index.js";

export default function ItineraryDetail({ slug }) {
  const it = itineraryBySlug[slug];
  usePageTitle(it?.title);
  if (!it) return <NotFound what="itinerary" />;
  const d = bySlug[it.dest];
  const cost = tripCost(d, it.days);
  const href = plannerLink(d.name, it.days, cost);
  const more = ITINERARIES.filter((x) => x.slug !== it.slug && (x.dest === it.dest || x.kind === it.kind)).slice(0, 3);

  return (
    <article>
      <header className="shero">
        <Img k={d.slug} alt="" w={2000} eager />
        <div className="hero-shade" />
        <div className="wrap shero-in">
          <Breadcrumbs light items={[{ label: "Trips", to: "/itineraries" }, { label: it.title }]} />
          <p className="dhero-country">{d.name}, {d.country}</p>
          <h1>{it.title}</h1>
          <p className="dhero-tag">{it.blurb}</p>
          <div className="btn-row">
            <a className="btn btn-accent" href={href}>Customise this trip</a>
            <SaveButton type="itinerary" id={it.slug} title={it.title} variant="inline" />
          </div>
        </div>
      </header>

      <div className="wrap act-layout">
        <div>
          <h2 className="h3">Day by day</h2>
          <ol className="timeline">
            {it.plan.map(([t, x]) => (
              <li key={t}><h3>{t}</h3><p>{x}</p></li>
            ))}
          </ol>
        </div>
        <aside className="facts" aria-label="Trip summary">
          <dl>
            <div><dt><Icon name="calendar" size={18} /> Length</dt><dd>{it.days} days</dd></div>
            <div><dt><Icon name="wallet" size={18} /> Budget guide</dt><dd>about {inr(cost)} per person, excluding flights</dd></div>
            <div><dt><Icon name="sun" size={18} /> Best months</dt><dd>{d.months.map((m) => MONTHS[m - 1]).join(", ")}</dd></div>
          </dl>
          <a className="btn btn-solid block" href={href}>Customise this trip</a>
          <a className="btn btn-line block" href={`#/destinations/${d.slug}`}>Read the {d.name} guide</a>
          <p className="muted small">Customising opens the planner with these details filled in. The planner then prices the trip and marks each line as sourced or estimated.</p>
        </aside>
      </div>

      {more.length > 0 && (
        <section className="sec wrap">
          <SectionHead title="More trips like this" linkTo="/itineraries" />
          <div className="grid-3" role="list">{more.map((x) => <ItineraryCard key={x.slug} it={x} />)}</div>
        </section>
      )}
    </article>
  );
}
