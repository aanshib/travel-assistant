import { DESTINATIONS } from "../data/index.js";

// Picks a photo key for ANY destination text a user might plan (e.g. "Gangtok, Lahchung"):
// 1) a guide we have (by name, city or country), 2) a themed photo from keywords, 3) a stable scenic default.
const THEMES = [
  ["snow", /sikkim|gangtok|lachung|lahchung|lachen|nathu|gulmarg|kashmir|srinagar|auli|alps|swiss|zermatt|lapland|tromso|norway|patagonia|himalaya|nepal|bhutan|tibet|spiti|kinnaur|shimla|manali|kufri|darjeeling/],
  ["mountain", /himachal|uttarakhand|nainital|mussoorie|dharamshala|mcleod|kasol|munnar|ooty|coorg|kodaikanal|nagaland|kohima|mizoram|manipur|arunachal|tawang|ziro|assam|northeast|north east|andes|rockies|dolomites|kenya|kilimanjaro|trek|hill|mount|valley/],
  ["beach", /beach|island|gokarna|puri|kovalam|varkala|lakshadweep|phuket|krabi|samui|boracay|bora|fiji|hawaii|bahamas|caribbean|cancun|zanzibar|mauritius|seychelles|sri lanka|goa|pondicherry|diu|alibag/],
  ["desert", /rajasthan|jaisalmer|jodhpur|bikaner|pushkar|kutch|rann|dubai|abu dhabi|oman|jordan|petra|egypt|cairo|sahara|namibia|desert/],
  ["temple", /varanasi|kashi|ayodhya|mathura|vrindavan|amritsar|haridwar|rishikesh|tirupati|madurai|hampi|khajuraho|bodh gaya|kyoto|angkor|cambodia|bagan|myanmar|nara/],
  ["lake", /lake|udaipur|nainital|srinagar|dal|como|geneva|lucerne|queenstown|wanaka|backwater|alleppey|kumarakom/],
  ["forest", /jungle|forest|safari|jim corbett|corbett|kaziranga|ranthambore|bandhavgarh|kanha|periyar|wayanad|meghalaya|shillong|cherrapunji|amazon|borneo|costa rica|national park/],
  ["citynight", /city|delhi|mumbai|bangalore|bengaluru|hyderabad|kolkata|chennai|seoul|hong kong|shanghai|beijing|berlin|barcelona|madrid|rome|milan|amsterdam|prague|vienna|budapest|istanbul|toronto|chicago|los angeles|san francisco|sydney|melbourne|las vegas/],
];
const SCENIC = ["mountain", "lake", "road", "forest", "beach", "trek"];

function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

export function tripImage(destination = "") {
  const text = destination.toLowerCase();
  const guide = DESTINATIONS.find((d) =>
    text.includes(d.name.toLowerCase()) || text.includes(d.country.toLowerCase()) || d.cities.some((c) => text.includes(c.toLowerCase().replace(/\s*\(.*\)/, ""))));
  if (guide) return guide.slug;
  const theme = THEMES.find(([, re]) => re.test(text));
  if (theme) return theme[0];
  return SCENIC[hash(text) % SCENIC.length];
}
