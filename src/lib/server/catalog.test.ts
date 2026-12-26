import { test } from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import type { Sql } from "../db";
import { restoreBackupZip } from "./backup";
import { readStorefront } from "./catalog.server";
import { readMedia } from "./media.server";
import { zipStore, unzipStore } from "./zip";

const fixture = {
  kind: "gobinda-jewellers-backup",
  version: 2,
  profile: {
    founderName: "Test",
    founderImage: "/images/founder.jpg",
    heroImages: ["/images/hero-1.jpg"],
  },
  rates: { goldPerTola: 2, silverPerKg: 3, asOf: null },
  pieces: [
    {
      id: "test-1",
      name: "Test ring",
      cat: "Rings",
      metal: "gold",
      audience: "others",
      images: ["/api/media/one?w=320&h=240"],
    },
  ],
  categories: [{ name: "Rings", icon: "/api/media/one", shown: true, sortOrder: 1 }],
  media: [],
};
function archive(manifest: unknown) {
  return zipStore([{ name: "manifest.json", data: Buffer.from(JSON.stringify(manifest)) }]);
}

test("ZIP checks integrity, truncation and ambiguous file names", () => {
  const good = archive(fixture);
  assert.deepEqual(JSON.parse(unzipStore(good)[0].data.toString()), fixture);
  assert.throws(() => unzipStore(good.subarray(0, good.length - 10)));
  const damaged = Buffer.from(good);
  damaged[damaged.indexOf("Test ring")] ^= 1;
  assert.throws(() => unzipStore(damaged), /damaged/);
  const entries = ["manifest.json", "./manifest.json"].map((name) => ({
    name,
    data: Buffer.from("{}"),
  }));
  assert.throws(() => unzipStore(zipStore(entries)), /duplicate/);
});

test("incomplete backups fail before storage writes or SQL", async () => {
  let touched = false;
  const noCommit = async () => {
    touched = true;
  };
  const invalid = [
    { ...fixture, pieces: [...fixture.pieces, ...fixture.pieces] },
    { ...fixture, media: [{ id: "one", file: "missing.jpg" }] },
    { ...fixture, version: 3 },
    { ...fixture, categories: undefined },
  ];
  for (const data of invalid)
    await assert.rejects(
      restoreBackupZip(archive(data), noCommit, async () => {
        touched = true;
        throw new Error("Unexpected storage write");
      }),
    );
  assert.equal(touched, false);
});

test("fresh, restored, failed and empty catalogues use isolated PostgreSQL transactions", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const dir = new URL("../../../migrations/", import.meta.url);
  for (const f of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(await readFile(new URL(f, dir), "utf8"));
  }
  let calls = 0;
  function adapter(client: Pick<PGlite, "query">) {
    return {
      query: async (text: string, params: unknown[] = []) => {
        calls++;
        return (await client.query(text, params)).rows;
      },
    } as Sql;
  }
  const sql = adapter(db);
  const commit = (run: (conn: Sql) => Promise<void>) => db.transaction((tx) => run(adapter(tx)));
  const publicUrl = (key: string) => "https://store.invalid/" + key;
  const initial = await readStorefront(sql);
  assert.equal(calls, 1);
  assert.equal(initial.items.length, 15);
  assert.deepEqual((await db.query("select id from house_pieces")).rows, []);
  await assert.rejects(restoreBackupZip(archive(fixture), commit), /referenced photo/);
  await db.exec(
    "insert into house_media(id,body,thumb_body,thumb_mime) values ('one','YWJj','eHk=','image/webp')",
  );
  await restoreBackupZip(archive(fixture), commit);
  calls = 0;
  const snapshot = await readStorefront(sql);
  assert.equal(calls, 1);
  assert.equal(snapshot.items[0].name, "Test ring");
  assert.equal(snapshot.items[0].audience, "others");
  assert.deepEqual(snapshot.rates, fixture.rates);
  assert.equal(snapshot.categoryIcons.Rings, "/api/media/one");
  const original = await readMedia(sql, "one", false, publicUrl);
  assert.equal(await original.text(), "abc");
  const thumb = await readMedia(sql, "one", true, publicUrl);
  assert.equal(await thumb.text(), "xy");
  assert.equal(thumb.headers.get("content-type"), "image/webp");
  assert.equal(calls, 3);
  assert.equal((await readMedia(sql, "missing", false, publicUrl)).status, 404);
  const broken = {
    ...fixture,
    pieces: [{ ...fixture.pieces[0], name: "Changed" }],
    rates: { ...fixture.rates, asOf: "bad timestamp" },
  };
  await assert.rejects(restoreBackupZip(archive(broken), commit), /timestamp/i);
  assert.deepEqual(await readStorefront(sql), snapshot);
  await db.exec("update house_media set object_key='full.jpg',thumb_object_key='thumb.webp'");
  assert.equal(
    (await readMedia(sql, "one", true, publicUrl)).headers.get("location"),
    publicUrl("thumb.webp"),
  );
  const store = await readStorefront(sql, publicUrl);
  assert.equal(store.items[0].coverUrl, publicUrl("thumb.webp"));
  assert.equal(store.categoryIcons.Rings, publicUrl("full.jpg"));
  assert.deepEqual(store.items[0].images, fixture.pieces[0].images);
  await restoreBackupZip(archive({ ...fixture, pieces: [] }), commit);
  assert.deepEqual((await readStorefront(sql)).items, []);
});
