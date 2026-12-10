import Breadcrumbs from "../components/Breadcrumbs.jsx";
import usePageTitle from "../hooks/usePageTitle.js";

const TIPS = [
  { cat: "Planning", items: [
    ["Pick the month before the place", "Season changes cost, crowds and what is open. Check the best-time bar on each destination guide first."],
    ["Check entry rules early", "Visa and e-visa rules, processing times and passport validity differ by country and change often. Use the official government site for your passport."],
    ["Leave a buffer day", "Add a spare day before flights home on islands and in mountains, where weather can cancel boats and roads."],
  ] },
  { cat: "Money", items: [
    ["Budget the total, not the headline", "Add flights, baggage, transfers, taxes and entry fees. Keep flights in their own line."],
    ["Use a card with low foreign fees", "Carry a backup card and a little local cash for markets, taxis and small towns."],
    ["Ask whether a price is sourced", "A price you can trace to a page is better than a round number. That is how our planner labels each line."],
  ] },
  { cat: "Packing and health", items: [
    ["Pack for the weather range", "Mountains swing from hot days to freezing nights. Layers beat one heavy coat."],
    ["Carry copies of documents", "Keep digital and paper copies of your passport, tickets and insurance, stored separately."],
    ["Get insurance that fits the trip", "Check cover for adventure activities, medical care and cancellations. Read the exclusions."],
  ] },
  { cat: "On the ground", items: [
    ["Download offline maps", "Maps and translation packs work without signal, which helps in mountains and old towns."],
    ["Visit big sights at opening time", "Mornings are cooler, quieter and better for photos."],
    ["Learn five local words", "Hello, thank you, please, sorry and how much. People notice the effort."],
  ] },
];

export default function Tips() {
  usePageTitle("Travel tips");
  return (
    <div className="wrap dash">
      <Breadcrumbs items={[{ label: "Travel tips" }]} />
      <h1>Travel tips</h1>
      <p className="lede">Short, practical advice that applies almost anywhere.</p>
      <div className="tips">
        {TIPS.map((g) => (
          <section key={g.cat} className="tip-group">
            <h2>{g.cat}</h2>
            {g.items.map(([t, x]) => (
              <details key={t}><summary>{t}</summary><p>{x}</p></details>
            ))}
          </section>
        ))}
      </div>
      <div className="cta-inline"><p>Want these checks done for your trip?</p><a className="btn btn-solid" href="#/planner">Plan a trip</a></div>
    </div>
  );
}
