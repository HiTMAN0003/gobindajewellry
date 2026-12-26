// Pass a second checkout's smart-search.ts as the first argument for a paired baseline.
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { searchJewellery } = await import(
  process.argv[2] ? pathToFileURL(resolve(process.argv[2])).href : "../src/lib/smart-search.ts"
);
const names = [
  "Sterling cocktail ring",
  "Chandbali Jhumkas",
  "Rajwada silver kada",
  "Kundan bridal suite",
];
const cats = ["Rings", "Earrings", "Bangles", "Bridal Jewellery"];
const items = Array.from({ length: 300 }, (_, i) => ({
  id: "j-" + (1717171717171 + i),
  name: names[i % 4] + " " + i,
  description: "Hand finished in the family workshop with care",
  cat: cats[i % 4],
  metal: i % 2 ? "gold" : "silver",
  audience: "women",
  images: [],
  sortOrder: i,
  featured: false,
}));
const queries = [
  "ring",
  "gold",
  "silv",
  "jhumka",
  "chandi",
  "jhumke",
  "गोल्ड",
  "rings",
  "gold jhumka",
  "bride",
  "पायल",
  "haar",
  "bangle",
  "silver ring",
  "jhumka",
];
function run() {
  const start = performance.now();
  for (const query of queries) searchJewellery(items, query);
  return +(performance.now() - start).toFixed(2);
}
run();
const times = Array.from({ length: 5 }, run).sort((a, b) => a - b);
console.log({ products: items.length, queries: queries.length, medianMs: times[2], times });
