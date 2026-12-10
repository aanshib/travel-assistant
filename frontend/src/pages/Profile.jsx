import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useSaved } from "../context/SavedContext.jsx";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import usePageTitle from "../hooks/usePageTitle.js";

export default function Profile() {
  usePageTitle("Profile");
  const { user, logout } = useAuth();
  const { count } = useSaved();
  const [trips, setTrips] = useState(null);
  useEffect(() => { api.listPlans().then(setTrips).catch(() => setTrips([])); }, []);

  return (
    <div className="wrap dash">
      <Breadcrumbs items={[{ label: "Profile" }]} />
      <h1>Your profile</h1>
      <div className="profile">
        <section className="panel">
          <span className="avatar xl" aria-hidden="true">{user.name?.[0]?.toUpperCase()}</span>
          <h2>{user.name}</h2>
          <p className="muted">{user.email}</p>
          <button type="button" className="secondary" onClick={logout}>Log out</button>
        </section>
        <section className="panel">
          <h2>Your activity</h2>
          <dl className="stats flat">
            <div><dt>Trips planned</dt><dd>{trips ? trips.length : "…"}</dd></div>
            <div><dt>Approved</dt><dd>{trips ? trips.filter((t) => t.status === "approved").length : "…"}</dd></div>
            <div><dt>Saved places</dt><dd>{count}</dd></div>
          </dl>
          <div className="btn-row"><a className="btn btn-solid" href="#/trips">My trips</a><a className="btn btn-line" href="#/saved">Saved places</a></div>
          <p className="muted small">Saved places are stored in this browser only. Trips and your account are stored on the Tripledger server.</p>
        </section>
      </div>
    </div>
  );
}
