import Breadcrumbs from "../components/Breadcrumbs.jsx";
import Icon from "../components/Icons.jsx";
import Img from "../components/Img.jsx";
import SaveButton from "../components/SaveButton.jsx";
import SectionHead from "../components/SectionHead.jsx";
import { ActivityCard } from "../components/Cards.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import NotFound from "./NotFound.jsx";
import { ACTIVITIES, ACTIVITY_CATEGORIES, activityBySlug, bySlug, plannerLink } from "../data/index.js";

const GALLERY = { adventure: ["mountain", "trek"], beaches: ["hut", "diving"], nature: ["lake", "mountain"], museums: ["temple", "desert"], food: ["dining", "foodmarket"], shopping: ["foodmarket", "cafe"], nightlife: ["citynight", "festival"], trekking: ["mountain", "lake"], culture: ["temple", "festival"], photography: ["mountain", "citynight"] };

export default function ActivityDetail({ slug }) {
  const a = activityBySlug[slug];
  usePageTitle(a?.title);
  if (!a) return <NotFound what="activity" />;
  const d = bySlug[a.dest];
  const cat = ACTIVITY_CATEGORIES.find((c) => c.id === a.cat);
  const more = ACTIVITIES.filter((x) => x.slug !== a.slug && (x.dest === a.dest || x.cat === a.cat)).slice(0, 3);
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a.place)}`;

  return (
    <article>
      <header className="shero">
        <Img k={a.img} alt="" w={2000} eager />
        <div className="hero-shade" />
        <div className="wrap shero-in">
          <Breadcrumbs light items={[{ label: "Things to do", to: "/things-to-do" }, { label: cat?.label, to: `/things-to-do?cat=${a.cat}` }]} />
          <p className="dhero-country">{cat?.label}</p>
          <h1>{a.title}</h1>
        </div>
      </header>

      <div className="wrap act-layout">
        <div>
          <p className="lede-lg">{a.text}</p>
          <div className="photo-pair">
            {(GALLERY[a.cat] || ["mountain", "lake"]).map((k) => <Img key={k} k={k} alt="" ratio="4 / 3" w={800} />)}
          </div>
          <h2 className="h3">Tips before you go</h2>
          <ul className="bullets">{a.tips.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
        <aside className="facts" aria-label="Activity details">
          <dl>
            <div><dt><Icon name="pin" size={18} /> Location</dt><dd>{a.place}</dd></div>
            <div><dt><Icon name="clock" size={18} /> Duration</dt><dd>{a.duration}</dd></div>
            <div><dt><Icon name="wallet" size={18} /> Cost</dt><dd>{a.cost}</dd></div>
            <div><dt><Icon name="pin" size={18} /> Destination</dt><dd><a href={`#/destinations/${d.slug}`}>{d.name}, {d.country}</a></dd></div>
          </dl>
          <SaveButton type="activity" id={a.slug} title={a.title} variant="inline" label={undefined} />
          <a className="btn btn-line block" href={maps} target="_blank" rel="noopener noreferrer">View on Google Maps <Icon name="external" size={16} /></a>
          <a className="btn btn-solid block" href={plannerLink(d.name, d.days, d.perDay * d.days)}>Plan a trip to {d.name}</a>
          <p className="muted small">Costs are editorial guides, not live quotes.</p>
        </aside>
      </div>

      {more.length > 0 && (
        <section className="sec wrap">
          <SectionHead title="More to do" linkTo="/things-to-do" />
          <div className="grid-3" role="list">{more.map((x) => <ActivityCard key={x.slug} a={x} />)}</div>
        </section>
      )}
    </article>
  );
}
