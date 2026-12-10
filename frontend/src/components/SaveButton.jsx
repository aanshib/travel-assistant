import { useSaved } from "../context/SavedContext.jsx";

// Heart button. Saved items live in this browser only (see SavedContext).
export default function SaveButton({ type, id, title, variant = "overlay", label }) {
  const { has, toggle } = useSaved();
  const on = has(type, id);
  const text = label || (on ? "Saved" : "Save");
  return (
    <button type="button" className={`save save-${variant} ${on ? "is-on" : ""}`} aria-pressed={on}
      aria-label={`${on ? "Remove" : "Save"} ${title || "this"} ${on ? "from" : "to"} your saved places`}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(type, id, title); }}>
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"
        fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20Z" />
      </svg>
      {variant === "inline" && <span>{text}</span>}
    </button>
  );
}
