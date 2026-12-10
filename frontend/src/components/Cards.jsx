import Img from "./Img.jsx";
import SaveButton from "./SaveButton.jsx";
import Icon from "./Icons.jsx";
import { ACTIVITY_CATEGORIES, AUTHORS, STORY_CATEGORIES, bySlug, inr, plannerLink, tripCost } from "../data/index.js";

// Cards use a "stretched link": the title link covers the whole card, and the save button
// sits above it, so there are no nested interactive elements.

export function DestinationCard({ d, ratio = "4 / 5", w = 700, showCost = true }) {
  return (
    <article className="card dest-card" role="listitem">
      <Img k={d.slug} alt={`${d.name}, ${d.country}`} ratio={ratio} w={w} />
      <div className="card-shade" />
      <SaveButton type="destination" id={d.slug} title={d.name} />
      <div className="card-over">
        <p className="card-kicker">{d.country}</p>
        <h3><a className="stretch" href={`#/destinations/${d.slug}`}>{d.name}</a></h3>
        {showCost && <p className="cost-tag">about {inr(d.perDay)} a day</p>}
      </div>
    </article>
  );
}

export function DestinationRow({ d }) {
  return (
    <article className="row-card">
      <Img k={d.slug} alt="" ratio="1 / 1" w={320} />
      <div>
        <h3><a className="stretch" href={`#/destinations/${d.slug}`}>{d.name}</a></h3>
        <p className="muted">{d.tagline}</p>
      </div>
      <SaveButton type="destination" id={d.slug} title={d.name} variant="plain" />
    </article>
  );
}

export function StoryCard({ s, variant = "default" }) {
  const cat = STORY_CATEGORIES.find((c) => c.id === s.cat);
  const a = AUTHORS[s.author];
  return (
    <article className={`story-card story-${variant}`} role="listitem">
      <div className="story-media">
        <Img k={s.cover} alt="" ratio={variant === "wide" ? "16 / 10" : "3 / 2"} w={variant === "wide" ? 1200 : 700} />
        <SaveButton type="story" id={s.slug} title={s.title} />
      </div>
      <div className="story-text">
        <p className="card-kicker">{cat?.label}</p>
        <h3><a className="stretch" href={`#/stories/${s.slug}`}>{s.title}</a></h3>
        {variant !== "compact" && <p className="muted">{s.dek}</p>}
        <p className="meta">{a.name}, {s.mins} min read</p>
      </div>
    </article>
  );
}

export function ActivityCard({ a, ratio = "4 / 3" }) {
  const cat = ACTIVITY_CATEGORIES.find((c) => c.id === a.cat);
  const d = bySlug[a.dest];
  return (
    <article className="act-card" role="listitem">
      <div className="story-media">
        <Img k={a.img} alt="" ratio={ratio} w={700} />
        <SaveButton type="activity" id={a.slug} title={a.title} />
      </div>
      <p className="card-kicker">{cat?.label}</p>
      <h3><a className="stretch" href={`#/things-to-do/${a.slug}`}>{a.title}</a></h3>
      <p className="meta"><Icon name="pin" size={15} /> {d?.name}, {d?.country}</p>
    </article>
  );
}

export function ItineraryCard({ it }) {
  const d = bySlug[it.dest];
  return (
    <article className="trip-card" role="listitem">
      <div className="story-media">
        <Img k={it.dest} alt={`${d.name} itinerary`} ratio="3 / 2" w={800} />
        <span className="days-badge">{it.days} days</span>
        <SaveButton type="itinerary" id={it.slug} title={it.title} />
      </div>
      <div className="trip-body">
        <p className="card-kicker">{d.name}, {d.country}</p>
        <h3><a className="stretch" href={`#/itineraries/${it.slug}`}>{it.title}</a></h3>
        <p className="muted">{it.blurb}</p>
        <p className="trip-cost">About <strong>{inr(tripCost(d, it.days))}</strong> per person <span className="muted">excluding flights</span></p>
        <div className="btn-row">
          <a className="btn btn-sm btn-solid" href={`#/itineraries/${it.slug}`}>View itinerary</a>
          <a className="btn btn-sm btn-line raise" href={plannerLink(d.name, it.days, tripCost(d, it.days))}>Customise this trip</a>
        </div>
      </div>
    </article>
  );
}

export function CollectionCard({ c, tall = false }) {
  return (
    <article className={`coll-card ${tall ? "tall" : ""}`} role="listitem">
      <Img k={c.cover} alt="" ratio={tall ? "4 / 5" : "16 / 10"} w={1000} />
      <div className="card-shade strong" />
      <div className="card-over">
        <h3><a className="stretch" href={`#/inspiration/${c.slug}`}>{c.title}</a></h3>
        <p>{c.dek}</p>
      </div>
    </article>
  );
}
