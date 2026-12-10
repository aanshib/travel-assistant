import { DESTINATIONS, bySlug as destBySlug, TAG_LABEL } from "./destinations.js";
import { ACTIVITIES, ACTIVITY_CATEGORIES, activityBySlug } from "./activities.js";
import { STORIES, STORY_CATEGORIES, storyBySlug, AUTHORS } from "./stories.js";
import { ITINERARIES, itineraryBySlug } from "./itineraries.js";
import { COLLECTIONS } from "./collections.js";

export * from "./destinations.js";
export * from "./activities.js";
export * from "./stories.js";
export * from "./itineraries.js";
export * from "./collections.js";

export const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const isBudget = (d) => d.perDay <= 4500;
export const isAdventure = (d) => d.tags.includes("adventure");
export const tripCost = (d, days = d.days) => d.perDay * days;

/** Destinations shown on a collection page, resolved from slugs, groups or a rule. */
export function collectionDestinations(c) {
  if (c.rule === "under20k") {
    return DESTINATIONS.filter((d) => d.perDay * 4 <= 20000).sort((a, b) => a.perDay - b.perDay);
  }
  return (c.slugs || []).map((s) => destBySlug[s]).filter(Boolean);
}

export function similarDestinations(d, n = 4) {
  return DESTINATIONS.filter((x) => x.slug !== d.slug)
    .map((x) => ({ x, score: x.tags.filter((t) => d.tags.includes(t)).length * 2 + (x.continent === d.continent ? 1 : 0) + (x.region === d.region ? 1 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map((r) => r.x);
}

/** Route used to start the planner with a destination already filled in. */
export function plannerLink(dest, days, budgetPerPerson) {
  const q = new URLSearchParams();
  if (dest) q.set("dest", dest);
  if (days) q.set("days", String(days));
  if (budgetPerPerson) q.set("budget", String(Math.round(budgetPerPerson)));
  return `#/planner?${q.toString()}`;
}

/** Resolve a saved {type, id} into something a card can render. Returns null if it no longer exists. */
export function resolveSaved({ type, id }) {
  if (type === "destination") {
    const d = destBySlug[id];
    return d && { type, id, title: d.name, sub: d.country, img: d.slug, href: `#/destinations/${d.slug}`, label: "Destination" };
  }
  if (type === "activity") {
    const a = activityBySlug[id];
    return a && { type, id, title: a.title, sub: a.place, img: a.img, href: `#/things-to-do/${a.slug}`, label: "Activity" };
  }
  if (type === "story") {
    const s = storyBySlug[id];
    return s && { type, id, title: s.title, sub: `${s.mins} min read`, img: s.cover, href: `#/stories/${s.slug}`, label: "Story" };
  }
  if (type === "itinerary") {
    const i = itineraryBySlug[id];
    const d = i && destBySlug[i.dest];
    return i && { type, id, title: i.title, sub: `${i.days} days`, img: d ? d.slug : "planning", href: `#/itineraries/${i.slug}`, label: "Itinerary" };
  }
  if (type === "attraction") {
    const cut = id.lastIndexOf("-");
    const d = destBySlug[id.slice(0, cut)];
    const a = d && d.attractions[Number(id.slice(cut + 1))];
    return a && { type, id, title: a.n, sub: d.name, img: a.k, href: `#/destinations/${d.slug}`, label: "Attraction" };
  }
  return null;
}

// ---------- Search ----------

const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function buildIndex() {
  const rows = [];
  for (const d of DESTINATIONS) {
    rows.push({ type: "destination", id: d.slug, title: d.name, sub: `${d.country}${d.cities.length ? ", " + d.cities.slice(0, 3).join(", ") : ""}`, img: d.slug, href: `#/destinations/${d.slug}`, region: d.region, continent: d.continent,
      hay: [d.name, d.country, d.continent, d.tagline, d.cities.join(" "), d.tags.map((t) => TAG_LABEL[t]).join(" "), d.intro].join(" "), boost: 3 });
    d.attractions.forEach((a, i) => rows.push({ type: "attraction", id: `${d.slug}-${i}`, title: a.n, sub: d.name, img: a.k, href: `#/destinations/${d.slug}`, region: d.region, continent: d.continent, hay: [a.n, a.t, d.name, d.country].join(" "), boost: 1 }));
  }
  for (const a of ACTIVITIES) {
    const d = destBySlug[a.dest];
    const cat = ACTIVITY_CATEGORIES.find((c) => c.id === a.cat);
    rows.push({ type: "activity", id: a.slug, title: a.title, sub: a.place, img: a.img, href: `#/things-to-do/${a.slug}`, region: d?.region, continent: d?.continent, hay: [a.title, a.place, a.text, cat?.label, d?.name, d?.country].join(" "), boost: 2 });
  }
  for (const s of STORIES) {
    const ds = s.dests.map((x) => destBySlug[x]).filter(Boolean);
    rows.push({ type: "story", id: s.slug, title: s.title, sub: `${AUTHORS[s.author].name}, ${s.mins} min read`, img: s.cover, href: `#/stories/${s.slug}`, region: ds[0]?.region, continent: ds[0]?.continent, hay: [s.title, s.dek, STORY_CATEGORIES.find((c) => c.id === s.cat)?.label, ds.map((x) => x.name + " " + x.country).join(" ")].join(" "), boost: 1 });
  }
  for (const i of ITINERARIES) {
    const d = destBySlug[i.dest];
    rows.push({ type: "itinerary", id: i.slug, title: i.title, sub: `${i.days} days, ${d?.name || ""}`, img: i.dest, href: `#/itineraries/${i.slug}`, region: d?.region, continent: d?.continent, hay: [i.title, i.blurb, i.tags.join(" "), i.kind, d?.name, d?.country].join(" "), boost: 2 });
  }
  for (const c of COLLECTIONS) {
    rows.push({ type: "collection", id: c.slug, title: c.title, sub: c.dek, img: c.cover, href: `#/inspiration/${c.slug}`, hay: [c.title, c.dek, c.intro].join(" "), boost: 1 });
  }
  return rows.map((r) => ({ ...r, h: norm(r.hay), t: norm(r.title) }));
}

let INDEX = null;

export const SEARCH_TYPES = [
  { id: "destination", label: "Destinations" },
  { id: "activity", label: "Things to do" },
  { id: "attraction", label: "Attractions" },
  { id: "story", label: "Stories" },
  { id: "itinerary", label: "Itineraries" },
  { id: "collection", label: "Collections" },
];

export function search(query) {
  if (!INDEX) INDEX = buildIndex();
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const out = [];
  for (const r of INDEX) {
    let score = 0;
    let ok = true;
    for (const w of words) {
      if (r.t.startsWith(w)) score += 6;
      else if (r.t.includes(w)) score += 4;
      else if (r.h.includes(w)) score += 1;
      else { ok = false; break; }
    }
    if (ok) out.push({ ...r, score: score + r.boost });
  }
  return out.sort((a, b) => b.score - a.score);
}
