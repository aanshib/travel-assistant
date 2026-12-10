import { useRef } from "react";
import Icon from "./Icons.jsx";

// Horizontal scroll-snap rail with previous/next buttons (hidden on touch screens via CSS).
export default function Scroller({ children, label }) {
  const ref = useRef(null);
  const by = (dir) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };
  return (
    <div className="scroller">
      <div className="scroller-track" ref={ref} role="list" aria-label={label}>{children}</div>
      <button type="button" className="scroll-btn prev" onClick={() => by(-1)} aria-label="Scroll left"><Icon name="left" /></button>
      <button type="button" className="scroll-btn next" onClick={() => by(1)} aria-label="Scroll right"><Icon name="right" /></button>
    </div>
  );
}
