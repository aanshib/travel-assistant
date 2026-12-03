import { useState } from "react";
import { api } from "../api.js";
import RouteHero from "../components/RouteHero.jsx";

export default function Auth({ mode, onAuthed }) {
  const signup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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
    <div className="auth">
      <section className="auth-story">
        <h1>Plan the trip.<br />Know what it costs.</h1>
        <p>
          Tell us where you want to go and your budget. Four steps later you have a day-by-day plan
          and a cost breakdown that says which prices were found online and which are our estimates.
        </p>
        <RouteHero />
      </section>

      <section className="auth-form" aria-labelledby="auth-title">
        <h2 id="auth-title">{signup ? "Create your account" : "Log in"}</h2>
        <form onSubmit={submit} noValidate>
          {signup && (
            <label>Name
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
            </label>
          )}
          <label>Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              autoComplete="email" required />
          </label>
          <label>Password
            <span className="pw">
              <input type={show ? "text" : "password"} value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={signup ? "new-password" : "current-password"} required />
              <button type="button" className="link" onClick={() => setShow(!show)}>
                {show ? "Hide" : "Show"}
              </button>
            </span>
            {signup && <small>At least 8 characters.</small>}
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy ? "Please wait…" : signup ? "Create account" : "Log in"}
          </button>
        </form>
        <p className="switch">
          {signup ? "Already have an account? " : "New here? "}
          <a href={signup ? "#/login" : "#/signup"}>{signup ? "Log in" : "Create an account"}</a>
        </p>
      </section>
    </div>
  );
}
