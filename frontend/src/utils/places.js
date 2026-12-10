import { tripImage } from "./tripImage.js";

// Live place lookup for destinations we have no guide for. Two free public sources, no API keys:
//  - Wikipedia: well-known places, with a photo and a short summary
//  - OpenStreetMap Nominatim: villages, viewpoints, lakes and other small places (no photos)
// Both are called from the visitor's browser and are separate from the Tripledger backend.
// Map data © OpenStreetMap contributors.
const WIKI = "https://en.wikipedia.org/w/api.php";
const OSM = "https://nominatim.openstreetmap.org/search";

// The Tripledger backend looks the destination up by plain name (Wikivoyage page title, weather
// geocoding), so send "Thiruvananthapuram", not "Thiruvananthapuram, Kerala, India" or "Kohima (district)".
const planName = (t) => t.replace(/\s*\(.*?\)\s*/g, " ").split(",")[0].trim();

async function wikipedia(query, signal) {
  const params = new URLSearchParams({
    action: "query", format: "json", origin: "*", generator: "search", gsrsearch: query, gsrlimit: "12",
    prop: "pageimages|extracts|coordinates", piprop: "thumbnail", pithumbsize: "800",
    exintro: "1", explaintext: "1", exsentences: "2", exlimit: "max", colimit: "max",
  });
  const res = await fetch(`${WIKI}?${params}`, { signal });
  if (!res.ok) throw new Error(`Wikipedia lookup failed (${res.status})`);
  const data = await res.json();
  return Object.values(data.query?.pages || {})
    .sort((a, b) => a.index - b.index)
    .filter((p) => p.coordinates && p.extract)
    .slice(0, 5)
    .map((p) => ({
      title: p.title, plan: planName(p.title), extract: p.extract, image: p.thumbnail?.source || "", imageKey: tripImage(p.title),
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, "_"))}`, source: "Wikipedia",
    }));
}

// Only keep things a traveller would go to, not shops, roads or buildings.
const KEEP = new Set(["place", "boundary", "natural", "tourism", "historic", "waterway", "leisure", "mountain_pass"]);
const KIND = { city: "City", town: "Town", village: "Village", hamlet: "Hamlet", suburb: "Area", district: "District", state: "State", county: "District", administrative: "Region", peak: "Peak", lake: "Lake", water: "Water", viewpoint: "Viewpoint", attraction: "Attraction", national_park: "National park", protected_area: "Protected area", island: "Island", beach: "Beach", waterfall: "Waterfall", monastery: "Monastery", fort: "Fort", castle: "Castle", temple: "Temple" };

async function openStreetMap(query, signal) {
  const params = new URLSearchParams({ q: query, format: "jsonv2", limit: "10", addressdetails: "1", "accept-language": "en" });
  const res = await fetch(`${OSM}?${params}`, { signal });
  if (!res.ok) throw new Error(`Map lookup failed (${res.status})`);
  const rows = await res.json();
  return rows.filter((r) => KEEP.has(r.category) && (r.name || r.display_name)).map((r) => {
    const a = r.address || {};
    const name = r.name || r.display_name.split(",")[0];
    const where = [a.state || a.region || a.county, a.country].filter(Boolean).join(", ");
    const kind = KIND[r.type] || "";
    return {
      title: name, plan: planName(name),
      extract: [kind, where].filter(Boolean).join(" in ") || r.display_name, image: "", imageKey: tripImage(`${name} ${r.type} ${where}`),
      url: `https://www.openstreetmap.org/${r.osm_type}/${r.osm_id}`, source: "OpenStreetMap",
    };
  });
}

/** Merged, de-duplicated places. Rejects only if BOTH sources fail. */
export async function findPlaces(query, signal) {
  const [w, o] = await Promise.allSettled([wikipedia(query, signal), openStreetMap(query, signal)]);
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  if (w.status === "rejected" && o.status === "rejected") throw w.reason;
  const out = [];
  const seen = [];
  const add = (p) => {
    const key = p.title.toLowerCase();
    if (seen.some((s) => s === key || key.startsWith(s + " ") || s.startsWith(key + " "))) return;
    seen.push(key); out.push(p);
  };
  (w.value || []).forEach(add);
  (o.value || []).forEach(add);
  return out.slice(0, 8);
}
