import { useState } from "react";
import { photoUrl, PHOTO } from "../data/images.js";

function hue(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
  return 150 + (h % 70); // greens through teals
}

/**
 * Photograph with a graceful fallback. `k` is a key from data/images.js.
 * If the photo is missing or fails to load, a tonal block with the caption shows instead,
 * so the layout never breaks.
 */
export default function Img({ k, src, alt = "", w = 900, ratio, className = "", eager = false, caption }) {
  const [failed, setFailed] = useState(!src && !PHOTO[k]);
  const h = hue(k || caption || alt || "x");
  const style = ratio ? { aspectRatio: ratio } : undefined;
  return (
    <div className={`img ${className}`} style={style}>
      {failed ? (
        <div className="img-fallback" style={{ background: `linear-gradient(135deg, hsl(${h} 42% 24%), hsl(${h + 28} 46% 38%))` }}>
          <span>{caption || alt}</span>
        </div>
      ) : (
        <img src={src || photoUrl(k, w)} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} />
      )}
    </div>
  );
}
