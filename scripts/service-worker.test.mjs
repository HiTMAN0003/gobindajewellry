import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const script = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
function worker() {
  const handlers = {};
  const origin = "https://store.invalid";
  const stores = new Map();
  const caches = {
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
    open: async (name) => {
      if (!stores.has(name)) stores.set(name, new Map());
      const map = stores.get(name);
      return {
        keys: async () => Array.from(map.keys(), (url) => new Request(url)),
        match: async (req) => map.get(req.url)?.clone(),
        put: async (req, res) => map.set(req.url, res.clone()),
        delete: async (req) => map.delete(req.url),
      };
    },
  };
  let network;
  let requests = 0;
  const self = {
    location: { origin },
    clients: { claim() {} },
    addEventListener: (event, cb) => {
      handlers[event] = cb;
    },
  };
  runInNewContext(script, {
    self,
    caches,
    Request,
    Response,
    URL,
    fetch: async () => {
      requests++;
      if (!network) throw new Error("offline");
      const res = new Response(network.body, { headers: network.headers });
      Object.defineProperty(res, "type", { value: "basic" });
      return res;
    },
  });
  return {
    stores,
    caches,
    count: () => requests,
    online(body, policy = "public") {
      network = { body, headers: { "Content-Type": "text/html", "Cache-Control": policy } };
    },
    offline() {
      network = undefined;
    },
    async dispatch(path, options = {}) {
      const pending = [];
      let result;
      const event = {
        request: {
          url: new URL(path, origin).href,
          method: "GET",
          mode: "navigate",
          headers: new Headers(),
          ...options,
        },
        respondWith: (promise) => {
          result = promise;
        },
        waitUntil: (promise) => pending.push(promise),
      };
      if (path === "activate") handlers.activate(event);
      else handlers.fetch(event);
      await Promise.all(pending);
      return result;
    },
  };
}
test("online refresh always wins, and product deep links do not replace the offline home", async () => {
  const w = worker();
  w.online("old");
  await w.dispatch("/");
  w.online("new");
  assert.equal(await (await w.dispatch("/")).text(), "new");
  w.online("deep");
  await w.dispatch("/?piece=abc");
  w.offline();
  assert.equal(await (await w.dispatch("/")).text(), "new");
  assert.equal((await worker().dispatch("/")).status, 503);
});
test("private, no-store, authorized, Studio, login, API and install responses stay out of caches", async () => {
  const w = worker();
  w.online("account", "private");
  await w.dispatch("/");
  w.online("rates", "no-store");
  await w.dispatch("/");
  for (const path of [
    "/admin",
    "/login",
    "/api/media/one",
    "/auth/test",
    "/?install=1&platform=ios",
    "https://elsewhere.invalid/",
  ])
    assert.equal(await w.dispatch(path), undefined);
  assert.equal(await w.dispatch("/", { method: "POST" }), undefined);
  assert.equal(
    await w.dispatch("/", { headers: new Headers({ authorization: "test" }) }),
    undefined,
  );
  assert.equal(w.stores.size, 0);
});
test("hashed bundles are reused and a failed cache does not break an online request", async () => {
  const w = worker();
  w.online("bundle");
  const asset = { mode: "cors", destination: "script" };
  await w.dispatch("/assets/app-abcdef12.js", asset);
  await w.dispatch("/assets/app-abcdef12.js", asset);
  assert.equal(w.count(), 1);
  w.caches.open = async () => {
    throw new Error("storage unavailable");
  };
  w.online("still works");
  assert.equal(await (await w.dispatch("/")).text(), "still works");
});
test("assets have a size bound and activation preserves unrelated caches", async () => {
  const w = worker();
  await w.caches.open("gobinda-shell-v1");
  await w.caches.open("gobinda-unrelated");
  await w.dispatch("activate");
  assert.deepEqual([...w.stores.keys()], ["gobinda-unrelated"]);
  w.online("image");
  for (let i = 0; i < 98; i++)
    await w.dispatch("/images/" + i + ".jpg", { mode: "cors", destination: "image" });
  const cache = w.stores.get("gobinda-assets-v2");
  assert.equal(cache.size, 96);
  assert.equal(cache.has("https://store.invalid/images/0.jpg"), false);
});
