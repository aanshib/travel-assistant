import Breadcrumbs from "../components/Breadcrumbs.jsx";
import Img from "../components/Img.jsx";
import SaveButton from "../components/SaveButton.jsx";
import SectionHead from "../components/SectionHead.jsx";
import { ActivityCard, CollectionCard } from "../components/Cards.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import NotFound from "./NotFound.jsx";
import { monthRange } from "../utils/months.js";
import { COLLECTIONS, activityBySlug, bySlug, collectionBySlug, collectionDestinations, inr } from "../data/index.js";

function Entry({ d, n }) {
  return (
    <li className="entry">
      {n && <span className="entry-n" aria-hidden="true">{n}</span>}
      <Img k={d.slug} alt={d.name} ratio="4 / 3" w={900} />
      <div>
        <p className="card-kicker">{d.country}</p>
        <h3><a href={`#/destinations/${d.slug}`}>{d.name}</a></h3>
        <p className="entry-tag">{d.tagline}</p>
        <p className="muted">{d.intro.split(". ")[0]}.</p>
        <p className="meta">About {inr(d.perDay)} a day. Best time: {monthRange(d.months)}.</p>
        <SaveButton type="destination" id={d.slug} title={d.name} variant="inline" />
      </div>
    </li>
  );
}

export default function CollectionDetail({ slug }) {
  const c = collectionBySlug[slug];
  usePageTitle(c?.title);
  if (!c) return <NotFound what="collection" />;
  const ranked = !c.groups; // groups (mountains vs beaches) are not an ordered list
  const list = collectionDestinations(c);
  const acts = (c.activities || []).map((s) => activityBySlug[s]).filter(Boolean);
  const others = COLLECTIONS.filter((x) => x.slug !== c.slug).slice(0, 3);

  return (
    <article>
      <header className="shero">
        <Img k={c.cover} alt="" w={2000} eager />
        <div className="hero-shade" />
        <div className="wrap shero-in">
          <Breadcrumbs light items={[{ label: "Inspiration", to: "/inspiration" }, { label: c.title }]} />
          <h1>{c.title}</h1>
          <p className="dhero-tag">{c.dek}</p>
        </div>
      </header>

      <div className="wrap">
        <p className="lede-lg narrow">{c.intro}</p>
        {c.groups ? (
          <div className="vs">
            {c.groups.map((g) => (
              <div key={g.title}>
                <h2>{g.title}</h2>
                <ul className="entries">{g.slugs.map((s) => bySlug[s]).filter(Boolean).map((d) => <Entry key={d.slug} d={d} />)}</ul>
              </div>
            ))}
          </div>
        ) : (
          <ol className="entries">{list.map((d, i) => <Entry key={d.slug} d={d} n={ranked ? i + 1 : null} />)}</ol>
        )}
      </div>

      {acts.length > 0 && (
        <section className="sec wrap">
          <SectionHead title="Experiences to match" linkTo="/things-to-do" />
          <div className="grid-3" role="list">{acts.map((a) => <ActivityCard key={a.slug} a={a} />)}</div>
        </section>
      )}
      <section className="sec wrap">
        <SectionHead title="More collections" linkTo="/inspiration" />
        <div className="grid-3" role="list">{others.map((x) => <CollectionCard key={x.slug} c={x} />)}</div>
      </section>
    </article>
  );
}
