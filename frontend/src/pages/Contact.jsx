import { useState } from "react";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import usePageTitle from "../hooks/usePageTitle.js";

const TO = "hello@tripledger.example"; // placeholder address: replace with a real inbox

// Frontend-only: there is no backend endpoint for contact messages, so this opens the visitor's own
// email app with the message filled in.
export default function Contact() {
  usePageTitle("Contact us");
  const [f, setF] = useState({ name: "", email: "", topic: "Trip planner", message: "" });
  const [sent, setSent] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function submit(e) {
    e.preventDefault();
    const body = `${f.message}\n\nFrom: ${f.name} (${f.email})`;
    window.location.href = `mailto:${TO}?subject=${encodeURIComponent(`[${f.topic}] message from ${f.name}`)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  }

  return (
    <div className="wrap dash">
      <Breadcrumbs items={[{ label: "Contact us" }]} />
      <h1>Contact us</h1>
      <p className="lede">Questions about a plan, a guide or the site? Send us a note.</p>
      <div className="contact">
        <form onSubmit={submit} className="panel stack-sm">
          <label>Your name<input value={f.name} onChange={set("name")} required autoComplete="name" /></label>
          <label>Email<input type="email" value={f.email} onChange={set("email")} required autoComplete="email" /></label>
          <label>Topic
            <select value={f.topic} onChange={set("topic")}><option>Trip planner</option><option>Destination guides</option><option>Account</option><option>Something else</option></select>
          </label>
          <label>Message<textarea rows={5} value={f.message} onChange={set("message")} required /></label>
          <div className="row"><button className="primary">Open in my email app</button></div>
          {sent && <p className="reply" role="status">Your email app should have opened. If nothing happened, write to {TO}.</p>}
        </form>
        <aside className="panel stack-sm">
          <h2>Before you write</h2>
          <p className="muted">This form does not send messages from the website itself. It prepares an email in your own mail app.</p>
          <p className="muted">Need a quick answer? <a href="#/tips">Travel tips</a> and <a href="#/about">About us</a> cover how the planner and budgets work.</p>
        </aside>
      </div>
    </div>
  );
}
