const SHELL = "gobinda-shell-v2";
const ASSETS = "gobinda-assets-v2";
const ROOT = new Request(new URL("/", self.location.origin).href);
const MAX_ASSETS = 96;

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => /^gobinda-(shell|assets)-/.test(key) && key !== SHELL && key !== ASSETS,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .catch(() => undefined)
      .then(() => self.clients.claim()),
  );
});

function cacheable(response) {
  const policy = response.headers.get("cache-control") || "";
  return (
    response.status === 200 &&
    !response.redirected &&
    response.type === "basic" &&
    !/no-store|private/i.test(policy)
  );
}
async function remember(name, key, response) {
  const cache = await caches.open(name);
  await cache.put(key, response);
  if (name === ASSETS) {
    const entries = await cache.keys();
    await Promise.all(
      entries
        .slice(0, Math.max(0, entries.length - MAX_ASSETS))
        .map((entry) => cache.delete(entry)),
    );
  }
}
async function retrieve(name, key) {
  try {
    return await (await caches.open(name)).match(key);
  } catch {
    return undefined;
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    request.headers.has("authorization") ||
    request.headers.has("range")
  )
    return;

  const home =
    request.mode === "navigate" && url.pathname === "/" && !url.searchParams.has("install");
  const asset =
    ["script", "style", "font", "image"].includes(request.destination) &&
    /^\/(assets|images)\//.test(url.pathname);
  if (!home && !asset) return;

  const name = home ? SHELL : ASSETS;
  const key = home ? ROOT : request;
  let write;
  const response = (async () => {
    // Only immutable build assets may bypass an online refresh.
    if (asset && /^\/assets\/[^/]+-[\w-]{8,}\.[a-z0-9]+$/i.test(url.pathname)) {
      const saved = await retrieve(name, key);
      if (saved) return saved;
    }
    try {
      const fresh = await fetch(request);
      if (
        cacheable(fresh) &&
        (!home || (!url.search && /text\/html/i.test(fresh.headers.get("content-type") || "")))
      ) {
        write = remember(name, key, fresh.clone()).catch(() => undefined);
      }
      return fresh;
    } catch (err) {
      const saved = await retrieve(name, key);
      if (saved) return saved;
      if (!home) throw err;
      return new Response(
        "<!doctype html><html lang=en><meta name=viewport content='width=device-width,initial-scale=1'><title>Gobinda Jewellers</title><body><p>You are offline. Reconnect to see current rates and jewellery.</p><a href='/'>Try again</a></body></html>",
        {
          status: 503,
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
        },
      );
    }
  })();
  event.respondWith(response);
  event.waitUntil(response.then(() => write).catch(() => undefined));
});
