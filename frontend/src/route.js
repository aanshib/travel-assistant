import { useEffect, useState } from "react";

// Hash-based routing (works on any static host and keeps the original "#/plan/:id" links).
const read = () => window.location.hash.replace(/^#/, "") || "/";

/** Current route as a string, including any "?query" part. */
export function useRoute() {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export function go(path) {
  window.location.hash = path;
}

/** Split "/search?q=bali" into { path: "/search", query: { q: "bali" } }. */
export function parseRoute(route) {
  const i = route.indexOf("?");
  const path = (i === -1 ? route : route.slice(0, i)).replace(/\/+$/, "") || "/";
  const query = Object.fromEntries(new URLSearchParams(i === -1 ? "" : route.slice(i + 1)));
  return { path, query };
}

/** Match "/destinations/:slug" against a path. Returns params or null. */
export function matchPath(pattern, path) {
  const a = pattern.split("/").filter(Boolean);
  const b = path.split("/").filter(Boolean);
  if (a.length !== b.length) return null;
  const params = {};
  for (let k = 0; k < a.length; k++) {
    if (a[k].startsWith(":")) params[a[k].slice(1)] = decodeURIComponent(b[k]);
    else if (a[k] !== b[k]) return null;
  }
  return params;
}
