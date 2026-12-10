import { MONTHS } from "../data/index.js";

/** "Nov to Mar" style description of a list of month numbers (1-12), wrapping across the year end. */
export function monthRange(months) {
  const names = months.map((m) => MONTHS[m - 1]);
  if (names.length <= 2) return names.join(" and ");
  // Describe as ranges where months run together (wrapping around the year end).
  const set = new Set(months);
  const starts = months.filter((m) => !set.has(m === 1 ? 12 : m - 1));
  if (!starts.length) return "Year-round";
  return starts.map((s) => {
    let e = s;
    while (set.has(e === 12 ? 1 : e + 1) && e !== (s === 1 ? 12 : s - 1)) e = e === 12 ? 1 : e + 1;
    return s === e ? MONTHS[s - 1] : `${MONTHS[s - 1]} to ${MONTHS[e - 1]}`;
  }).join(", ");
}
