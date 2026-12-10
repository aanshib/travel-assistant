import { useState } from "react";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import Newsletter from "../components/Newsletter.jsx";
import { StoryCard } from "../components/Cards.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import { STORIES, STORY_CATEGORIES } from "../data/index.js";

const byDate = (a, b) => b.date.localeCompare(a.date);

export default function Stories({ query }) {
  usePageTitle("Travel stories");
  const [cat, setCat] = useState(STORY_CATEGORIES.some((c) => c.id === query.cat) ? query.cat : "");
  const featured = STORIES.filter((s) => s.featured);
  const list = STORIES.filter((s) => !cat || s.cat === cat).sort(byDate);
  const lead = !cat ? featured[0] : null;

  return (
    <>
      <div className="page-head wrap">
        <Breadcrumbs items={[{ label: "Travel stories" }]} />
        <h1>Travel stories</h1>
        <p className="lede">Guides, food writing and road-tested advice from our contributors.</p>
      </div>

      <div className="wrap">
        <div className="chips" role="group" aria-label="Story categories">
          <button type="button" className={`chip-f ${!cat ? "on" : ""}`} aria-pressed={!cat} onClick={() => setCat("")}>All stories</button>
          {STORY_CATEGORIES.map((c) => (
            <button key={c.id} type="button" className={`chip-f ${cat === c.id ? "on" : ""}`} aria-pressed={cat === c.id} onClick={() => setCat(cat === c.id ? "" : c.id)}>{c.label}</button>
          ))}
        </div>
      </div>

      {lead && (
        <section className="sec-tight wrap">
          <div className="lead-story">
            <StoryCard s={lead} variant="wide" />
            <div className="feature-side" role="list">
              {featured.slice(1).map((s) => <StoryCard key={s.slug} s={s} variant="compact" />)}
            </div>
          </div>
        </section>
      )}

      <section className="sec wrap" aria-live="polite">
        <h2 className="h3">{cat ? STORY_CATEGORIES.find((c) => c.id === cat).label : "Latest articles"}</h2>
        {list.length ? (
          <div className="grid-3 gap-lg" role="list">{list.map((s) => <StoryCard key={s.slug} s={s} />)}</div>
        ) : (
          <div className="empty"><h2>Nothing here yet</h2><p>We have no stories in this category right now.</p><button type="button" className="btn btn-line" onClick={() => setCat("")}>See all stories</button></div>
        )}
      </section>
      <Newsletter tone="dark" />
    </>
  );
}
