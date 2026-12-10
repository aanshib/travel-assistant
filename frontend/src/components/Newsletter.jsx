import { useState } from "react";

// Frontend-only: there is no mailing-list service behind this form. The address is kept in this
// browser's localStorage so the confirmation is honest.
export default function Newsletter({ tone = "light" }) {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");

  function submit(e) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) { setErr("Enter a valid email address."); return; }
    try { localStorage.setItem("tripledger_newsletter", email); } catch { /* ignore */ }
    setErr(""); setDone(true);
  }

  return (
    <section className={`news news-${tone}`} aria-labelledby="news-h">
      <div className="wrap news-in">
        <div>
          <h2 id="news-h">One good trip idea, every other Friday</h2>
          <p>A destination, a realistic budget and the best month to go. No spam.</p>
        </div>
        {done ? (
          <p className="news-done" role="status">Thanks. Your address is saved on this device. Emails are not wired up yet, so nothing will be sent.</p>
        ) : (
          <form onSubmit={submit} noValidate>
            <label className="sr-only" htmlFor="news-email">Email address</label>
            <input id="news-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
            <button className="btn btn-accent">Subscribe</button>
            {err && <p className="news-err" role="alert">{err}</p>}
          </form>
        )}
      </div>
    </section>
  );
}
