import type { Jewellery } from "./types";
export function thumbnailUrl(src: string) {
  if (src.startsWith("/api/media/")) {
    const [path, query] = src.split("?", 2);
    const params = new URLSearchParams(query);
    params.set("size", "thumb");
    return path + "?" + params;
  }
  if (/^\/images\/(gold|silver)-[a-z-]+\.jpg$/.test(src))
    return src.replace("/images/", "/images/previews/").replace(".jpg", "-450.webp");
  return src;
}
export function coverUrl(item: Jewellery) {
  return item.coverUrl || thumbnailUrl(item.images[0] || "");
}
export function heroSources(src: string) {
  if (/^\/images\/hero-[1-5]\.jpg$/.test(src)) {
    const path = src.slice(0, -4).replace("/images/", "/images/previews/");
    return [480, 960, 1440].map((w) => path + "-" + w + ".webp " + w + "w").join(", ");
  }
  if (src.startsWith("/api/media/")) return thumbnailUrl(src) + " 480w, " + src + " 1200w";
}
