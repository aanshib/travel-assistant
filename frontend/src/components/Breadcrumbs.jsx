// items: [{ label, to }] and the last item (current page) has no `to`.
export default function Breadcrumbs({ items, light = false }) {
  return (
    <nav className={`crumbs ${light ? "crumbs-light" : ""}`} aria-label="Breadcrumb">
      <ol>
        <li><a href="#/">Home</a></li>
        {items.map((it, i) => (
          <li key={i} aria-current={it.to ? undefined : "page"}>
            {it.to ? <a href={`#${it.to}`}>{it.label}</a> : <span>{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
