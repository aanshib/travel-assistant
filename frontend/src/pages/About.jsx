import Breadcrumbs from "../components/Breadcrumbs.jsx";
import Img from "../components/Img.jsx";
import usePageTitle from "../hooks/usePageTitle.js";

export default function About() {
  usePageTitle("About us");
  return (
    <>
      <header className="shero">
        <Img k="planning" alt="" w={2000} eager />
        <div className="hero-shade" />
        <div className="wrap shero-in">
          <Breadcrumbs light items={[{ label: "About us" }]} />
          <h1>Travel planning that shows its work</h1>
          <p className="dhero-tag">Tripledger started with one frustration: trip budgets that look precise and turn out to be guesses.</p>
        </div>
      </header>

      <div className="wrap about">
        <section>
          <h2>What Tripledger is</h2>
          <p>A place to discover destinations, read about them and plan a trip in one flow. Guides and stories help you decide where to go. The trip planner turns that decision into a day-by-day itinerary and a budget.</p>
        </section>
        <section>
          <h2>How the budget works</h2>
          <p>Every line in a budget carries a label. <b className="tag sourced">Sourced</b> means the planner found the price on a web page and checked that the number appears there. <b className="tag estimate">Estimate</b> means it is a best guess, not a quote. You always see which is which, and flights are never silently included.</p>
        </section>
        <section>
          <h2>How the planner works</h2>
          <ol className="plain-steps">
            <li><strong>Describe your trip.</strong> Write it in your own words. The planner turns it into a destination, days, travellers and budget, and asks if something is missing.</li>
            <li><strong>Check the summary.</strong> You can edit every detail before anything is generated.</li>
            <li><strong>Review the plan.</strong> Read the itinerary and budget. Approve it, or ask for a change such as cheaper or more food stops.</li>
          </ol>
        </section>
        <section>
          <h2>What is real on this site</h2>
          <p>The planner, accounts and trip history talk to the Tripledger backend. Destination guides, stories, activities and itineraries are sample editorial content, and the daily budgets on them are rough guides. Saved places live in your browser only.</p>
          <div className="btn-row"><a className="btn btn-solid" href="#/planner">Plan a trip</a><a className="btn btn-line" href="#/contact">Contact us</a></div>
        </section>
      </div>
    </>
  );
}
