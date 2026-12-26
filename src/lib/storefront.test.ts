import test from "node:test";
import assert from "node:assert/strict";
import { SEED } from "./server/catalog.server";
import { browsingOrder, categoryChoices } from "./gallery";
import { searchJewellery } from "./smart-search";
import { coverUrl, thumbnailUrl, heroSources } from "./images";
import { pieceShareUrl, parsePieceShare, whatsAppProductUrl } from "./share-piece";

test("Hindi vowel signs, transliterations and metal names match the same pieces", () => {
  const find = (term: string) =>
    searchJewellery(SEED, term)
      .items.map((item) => item.id)
      .sort();
  assert.deepEqual(find("पायल"), ["j14"]);
  assert.deepEqual(find("गोल्ड"), find("gold"));
  assert.deepEqual(find("झुमका"), find("jhumka"));
  assert.deepEqual(find("चाँदी"), find("chandi"));
  assert.deepEqual(find("gold jhumka"), ["j11", "j3"]);
  assert.equal(find("men").length, 3);
});
test("weekly browsing order is stable and preserves all jewellery", () => {
  const first = browsingOrder(SEED, new Date("2026-12-21T12:00Z"));
  assert.deepEqual(
    first.slice(0, 3).map((i) => i.id),
    ["j15", "j14", "j13"],
  );
  assert.deepEqual(first, browsingOrder(SEED, new Date("2026-12-27T23:59Z")));
  assert.deepEqual(new Set(first), new Set(SEED));
});
test("hidden categories, multiple assignments and house order are respected", () => {
  const pieces = [{ ...SEED[0], cats: ["Custom", "Rings", "rings", "Earrings"] }];
  assert.deepEqual(
    categoryChoices(pieces, ["Earrings", "Rings", "Necklaces"], { earrings: false }),
    ["Rings", "Custom"],
  );
});
test("thumbnails preserve dimensions, originals and external image URLs", () => {
  const url = "/api/media/one?w=240&h=320";
  assert.equal(thumbnailUrl(url), url + "&size=thumb");
  assert.equal(thumbnailUrl("https://store.invalid/file.jpg"), "https://store.invalid/file.jpg");
  assert.equal(coverUrl({ ...SEED[0], coverUrl: "/custom.webp" }), "/custom.webp");
  assert.match(heroSources("/images/hero-1.jpg")!, /1440w/);
  assert.equal(heroSources("/images/custom.jpg"), undefined);
});
test("shared links retain photo selection and handle malformed indexes", () => {
  const url = new URL(pieceShareUrl("item & 1", 2));
  assert.equal(url.origin, "https://www.gobindajewels.in");
  assert.deepEqual(parsePieceShare(url.search), { piece: "item & 1", photo: 2 });
  assert.equal(parsePieceShare("?piece=test&photo=-1").photo, 0);
  const wa = new URL(whatsAppProductUrl(SEED[0], 1));
  assert.equal(wa.hostname, "wa.me");
  assert.ok(wa.searchParams.get("text")?.includes(pieceShareUrl(SEED[0].id, 1)));
});
