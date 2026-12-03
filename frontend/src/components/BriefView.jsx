function List({ title, items }) {
  if (!items?.length) return null;
  return (
    <>
      <h3>{title}</h3>
      <ul>{items.map((t, i) => <li key={i}>{t}</li>)}</ul>
    </>
  );
}

export default function BriefView({ brief, destination }) {
  return (
    <details className="panel brief">
      <summary>About {destination}</summary>
      <p>{brief.summary}</p>
      {brief.best_season && <p><strong>Best time to go:</strong> {brief.best_season}</p>}
      {brief.weather_note && <p><strong>Weather:</strong> {brief.weather_note}</p>}
      <List title="Local tips" items={brief.local_tips} />
      <List title="Safety" items={brief.safety_notes} />
      {brief.sources?.length > 0 && (
        <>
          <h3>Sources</h3>
          <ul>
            {brief.sources.map((s, i) => (
              <li key={i}>
                {s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title || s.url}</a> : s.title}
              </li>
            ))}
          </ul>
        </>
      )}
    </details>
  );
}
