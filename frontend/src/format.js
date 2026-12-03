export function money(amount, currency) {
  const n = Number(amount) || 0;
  const text = new Intl.NumberFormat(undefined, { maximumFractionDigits: n < 100 ? 2 : 0 }).format(n);
  return currency ? `${text} ${currency}` : text;
}

export const STATUS_LABEL = {
  running: "Planning",
  awaiting_approval: "Ready for your approval",
  approved: "Approved",
  revision_requested: "Revising",
  failed: "Failed",
};

export const CATEGORY_LABEL = {
  accommodation: "Stay",
  food: "Food",
  transport: "Getting around",
  activities: "Things to do",
  other: "Other",
  buffer: "Spare for surprises (10%)",
};

export function shortDate(iso) {
  if (!iso) return "";
  const d = new Date(iso.endsWith("Z") ? iso : iso + "Z");
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}
