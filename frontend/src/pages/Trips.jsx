import { useEffect, useState } from "react";
import { api } from "../api.js";
import { STATUS_LABEL, shortDate } from "../format.js";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import Img from "../components/Img.jsx";
import usePageTitle from "../hooks/usePageTitle.js";
import { tripImage } from "../utils/tripImage.js";

const GROUPS = [
  { id: "awaiting_approval", title: "Waiting for your approval", text: "Read the plan, then approve it or ask for a change.", cta: "Review and approve" },
  { id: "approved", title: "Approved itineraries", text: "Ready to travel. Open one to print or save it as a PDF.", cta: "View itinerary" },
  { id: "busy", title: "Being planned", text: "These keep going if you leave the page.", cta: "See progress", statuses: ["running", "revision_requested"] },
  { id: "failed", title: "Couldn't be finished", text: "Open one to try again.", cta: "Open" },
];

function TripCard({ t, cta }) {
  return (
    <li className="mytrip">
      <Img k={tripImage(t.destination)} alt="" ratio="3 / 2" w={600} caption={t.destination} />
      <div className="mytrip-body">
        <h3><a className="stretch" href={`#/plan/${t.id}`}>{t.destination}</a></h3>
        <p className="muted">{t.num_days} {t.num_days === 1 ? "day" : "days"}, planned {shortDate(t.created_at)}</p>
        <span className={`status ${t.status}`}>{STATUS_LABEL[t.status] || t.status}</span>
        <span className="mytrip-cta">{cta}</span>
      </div>
    </li>
  );
}

export default function Trips() {
  usePageTitle("My trips");
  const [trips, setTrips] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.listPlans().then(setTrips).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="wrap dash">
      <Breadcrumbs items={[{ label: "My trips" }]} />
      <div className="dash-head">
        <h1>My trips</h1>
        <a className="btn btn-solid" href="#/planner">Plan a new trip</a>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!error && !trips && <p className="muted">Loading your trips…</p>}

      {trips && trips.length === 0 && (
        <div className="empty">
          <h2>No trips yet</h2>
          <p>You haven't planned a trip yet. Start from a destination guide, or describe a trip to the planner.</p>
          <div className="btn-row center-row"><a className="btn btn-solid" href="#/planner">Plan your first trip</a><a className="btn btn-line" href="#/itineraries">Browse ready-made trips</a></div>
        </div>
      )}

      {trips && trips.length > 0 && (
        <>
          <dl className="stats">
            <div><dt>All trips</dt><dd>{trips.length}</dd></div>
            <div><dt>Approved</dt><dd>{trips.filter((t) => t.status === "approved").length}</dd></div>
            <div><dt>Waiting for you</dt><dd>{trips.filter((t) => t.status === "awaiting_approval").length}</dd></div>
          </dl>
          {GROUPS.map((g) => {
            const list = trips.filter((t) => (g.statuses || [g.id]).includes(t.status));
            if (!list.length) return null;
            return (
              <section key={g.id} className="dash-sec">
                <h2>{g.title}</h2>
                <p className="muted">{g.text}</p>
                <ul className="mytrips">{list.map((t) => <TripCard key={t.id} t={t} cta={g.cta} />)}</ul>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
