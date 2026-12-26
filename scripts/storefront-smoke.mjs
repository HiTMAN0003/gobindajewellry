import assert from "node:assert/strict";
import { base, launch, createPage } from "./storefront-browser.mjs";
const browser = await launch();
const errors = [];
try {
  const page = await createPage(browser, 360, 640, { reducedMotion: "reduce" });
  page.on("pageerror", (err) => errors.push(err.message));
  const button = (name) => page.getByRole("button", { name, exact: true });
  const back = () => page.evaluate(() => history.back());
  const dialog = page.locator(".lightbox-scrim[open]");
  const cards = page.locator(".gallery-grid .jewel-card");
  const search = page.getByRole("combobox", { name: "Search jewellery" });
  async function layout(width, height) {
    await page.setViewportSize({ width, height });
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
      `overflow at ${width}px`,
    );
  }
  await page.goto(base);
  await button("Play slideshow").waitFor();
  await layout(320, 640);
  await layout(360, 640);
  await button("Show image 3").tap();
  await page.locator('[aria-label="Show image 3"][aria-current="true"]').waitFor();
  const menu = page.getByRole("dialog", { name: "Store menu" });
  for (const close of [back, () => page.keyboard.press("Escape")]) {
    await button("Open menu").tap();
    await menu.waitFor();
    await close();
    await menu.waitFor({ state: "hidden" });
    await page.waitForFunction(
      () => document.activeElement?.getAttribute("aria-label") === "Open menu",
    );
  }
  console.log("Mobile navigation, focus and reduced motion passed");
  let release;
  const held = new Promise((resolve) => {
    release = resolve;
  });
  await page.route("**/images/silver-payal.jpg", async (route) => {
    await held;
    await route.continue();
  });
  await search.fill("पायल");
  await page.getByRole("option").first().waitFor();
  await search.press("ArrowDown");
  await search.press("Enter");
  await dialog.waitFor();
  try {
    await page.waitForFunction(
      () => document.querySelector(".lightbox-frame img[aria-hidden=true]")?.naturalWidth > 0,
    );
    assert.equal(await dialog.getAttribute("aria-label"), "Payal of Bells");
  } finally {
    release();
  }
  await page.waitForFunction(() => {
    const img = document.querySelector(".lightbox-frame img:not([aria-hidden])");
    return (
      img?.naturalWidth &&
      getComputedStyle(img).opacity === "1" &&
      !document.querySelector(".lightbox-frame img[aria-hidden=true]")
    );
  });
  const share = new URL(
    await page.getByRole("link", { name: "Share on WhatsApp" }).getAttribute("href"),
  );
  assert.equal(share.hostname, "wa.me");
  assert.ok(
    share.searchParams.get("text").includes("https://www.gobindajewels.in/?piece=j14#gallery"),
  );
  await button("View full size").tap();
  await button("Zoom in").tap();
  await button("Reset zoom").tap();
  await back();
  await button("Close image viewer").waitFor({ state: "hidden" });
  await dialog.waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  console.log("Hindi search, photo placeholder, sharing, zoom and Back passed");
  await button("Clear filters").click();
  await button("Silver").tap();
  await button("Rings").tap();
  await page.getByText("1 piece", { exact: true }).waitFor();
  assert.equal(await cards.count(), 1);
  assert.match(await cards.first().textContent(), /Sterling Cocktail Ring/);
  await search.fill("ring");
  await page.getByRole("option").first().waitFor();
  await search.press("Escape");
  assert.equal(await button("Rings").getAttribute("aria-pressed"), "true");
  await button("Clear filters").click();
  await cards.nth(13).evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await cards.nth(14).waitFor();
  assert.equal(await cards.count(), 15);
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll(".jewel-card"))
      .slice(-3)
      .every((c) => c.querySelector("img")?.naturalWidth > 0),
  );
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 810],
  ])
    await layout(width, height);
  console.log("All six viewport widths, combined filters and pagination passed");
  await cards.first().click();
  await page.getByRole("dialog", { name: "Sterling Cocktail Ring" }).waitFor();
  await dialog.locator("section button").first().click();
  await page.waitForFunction(
    () =>
      document.querySelector(".lightbox-scrim[open]")?.getAttribute("aria-label") !==
      "Sterling Cocktail Ring",
  );
  await back();
  await page.getByRole("dialog", { name: "Sterling Cocktail Ring" }).waitFor();
  await button("Close").click();
  await dialog.waitFor({ state: "hidden" });
  await page.goto(base + "?piece=j2&photo=99#gallery");
  await page.getByRole("dialog", { name: "Kundan Bridal Suite" }).waitFor();
  assert.equal(await page.evaluate(() => history.state.gobindaPiece.photo), 0);
  await back();
  await dialog.waitFor({ state: "hidden" });
  assert.equal(new URL(page.url()).searchParams.has("piece"), false);
  await page.goto(base + "admin");
  await page.waitForURL((url) => url.pathname === "/login", { timeout: 20000 });
  assert.deepEqual(errors, []);
  console.log(
    "Related pieces, deep links, anonymous admin redirect and runtime error checks passed",
  );
} finally {
  await browser.close();
}
