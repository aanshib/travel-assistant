import { useState } from "react";
import { api } from "../api.js";
import Img from "../components/Img.jsx";
import Logo from "../components/Logo.jsx";
import usePageTitle from "../hooks/usePageTitle.js";

const PERKS = ["Plan trips with sourced and estimated prices", "Approve or revise every itinerary", "Find all your trips in one place"];

export default function Auth({ mode, next, onAuthed }) {
  const signup = mode === "signup";
  usePageTitle(signup ? "Create an account" : "Log in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const suffix = next ? `?next=${encodeURIComponent(next)}` : "";

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (signup && password.length < 8) { setError("Password must be at least 8 characters."); return; }
    setBusy(true);
    try {
      const user = signup
        ? await api.signup({ name, email, password })
        : await api.login({ email, password });
      onAuthed(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-split">
      <aside className="auth-photo">
        <Img k="maldives" alt="" w={1400} eager />
        <div className="hero-shade" />
        <div className="auth-photo-text">
          <h2>Plan the trip.<br />Know what it costs.</h2>
          <ul>{PERKS.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      </aside>
      <section className="auth-pane" aria-labelledby="auth-title">
        <a className="brand brand-dark" href="#/"><Logo /><span>Tripledger</span></a>
        <h1 id="auth-title">{signup ? "Create your account" : "Welcome back"}</h1>
        <form onSubmit={submit} noValidate className="stack-sm">
          {signup && (
            <label>Name
              <input id="auth-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
            </label>
          )}
          <label>Email
            <input id="auth-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </label>
          <label>Password
            <span className="pw">
              <input type={show ? "text" : "password"} value={password} placeholder={signup ? "8+ characters" : ""}
                onChange={(e) => setPassword(e.target.value)} autoComplete={signup ? "new-password" : "current-password"} required />
              <button type="button" className="link" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
            </span>
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary wide" disabled={busy}>{busy ? "Please wait…" : signup ? "Create account" : "Log in"}</button>
        </form>
        <p className="switch">
          {signup ? "Already have an account? " : "New here? "}
          <a href={`#/${signup ? "login" : "signup"}${suffix}`}>{signup ? "Log in" : "Create an account"}</a>
        </p>
        <p className="muted small"><a href="#/">Keep browsing without an account</a></p>
      </section>
    </div>
  );
}
