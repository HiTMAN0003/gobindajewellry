import { chromium } from "playwright";
export const base = `http://127.0.0.1:${Number(process.env.LOCAL_PORT || 8081)}/`;
export const launch = () =>
  chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--disable-dev-shm-usage", "--disable-gpu"],
  });
export async function createPage(browser, width, height, options = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    serviceWorkers: "block",
    hasTouch: width < 800,
    ...options,
  });
  await ctx.route("**/*", (route) =>
    route.request().url().startsWith(base)
      ? route.continue()
      : route.fulfill({ status: 200, contentType: "text/javascript", body: "" }),
  );
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  page.setDefaultNavigationTimeout(90000);
  return page;
}
