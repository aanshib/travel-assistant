import { CATEGORY_LABEL, money } from "../format.js";

export default function BudgetPanel({ budget }) {
  const cur = budget.currency;
  const total = budget.total ?? budget.lines.reduce((s, l) => s + l.amount, 0);
  const limit = budget.user_budget;
  const within = budget.within_budget ?? total <= limit;
  const scale = Math.max(total, limit) || 1;
  const sourcedCount = budget.lines.filter((l) => l.kind === "sourced").length;

  return (
    <section className="panel" id="budget">
      <h2>Budget</h2>

      <p className={`verdict ${within ? "ok" : "over"}`}>
        {within
          ? `Within budget: ${money(limit - total, cur)} to spare.`
          : `Over budget by ${money(total - limit, cur)}. Try fewer paid sights, a shorter stay or a lower pace.`}
      </p>

      <div className="meter" role="img"
        aria-label={`Estimated total ${money(total, cur)} against a budget of ${money(limit, cur)}`}>
        <div className={`meter-fill ${within ? "ok" : "over"}`} style={{ width: `${(total / scale) * 100}%` }} />
        <div className="meter-limit" style={{ left: `${(limit / scale) * 100}%` }}>
          <span>Your budget {money(limit, cur)}</span>
        </div>
      </div>
      <p className="meter-total">Estimated total <strong>{money(total, cur)}</strong></p>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Item</th><th className="num">Amount</th><th>Where the price comes from</th></tr>
          </thead>
          <tbody>
            {budget.lines.map((l, i) => (
              <tr key={i}>
                <td>
                  <span className="cat">{CATEGORY_LABEL[l.category] || l.category}</span>
                  {l.description}
                </td>
                <td className="num">{money(l.amount, l.currency && l.currency !== cur ? l.currency : cur)}</td>
                <td>
                  {l.kind === "sourced" ? (
                    <span className="tag sourced">
                      Sourced{l.source?.url
                        ? <> from <a href={l.source.url} target="_blank" rel="noopener noreferrer">{l.source.title || "source"}</a></>
                        : l.source?.title ? <> from {l.source.title}</> : null}
                    </span>
                  ) : (
                    <span className="tag estimate">Estimate</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="muted small">
        <strong>Sourced</strong> means we found this price on a web page and checked the number appears there
        ({sourcedCount} of {budget.lines.length} lines). <strong>Estimate</strong> is our best guess, not a quote.
        Flights are not included.
      </p>
    </section>
  );
}
