import { categoriesOf, type Jewellery } from "./types";
function recency(item: Jewellery) {
  const stamp = /^j-(\d{10,})$/.exec(item.id);
  return stamp ? Number(stamp[1]) : item.sortOrder;
}
function hash(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return h >>> 0;
}
// Weekly variety applies to browsing. Search keeps relevance order.
export function browsingOrder(items: Jewellery[], now = new Date()) {
  const week = new Date(now);
  week.setUTCDate(week.getUTCDate() - ((week.getUTCDay() + 6) % 7));
  const prefix = week.toISOString().slice(0, 10) + ":";
  const recent = items
    .map((item) => ({ item, stamp: recency(item) }))
    .sort((a, b) => b.stamp - a.stamp)
    .slice(0, 3)
    .map((r) => r.item);
  const pinned = new Set(recent);
  const others = items
    .filter((item) => !pinned.has(item))
    .map((item) => ({ item, order: hash(prefix + item.id) }))
    .sort((a, b) => a.order - b.order || (a.item.id < b.item.id ? -1 : 1))
    .map((r) => r.item);
  return [...recent, ...others];
}
export function categoryChoices(
  items: Jewellery[],
  categories: string[],
  shown: Record<string, boolean>,
) {
  const found = new Map<string, string>();
  const hidden = new Set(
    Object.keys(shown)
      .filter((k) => !shown[k])
      .map((k) => k.toLowerCase()),
  );
  for (const item of items)
    for (const name of categoriesOf(item)) {
      const key = name.toLowerCase();
      if (!hidden.has(key) && !found.has(key)) found.set(key, name);
    }
  const ordered = categories.filter((name) => found.delete(name.toLowerCase()));
  return [...ordered, ...found.values()];
}
