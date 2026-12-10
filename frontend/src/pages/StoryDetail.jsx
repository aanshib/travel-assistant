import Breadcrumbs from "../components/Breadcrumbs.jsx";
import Img from "../components/Img.jsx";
import SaveButton from "../components/SaveButton.jsx";
import SectionHead from "../components/SectionHead.jsx";
import { DestinationCard, StoryCard } from "../components/Cards.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import NotFound from "./NotFound.jsx";
import { AUTHORS, STORIES, STORY_CATEGORIES, bySlug, storyBySlug } from "../data/index.js";

const fmt = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

export default function StoryDetail({ slug }) {
  const s = storyBySlug[slug];
  usePageTitle(s?.title);
  if (!s) return <NotFound what="story" />;
  const a = AUTHORS[s.author];
  const cat = STORY_CATEGORIES.find((c) => c.id === s.cat);
  const dests = s.dests.map((x) => bySlug[x]).filter(Boolean);
  const related = STORIES.filter((x) => x.slug !== s.slug).map((x) => ({ x, n: (x.cat === s.cat ? 2 : 0) + x.dests.filter((d) => s.dests.includes(d)).length })).sort((p, q) => q.n - p.n).slice(0, 3).map((r) => r.x);
  const [first, ...rest] = s.body;

  return (
    <article>
      <header className="shero">
        <Img k={s.cover} alt="" w={2000} eager />
        <div className="hero-shade" />
        <div className="wrap shero-in">
          <Breadcrumbs light items={[{ label: "Travel stories", to: "/stories" }, { label: cat?.label, to: `/stories?cat=${s.cat}` }]} />
          <p className="dhero-country">{cat?.label}</p>
          <h1>{s.title}</h1>
        </div>
      </header>

      <div className="wrap article">
        <div className="byline">
          <span className="avatar lg" aria-hidden="true">{a.name[0]}</span>
          <div><strong>{a.name}</strong><span>{a.role}</span></div>
          <p>{fmt(s.date)}<br />{s.mins} min read</p>
          <SaveButton type="story" id={s.slug} title={s.title} variant="inline" />
        </div>

        <p className="standfirst">{s.dek}</p>
        <div className="body">
          {first && first.t === "p" && <p className="dropcap">{first.x}</p>}
          {rest.map((b, i) => {
            if (b.t === "p") return <p key={i}>{b.x}</p>;
            if (b.t === "h") return <h2 key={i}>{b.x}</h2>;
            if (b.t === "q") return <blockquote key={i}>{b.x}</blockquote>;
            return <figure key={i}><Img k={b.k} alt={b.cap} ratio="16 / 9" w={1200} /><figcaption>{b.cap}</figcaption></figure>;
          })}
        </div>
        <p className="disclaimer">Sample editorial content written for this site. Check current prices, permits and conditions before you travel.</p>
      </div>

      {dests.length > 0 && (
        <section className="sec wrap">
          <SectionHead title="Places in this story" />
          <div className="grid-4" role="list">{dests.map((d) => <DestinationCard key={d.slug} d={d} />)}</div>
        </section>
      )}
      <section className="sec wrap">
        <SectionHead title="Keep reading" linkTo="/stories" linkLabel="All stories" />
        <div className="grid-3" role="list">{related.map((x) => <StoryCard key={x.slug} s={x} />)}</div>
      </section>
    </article>
  );
}
