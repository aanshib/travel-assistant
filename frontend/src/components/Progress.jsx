import { useEffect, useState } from "react";

// Live log shown as a route: finished steps are filled, the latest one pulses.
export default function Progress({ log, revising }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const mins = Math.floor(seconds / 60);
  const lines = log.length ? log : ["Starting…"];

  return (
    <section className="panel" aria-live="polite">
      <h2>{revising ? "Updating your plan" : "Building your plan"}</h2>
      <p className="muted">
        This usually takes two to three minutes. You can leave this page: the plan keeps going and will
        be waiting in My trips. Working for {mins > 0 ? `${mins}m ` : ""}{seconds % 60}s.
      </p>
      <ol className="progress">
        {lines.map((line, i) => (
          <li key={i} className={i === lines.length - 1 ? "now" : "done"}>{line}</li>
        ))}
      </ol>
    </section>
  );
}
