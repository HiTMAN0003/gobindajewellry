import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { base, launch, createPage } from "./storefront-browser.mjs";

// Unique requested first-party build files, excluding HTML and dynamic requests.
// File sizes on disk deliberately exclude HTTP compression and protocol overhead.
const root = resolve(process.env.STATIC_ROOT || ".vercel/output/static");
const browser = await launch();
try {
  for (const [width, height] of [
    [360, 640],
    [1440, 810],
  ]) {
    const totals = [];
    for (let i = 0; i < Number(process.env.RUNS || 3); i++) {
      const page = await createPage(browser, width, height);
      const files = new Set();
      const errors = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("response", (res) => {
        if (!res.url().startsWith(base)) return;
        if (res.status() >= 400) errors.push([res.status(), res.url()]);
        else files.add(new URL(res.url()).pathname);
      });
      const home = await page.goto(base);
      assert.equal(home.status(), 200);
      await page.waitForSelector("#gallery");
      await page.waitForTimeout(2100);
      const sizes = { js: 0, css: 0, images: 0, fonts: 0, other: 0 };
      let count = 0;
      for (const path of files) {
        const file = statSync(resolve(root, "." + path), { throwIfNoEntry: false });
        if (!file?.isFile()) continue;
        count++;
        const type = path.endsWith(".js")
          ? "js"
          : path.endsWith(".css")
            ? "css"
            : /\.(webp|png|svg|jpg|jpeg|avif|ico)$/i.test(path)
              ? "images"
              : /\.woff2?$/.test(path)
                ? "fonts"
                : "other";
        sizes[type] += file.size;
      }
      const total = Object.values(sizes).reduce((a, b) => a + b, 0);
      totals.push(total);
      const html = (await home.body()).length;
      console.log(JSON.stringify({ width, run: i + 1, html, count, ...sizes, total, errors }));
      if (i === 0) {
        await page.addScriptTag({
          path: fileURLToPath(import.meta.resolve("axe-core/axe.min.js")),
        });
        const issues = await page.evaluate(async () =>
          (
            await window.axe.run({
              runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
            })
          ).violations.map((v) => [v.id, v.nodes.length, v.nodes[0].target]),
        );
        console.log(JSON.stringify({ width, issues }));
        if (process.env.CAPTURE_DIR)
          await page.screenshot({
            path: resolve(process.env.CAPTURE_DIR, `viewport-${width}.png`),
          });
      }
      await page.context().close();
    }
    console.log({ width, median: totals.sort((a, b) => a - b)[Math.floor(totals.length / 2)] });
  }
} finally {
  await browser.close();
}
