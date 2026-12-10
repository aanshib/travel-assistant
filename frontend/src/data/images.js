// Every photograph used on the site is listed here, so one photo can be swapped in one place.
// Values are Unsplash photo IDs. Run `npm run check:images` to test that each one still loads.
// The <Img> component shows a tidy tonal placeholder if a photo ever fails to load.

export const PHOTO = {
  // Destinations
  goa: "1512343879784-a960bf40e7f2",
  rajasthan: "1477587458883-47145ed94245",
  kerala: "1602216056096-3b40cc0c9944",
  ladakh: "1581793745862-99fde7fa73d2",
  rishikesh: "1591017403286-fd8493524e1e",
  meghalaya: "1432405972618-c60b0225b8f9",
  hampi: "1620766165457-a8025baa82e0",
  andaman: "1589197331516-4d84b72ebde3",
  varanasi: "1561361513-2d000a50f0dc",
  bali: "1537996194471-e657df975ab4",
  tokyo: "1540959733332-eab4deabeeaf",
  bangkok: "1508009603885-50cf7c579365",
  vietnam: "1528127269322-539801943592",
  maldives: "1514282401047-d79a71a590e8",
  singapore: "1525625293386-3f8f99389edd",
  paris: "1502602898657-3e91760cbb34",
  london: "1513635269975-59663e0ac1ad",
  switzerland: "1527668752968-14dc70a27c95",
  santorini: "1570077188670-e3a8d69ac5ff",
  iceland: "1504893524553-b855bce32c67",
  "new-zealand": "1507699622108-4be3abd695ad",
  morocco: "1539020140153-e479b8c22e70",
  peru: "1526392060635-9d6019884377",
  "new-york": "1496442226666-8d4d0e62e6e9",

  // Themed pool: used for attractions, activities, stories and article photos
  beach: "1507525428034-b723cf961d3e",
  hut: "1519046904884-53103b34b206",
  mountain: "1464822759023-fed622ff2c3b",
  snow: "1483728642387-6c3bdd6c93e5",
  lake: "1501785888041-af3ef285b470",
  forest: "1448375240586-882707db888b",
  desert: "1509316785289-025f5b846b35",
  road: "1469854523086-cc02fe5d8800",
  trek: "1551632811-561732d1e306",
  temple: "1545569341-9eb8b30979d9",
  museum: "1518998053901-5348d3961a04",
  nightlife: "1514525253161-7a46d19cd819",
  citynight: "1480714378408-67cf0d13bc1b",
  market: "1555529669-e69e7aa0ba9e",
  streetfood: "1555939594-58d7cb561ad1",
  dining: "1414235077428-338989a2e8c0",
  foodmarket: "1504674900247-0877df9cc836",
  cafe: "1495474472287-4d71bcdd2085",
  wildlife: "1546182990-dffeafbe841d",
  diving: "1544551763-46a013bb70d5",
  rafting: "1530866495561-507c9faab2ed",
  camera: "1452587925148-ce544e77e70d",
  festival: "1533174072545-7a4b6ad7a6c3",
  planning: "1488646953014-85cb44e25828",
  plane: "1436491865332-7a61a109cc05",
  aurora: "1531366936337-7c912a4589a7",
};

/** Build an Unsplash URL for a key in PHOTO at a given width. */
export function photoUrl(key, width = 900) {
  const id = PHOTO[key];
  if (!id) return "";
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=70`;
}
