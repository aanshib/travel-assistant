import { useAuth } from "../context/AuthContext.jsx";
import Img from "./Img.jsx";

// Wraps pages that need an account (planner, trips, plan view, profile).
export default function RequireAuth({ route, why, children }) {
  const { user } = useAuth();
  if (user) return children;
  const next = encodeURIComponent(route);
  return (
    <section className="gate wrap">
      <Img k="planning" alt="" ratio="16 / 10" w={900} />
      <div className="gate-box">
        <h1>Log in to continue</h1>
        <p>{why || "You need an account for this page."} Browsing destinations, stories and saved places works without one.</p>
        <div className="btn-row">
          <a className="btn btn-solid" href={`#/login?next=${next}`}>Log in</a>
          <a className="btn btn-line" href={`#/signup?next=${next}`}>Create an account</a>
        </div>
      </div>
    </section>
  );
}
