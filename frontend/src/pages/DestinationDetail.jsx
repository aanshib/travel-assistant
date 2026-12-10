import Breadcrumbs from "../components/Breadcrumbs.jsx";
import Icon from "../components/Icons.jsx";
import Img from "../components/Img.jsx";
import SaveButton from "../components/SaveButton.jsx";
import SectionHead from "../components/SectionHead.jsx";
import { ActivityCard, DestinationCard, ItineraryCard, StoryCard } from "../components/Cards.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import NotFound from "./NotFound.jsx";
import { monthRange } from "../utils/months.js";
import { ACTIVITIES, ITINERARIES, MONTHS, STORIES, TAG_LABEL, bySlug, inr, plannerLink, similarDestinations, tripCost } from "../data/index.js";

const FOOD_IMG = ["streetfood", "dining", "foodmarket"];
const SPLIT = [["Stay", 0.4], ["Food", 0.25], ["Getting around", 0.15], ["Things to do", 0.2]];
const NAV = [["overview", "Overview"], ["when", "Best time"], ["see", "Top attractions"], ["do", "Things to do"], ["eat", "Food"], ["culture", "Culture"], ["practical", "Getting around"], ["budget", "Budget"]];

function jump(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function DestinationDetail({ slug }) {
  const d = bySlug[slug];
  usePageTitle(d ? `${d.name} travel guide` : "Not found");
  if (!d) return <NotFound what="destination" />;

  const acts = ACTIVITIES.filter((a) => a.dest === d.slug);
  const trips = ITINERARIES.filter((i) => i.dest === d.slug);
  const stories = STORIES.filter((s) => s.dests.includes(d.slug));
  const similar = similarDestinations(d);
  const total = tripCost(d);
  const planHref = plannerLink(d.name, d.days, total);

  return (
    <article>
      <header className="dhero">
        <Img k={d.slug} alt={`${d.name}, ${d.country}`} w={2000} eager />
        <div className="hero-shade" />
        <div className="wrap dhero-in">
          <Breadcrumbs light items={[{ label: "Destinations", to: "/destinations" }, { label: d.name }]} />
          <p className="dhero-country">{d.country}</p>
          <h1>{d.name}</h1>
          <p className="dhero-tag">{d.tagline}</p>
          <div className="btn-row">
            <a className="btn btn-accent" href={planHref}>Plan a trip to {d.name}</a>
            <SaveButton type="destination" id={d.slug} title={d.name} variant="inline" />
          </div>
        </div>
      </header>

      <nav className="subnav" aria-label={`${d.name} guide sections`}>
        <div className="wrap">
          {NAV.map(([id, label]) => <button key={id} type="button" onClick={() => jump(id)}>{label}</button>)}
        </div>
      </nav>

      <section id="overview" className="sec wrap">
        <div className="overview">
          <div>
            <p className="lede-lg">{d.intro}</p>
            <h2 className="h3">Highlights</h2>
            <ul className="checks">{d.highlights.map((h) => <li key={h}><Icon name="check" size={18} />{h}</li>)}</ul>
          </div>
          <aside className="facts" aria-label="Quick facts">
            <dl>
              <div><dt><Icon name="sun" size={18} /> Best time</dt><dd>{monthRange(d.months)}</dd></div>
              <div><dt><Icon name="calendar" size={18} /> Suggested stay</dt><dd>{d.days} days</dd></div>
              <div><dt><Icon name="wallet" size={18} /> Daily budget</dt><dd>about {inr(d.perDay)}</dd></div>
              <div><dt><Icon name="pin" size={18} /> Good for</dt><dd>{d.tags.map((t) => TAG_LABEL[t]).join(", ")}</dd></div>
            </dl>
            <a className="btn btn-solid block" href={planHref}>Plan a trip</a>
          </aside>
        </div>
      </section>

      <section id="when" className="sec-tight wrap">
        <h2>Best time to visit</h2>
        <div className="months" role="img" aria-label={`Best months for ${d.name}: ${monthRange(d.months)}`}>
          {MONTHS.map((m, i) => <span key={m} className={d.months.includes(i + 1) ? "good" : ""}>{m}</span>)}
        </div>
        <p className="prose">{d.best}</p>
      </section>

      <section id="see" className="sec-tight wrap">
        <SectionHead title={`Top attractions in ${d.name}`} />
        <div className="grid-4 attr" role="list">
          {d.attractions.map((a, i) => (
            <article key={a.n} className="attr-card" role="listitem">
              <div className="story-media"><Img k={a.k} alt="" ratio="4 / 3" w={600} /><SaveButton type="attraction" id={`${d.slug}-${i}`} title={a.n} /></div>
              <h3>{a.n}</h3>
              <p className="muted">{a.t}</p>
            </article>
          ))}
        </div>
      </section>

      {acts.length > 0 && (
        <section id="do" className="sec-tight wrap">
          <SectionHead title={`Things to do in ${d.name}`} linkTo="/things-to-do" />
          <div className="grid-3" role="list">{acts.map((a) => <ActivityCard key={a.slug} a={a} />)}</div>
        </section>
      )}
      {acts.length === 0 && <span id="do" />}

      <section id="eat" className="sec-tight wrap">
        <SectionHead title="Local food and where to start" />
        <div className="grid-3" role="list">
          {d.food.map((f, i) => (
            <article key={f.n} className="food-card" role="listitem">
              <Img k={FOOD_IMG[i % 3]} alt="" ratio="3 / 2" w={600} />
              <h3>{f.n}</h3>
              <p className="muted">{f.t}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="culture" className="sec-tight wrap">
        <h2>Culture and experiences</h2>
        <p className="prose">{d.culture}</p>
      </section>

      <section id="practical" className="sec-tight wrap">
        <div className="two-col-text">
          <div><h2>Getting around</h2><p className="prose">{d.around}</p></div>
          <div><h2>Travel tips</h2><ul className="bullets">{d.tips.map((t) => <li key={t}>{t}</li>)}</ul></div>
        </div>
      </section>

      <section id="budget" className="sec-tight wrap">
        <h2>Estimated budget</h2>
        <div className="budget-card">
          <div>
            <p className="big-num">{inr(total)}</p>
            <p className="muted">per person for {d.days} days, mid-range, excluding flights. That is about {inr(d.perDay)} a day.</p>
            <a className="btn btn-solid" href={planHref}>Get a sourced budget for my trip</a>
          </div>
          <table>
            <caption className="sr-only">Daily budget split</caption>
            <thead><tr><th>Per person per day</th><th className="num">Guide</th></tr></thead>
            <tbody>{SPLIT.map(([n, p]) => <tr key={n}><td>{n}</td><td className="num">{inr(d.perDay * p)}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="muted small">An editorial guide, not a quote. The trip planner shows which prices it found online and which are estimates.</p>
      </section>

      {trips.length > 0 && (
        <section className="sec-tight wrap">
          <SectionHead title={`Recommended itineraries for ${d.name}`} linkTo="/itineraries" />
          <div className="grid-3" role="list">{trips.map((it) => <ItineraryCard key={it.slug} it={it} />)}</div>
        </section>
      )}

      {stories.length > 0 && (
        <section className="sec-tight wrap">
          <SectionHead title="Related stories" linkTo="/stories" />
          <div className="grid-3" role="list">{stories.slice(0, 3).map((s) => <StoryCard key={s.slug} s={s} />)}</div>
        </section>
      )}

      <section className="sec wrap">
        <SectionHead title="Similar destinations" />
        <div className="grid-4" role="list">{similar.map((x) => <DestinationCard key={x.slug} d={x} />)}</div>
      </section>

      <section className="cta-band">
        <div className="wrap">
          <h2>Ready to see {d.name} for yourself?</h2>
          <p>Tell the planner your dates and budget. You get a day-by-day plan with prices marked sourced or estimated.</p>
          <a className="btn btn-accent" href={planHref}>Plan a trip to {d.name}</a>
        </div>
      </section>
    </article>
  );
}
