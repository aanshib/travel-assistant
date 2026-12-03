import { useEffect, useState } from "react";
import { api, clearToken, getToken } from "./api.js";
import { go, useRoute } from "./route.js";
import Auth from "./pages/Auth.jsx";
import NewTrip from "./pages/NewTrip.jsx";
import PlanView from "./pages/PlanView.jsx";
import Trips from "./pages/Trips.jsx";

export default function App() {
  const route = useRoute();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) { setChecking(false); return; }
    api.me().then(setUser).catch(() => clearToken()).finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener("auth-expired", onExpired);
    return () => window.removeEventListener("auth-expired", onExpired);
  }, []);

  if (checking) return <p className="boot">Loading…</p>;

  if (!user) {
    return <Auth mode={route === "/signup" ? "signup" : "login"} onAuthed={(u) => { setUser(u); go("/"); }} />;
  }

  function logout() {
    clearToken();
    setUser(null);
    go("/login");
  }

  let page;
  if (route.startsWith("/plan/")) page = <PlanView key={route} id={route.split("/")[2]} />;
  else if (route === "/trips") page = <Trips />;
  else page = <NewTrip />;

  const active = (p) => (route === p || (p === "/" && route === "") ? "active" : undefined);

  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">Tripledger</a>
        <nav aria-label="Main">
          <a href="#/" className={active("/")}>New trip</a>
          <a href="#/trips" className={active("/trips")}>My trips</a>
        </nav>
        <div className="who">
          <span>{user.name}</span>
          <button className="link" onClick={logout}>Log out</button>
        </div>
      </header>
      <main className="page">{page}</main>
    </>
  );
}
