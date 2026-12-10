// Run: npm run check:images
// Requests every photo in src/data/images.js and reports any that do not return an image.
// Replace a failing ID in that file with another Unsplash photo ID (the part after "photo-").
import { PHOTO, photoUrl } from "../src/data/images.js";

const keys = Object.keys(PHOTO);
let bad = 0;
const queue = [...keys];
async function worker() {
  while (queue.length) {
    const k = queue.shift();
    try {
      const res = await fetch(photoUrl(k, 400), { method: "GET" });
      const type = res.headers.get("content-type") || "";
      if (!res.ok || !type.startsWith("image/")) throw new Error(`HTTP ${res.status} ${type}`);
    } catch (e) {
      bad++;
      console.log(`FAIL  ${k.padEnd(14)} ${PHOTO[k]}  (${e.message})`);
    }
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
console.log(bad ? `\n${bad} of ${keys.length} photos failed.` : `All ${keys.length} photos loaded.`);
process.exit(bad ? 1 : 0);
