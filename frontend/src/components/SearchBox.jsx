import { useId, useMemo, useState } from "react";
import Icon from "./Icons.jsx";
import Img from "./Img.jsx";
import { SEARCH_TYPES, search } from "../data/index.js";
import { go } from "../route.js";

const LABEL = Object.fromEntries(SEARCH_TYPES.map((t) => [t.id, t.label]));

// Search field with live suggestions. Enter runs a full search; picking a suggestion opens it.
export default function SearchBox({ variant = "hero", autoFocus = false, onDone, placeholder = "Search destinations, activities, stories" }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const id = useId();
  const hits = useMemo(() => (q.trim().length > 1 ? search(q).filter((r) => r.type !== "attraction").slice(0, 6) : []), [q]);

  function finish(path) {
    setOpen(false);
    setQ("");
    onDone && onDone();
    go(path);
  }
  function submit(e) {
    e.preventDefault();
    if (active >= 0 && hits[active]) return finish(hits[active].href.slice(1));
    if (q.trim()) finish(`/search?q=${encodeURIComponent(q.trim())}`);
  }
  function onKey(e) {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, hits.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
    else if (e.key === "Escape") { setOpen(false); setActive(-1); }
  }

  return (
    <form className={`searchbox searchbox-${variant}`} role="search" onSubmit={submit}>
      <label className="sr-only" htmlFor={`${id}-q`}>Search Tripledger</label>
      <Icon name="search" className="sb-icon" />
      <input id={`${id}-q`} type="search" value={q} autoFocus={autoFocus} autoComplete="off" placeholder={placeholder}
        role="combobox" aria-expanded={open && hits.length > 0} aria-controls={`${id}-list`} aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-o${active}` : undefined}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1); }}
        onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} onKeyDown={onKey} />
      <button type="submit" className="sb-go">Search</button>
      {open && hits.length > 0 && (
        <ul className="sb-list" id={`${id}-list`} role="listbox">
          {hits.map((h, i) => (
            <li key={h.type + h.id} id={`${id}-o${i}`} role="option" aria-selected={i === active}
              className={i === active ? "on" : undefined}>
              <a href={h.href} onMouseDown={(e) => { e.preventDefault(); finish(h.href.slice(1)); }}>
                <Img k={h.img} alt="" ratio="1 / 1" w={120} />
                <span><strong>{h.title}</strong><small>{LABEL[h.type]}, {h.sub}</small></span>
              </a>
            </li>
          ))}
          <li className="sb-all"><a href={`#/search?q=${encodeURIComponent(q.trim())}`} onMouseDown={(e) => { e.preventDefault(); finish(`/search?q=${encodeURIComponent(q.trim())}`); }}>See all results for “{q.trim()}”</a></li>
        </ul>
      )}
    </form>
  );
}
