// The four stops of the system, drawn as one route. Draws itself once on load.
const STOPS = [
  { x: 34, y: 14, label: "Research", note: "Finds places, weather and guides" },
  { x: 118, y: 104, label: "Itinerary", note: "Groups nearby stops into days" },
  { x: 34, y: 194, label: "Budget", note: "Looks up prices, adds the sums" },
  { x: 118, y: 284, label: "You approve", note: "Nothing is final until you say so" },
];

export default function RouteHero() {
  return (
    <svg className="route-hero" viewBox="0 0 400 310" role="img"
      aria-label="Route with four stops: research, itinerary, budget, your approval">
      <path className="route-path" pathLength="1"
        d="M34 14 C 34 64, 118 54, 118 104 S 34 144, 34 194 S 118 234, 118 284" />
      {STOPS.map((s) => (
        <g key={s.label}>
          <circle cx={s.x} cy={s.y} r="9" className="route-stop" />
          <text x={s.x < 80 ? s.x + 22 : s.x + 22} y={s.y - 2} className="route-label">{s.label}</text>
          <text x={s.x + 22} y={s.y + 16} className="route-note">{s.note}</text>
        </g>
      ))}
    </svg>
  );
}
