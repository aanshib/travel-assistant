import usePageTitle from "../hooks/usePageTitle.js";

export default function NotFound({ what = "page" }) {
  usePageTitle("Not found");
  return (
    <section className="wrap page-head center">
      <h1>We couldn't find that {what}</h1>
      <p className="lede">It may have moved, or the link may be mistyped.</p>
      <div className="btn-row center-row">
        <a className="btn btn-solid" href="#/">Back to home</a>
        <a className="btn btn-line" href="#/destinations">Browse destinations</a>
      </div>
    </section>
  );
}
