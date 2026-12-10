import Breadcrumbs from "../components/Breadcrumbs.jsx";
import { CollectionCard } from "../components/Cards.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import { COLLECTIONS } from "../data/index.js";

// An editorial grid: large collections span two columns so the page does not read as a uniform list.
export default function Inspiration() {
  usePageTitle("Travel inspiration");
  return (
    <>
      <div className="page-head wrap">
        <Breadcrumbs items={[{ label: "Inspiration" }]} />
        <h1>Travel inspiration</h1>
        <p className="lede">Curated collections for when you know you want to go but not where.</p>
      </div>
      <section className="wrap sec-tight">
        <div className="inspo-grid" role="list">
          {COLLECTIONS.map((c) => (
            <div key={c.slug} className={`inspo-cell ${c.size}`}><CollectionCard c={c} /></div>
          ))}
        </div>
      </section>
    </>
  );
}
