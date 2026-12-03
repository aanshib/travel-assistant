import { useEffect, useState } from "react";
import { api } from "../api.js";
import { STATUS_LABEL, shortDate } from "../format.js";

export default function Trips() {
  const [trips, setTrips] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.listPlans().then(setTrips).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!trips) return <p className="muted">Loading your trips…</p>;

  return (
    <div className="stack">
      <h1>My trips</h1>
      {trips.length === 0 ? (
        <p>You haven't planned a trip yet. <a href="#/">Plan your first trip</a>.</p>
      ) : (
        <ul className="trip-list">
          {trips.map((t) => (
            <li key={t.id}>
              <a href={`#/plan/${t.id}`}>
                <strong>{t.destination}</strong>
                <span>{t.num_days} {t.num_days === 1 ? "day" : "days"}</span>
                <span className={`status ${t.status}`}>{STATUS_LABEL[t.status] || t.status}</span>
                <span className="muted">{shortDate(t.created_at)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
