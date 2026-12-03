export default function ItineraryView({ itinerary }) {
  return (
    <section className="panel" id="itinerary">
      <h2>Day by day</h2>
      <ol className="days">
        {itinerary.days.map((d) => (
          <li key={d.day}>
            <h3><span className="day-no">Day {d.day}</span> {d.title}</h3>
            <ul className="stops">
              {d.activities.map((a, i) => (
                <li key={i}>
                  <span className="when">{a.time}</span>
                  <div>
                    <strong>{a.name}</strong>
                    {a.description && <p>{a.description}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}
