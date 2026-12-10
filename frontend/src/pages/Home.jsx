import { useEffect, useState } from "react";
import Img from "../components/Img.jsx";
import SearchBox from "../components/SearchBox.jsx";
import Scroller from "../components/Scroller.jsx";
import SectionHead from "../components/SectionHead.jsx";
import Newsletter from "../components/Newsletter.jsx";
import { ActivityCard, CollectionCard, DestinationCard, DestinationRow, ItineraryCard, StoryCard } from "../components/Cards.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import {
  COLLECTIONS, CONTINENTS, DESTINATIONS, ITINERARIES, MONTH_FULL, bySlug, inr, activityBySlug, storyBySlug, isAdventure,
} from "../data/index.js";

const HERO = ["bali", "new-zealand", "santorini", "ladakh", "iceland"].map((s) => bySlug[s]);
const CONTINENT_IMG = { Asia: "tokyo", Europe: "santorini", Africa: "morocco", "North America": "new-york", "South America": "peru", Oceania: "new-zealand" };

function Hero() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (paused || reduce) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % HERO.length), 6500);
    return () => clearInterval(t);
  }, [paused]);
  const cur = HERO[i];

  return (
    <section className="hero" aria-label="Featured destinations">
      <div className="hero-slides" aria-hidden="true">
        {HERO.map((d, n) => (
          <div key={d.slug} className={`hero-slide ${n === i ? "on" : ""}`}>
            <Img k={d.slug} alt="" w={2000} eager={n === 0} />
          </div>
        ))}
      </div>
      <div className="hero-shade" />
      <div className="wrap hero-in">
        <h1>Find the place.<br />Know the cost.</h1>
        <p className="hero-sub">Destination guides, travel stories and trip plans where every price tells you whether it was sourced or estimated.</p>
        <SearchBox variant="hero" placeholder="Search a place" />
        <p className="hero-quick">
          <span>Popular:</span>
          {["Bali", "Goa", "Tokyo", "Switzerland", "Rajasthan"].map((n) => (
            <a key={n} href={`#/search?q=${encodeURIComponent(n)}`}>{n}</a>
          ))}
        </p>
      </div>
      <div className="wrap hero-foot">
        <a className="hero-now" href={`#/destinations/${cur.slug}`}>
          <strong>{cur.name}</strong>
          <span>{cur.tagline}, about {inr(cur.perDay)} a day</span>
        </a>
        <div className="hero-dots" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          {HERO.map((d, n) => (
            <button key={d.slug} type="button" aria-label={`Show ${d.name}`} aria-current={n === i} className={n === i ? "on" : ""} onClick={() => setI(n)} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  usePageTitle("");
  const month = new Date().getMonth() + 1;
  const seasonal = DESTINATIONS.filter((d) => d.months.includes(month)).slice(0, 4);
  const trending = DESTINATIONS.filter((d) => d.lists.includes("trending"));
  const hidden = DESTINATIONS.filter((d) => d.lists.includes("hidden"));
  const weekend = DESTINATIONS.filter((d) => d.lists.includes("weekend"));
  const budget = [...DESTINATIONS].sort((a, b) => a.perDay - b.perDay).slice(0, 6);
  const adventure = DESTINATIONS.filter(isAdventure).slice(0, 4);
  const exps = ["rafting-on-the-ganga", "northern-lights-chase", "kerala-houseboat-day", "bangkok-street-food-crawl"].map((s) => activityBySlug[s]);
  const feature = storyBySlug["slow-week-kerala-backwaters"];
  const side = ["ladakh-first-timers-guide", "iceland-ring-road-campervan", "southeast-asia-3500-a-day"].map((s) => storyBySlug[s]);

  return (
    <>
      <Hero />

      <section className="sec wrap">
        <SectionHead title="Trending destinations" text="Where readers are heading next." linkTo="/destinations" linkLabel="All destinations" />
        <Scroller label="Trending destinations">
          {trending.map((d) => <div className="snap w-card" key={d.slug}><DestinationCard d={d} /></div>)}
        </Scroller>
      </section>

      <section className="sec wrap">
        <SectionHead title="Explore by continent" />
        <div className="mosaic">
          {CONTINENTS.map((c) => {
            const n = DESTINATIONS.filter((d) => d.continent === c).length;
            return (
              <a key={c} className={`mosaic-tile ${c === "Asia" ? "big" : ""}`} href={`#/destinations?continent=${encodeURIComponent(c)}`}>
                <Img k={CONTINENT_IMG[c]} alt="" w={900} />
                <div className="card-shade strong" />
                <span><strong>{c}</strong>{n} {n === 1 ? "destination" : "destinations"}</span>
              </a>
            );
          })}
        </div>
      </section>

      <section className="sec wrap">
        <SectionHead title={`Best places to be in ${MONTH_FULL[month - 1]}`} text="Destinations whose best season includes this month." linkTo="/destinations" />
        <div className="grid-4" role="list">
          {seasonal.map((d) => <DestinationCard key={d.slug} d={d} ratio="3 / 4" />)}
        </div>
      </section>

      <section className="sec wrap">
        <SectionHead title="Handpicked experiences" text="Things worth building a day around." linkTo="/things-to-do" linkLabel="All things to do" />
        <div className="grid-4" role="list">
          {exps.map((a) => <ActivityCard key={a.slug} a={a} />)}
        </div>
      </section>

      <section className="sec wrap">
        <SectionHead title="Featured travel stories" linkTo="/stories" linkLabel="All stories" />
        <div className="feature-split">
          <StoryCard s={feature} variant="wide" />
          <div className="feature-side" role="list">
            {side.map((s) => <StoryCard key={s.slug} s={s} variant="compact" />)}
          </div>
        </div>
      </section>

      <section className="sec band-dark">
        <div className="wrap">
          <SectionHead title="Hidden gems worth discovering" text="Quieter places that reward the detour." linkTo="/destinations?tag=hidden" light />
          <div className="gems" role="list">
            {hidden.map((d, n) => (
              <article key={d.slug} className={`gem gem-${n}`} role="listitem">
                <Img k={d.slug} alt={d.name} ratio={n % 2 ? "4 / 5" : "1 / 1"} w={800} />
                <div>
                  <h3><a className="stretch" href={`#/destinations/${d.slug}`}>{d.name}</a></h3>
                  <p>{d.tagline}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="sec wrap">
        <SectionHead title="Weekend getaways" text="Two or three days is enough." linkTo="/inspiration/best-weekend-getaways" />
        <div className="rows-2" role="list">
          {weekend.map((d) => <DestinationRow key={d.slug} d={d} />)}
        </div>
      </section>

      <section className="sec wrap">
        <div className="ledger-wrap">
          <div>
            <h2 className="ledger-h">Budget-friendly destinations</h2>
            <p className="muted">Rough mid-range cost per person, per day, flights excluded. These are editorial guides, not live quotes.</p>
            <a className="textlink" href="#/inspiration/destinations-under-20000">See destinations under ₹20,000</a>
          </div>
          <ul className="ledger">
            {budget.map((d) => (
              <li key={d.slug}>
                <Img k={d.slug} alt="" ratio="1 / 1" w={160} />
                <a href={`#/destinations/${d.slug}`}>{d.name}<small>{d.country}</small></a>
                <i aria-hidden="true" />
                <b>{inr(d.perDay)}</b>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sec wrap">
        <SectionHead title="Adventure and nature" text="For people who prefer the trail to the tour bus." linkTo="/destinations?tag=adventure" />
        <div className="panels">
          {adventure.map((d) => (
            <a key={d.slug} className="panel-tall" href={`#/destinations/${d.slug}`}>
              <Img k={d.slug} alt="" w={900} />
              <div className="card-shade strong" />
              <span><strong>{d.name}</strong>{d.tagline}</span>
            </a>
          ))}
        </div>
      </section>

      <section className="sec wrap">
        <SectionHead title="Ready-made itineraries" text="Start with a plan someone has already thought through, then make it yours." linkTo="/itineraries" linkLabel="All trips" />
        <div className="grid-3" role="list">
          {ITINERARIES.filter((x) => x.tags.includes("popular")).slice(0, 3).map((it) => <ItineraryCard key={it.slug} it={it} />)}
        </div>
      </section>

      <section className="sec wrap">
        <div className="promo">
          <div className="promo-text">
            <h2>Describe the trip. Get a plan and a budget you can check.</h2>
            <p>Tell the planner where you want to go, for how long and what you can spend. It builds a day-by-day itinerary, then prices it. Each line is marked <b className="tag sourced">Sourced</b> when we found the price on a web page, or <b className="tag estimate">Estimate</b> when it is our best guess. Nothing is final until you approve.</p>
            <div className="btn-row">
              <a className="btn btn-solid" href="#/planner">Plan a trip</a>
              <a className="btn btn-line" href="#/about">How it works</a>
            </div>
          </div>
          <div className="promo-card" role="img" aria-label="Example budget: 25,500 rupees against a budget of 30,000, with 4,500 to spare">
            <p className="promo-cap">Example budget for 5 days in Goa</p>
            <p className="verdict ok">Within budget: ₹4,500 to spare.</p>
            <div className="meter"><div className="meter-fill ok" style={{ width: "85%" }} /><div className="meter-limit" style={{ left: "100%" }}><span>Your budget ₹30,000</span></div></div>
            <ul className="sample-rows">
              <li><span>Stay, 4 nights</span><b>₹12,000</b><span className="tag sourced">Sourced</span></li>
              <li><span>Food for two</span><b>₹8,000</b><span className="tag estimate">Estimate</span></li>
              <li><span>Things to do</span><b>₹5,500</b><span className="tag estimate">Estimate</span></li>
            </ul>
          </div>
        </div>
      </section>

      <section className="sec wrap">
        <SectionHead title="Travel inspiration" text="Curated collections to start a conversation about where next." linkTo="/inspiration" linkLabel="All collections" />
        <div className="grid-3" role="list">
          {[COLLECTIONS[0], COLLECTIONS[2], COLLECTIONS[4]].map((c) => <CollectionCard key={c.slug} c={c} tall />)}
        </div>
      </section>

      <Newsletter />
    </>
  );
}
