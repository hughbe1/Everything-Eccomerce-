// npm run dashboards:screenshots
// Phone-width (390 px) screenshots of each dashboard in the local Metabase, saved to
// dashboards/screenshots/<key>.png. Needs: npx playwright install chromium (once).
import { chromium } from "playwright";
import { join } from "node:path";
import { DATA_DIR } from "../src/db.ts";
import { dashboards } from "./definitions.ts";
import { MB_URL, loadState, login, waitForMetabase } from "./metabase.ts";

await waitForMetabase();
const state = loadState();
const session = await login(state);
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const url = new URL(MB_URL);
  await context.addCookies([{ name: "metabase.SESSION", value: session, domain: url.hostname, path: "/", httpOnly: true, sameSite: "Lax" }]);
  const page = await context.newPage();
  for (const d of dashboards) {
    const id = state.dashboards[d.key];
    if (!id) throw new Error(`Dashboard ${d.key} not synced yet: run npm run dashboards:sync`);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${MB_URL}/dashboard/${id}?store=sleep`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-testid='dashcard']", { timeout: 60_000 });
    // Let every card finish its query, then grow the viewport to the dashboard's full height
    // (Metabase scrolls inside its own container, so a normal full-page shot would cut it off).
    await page.waitForFunction(() => document.querySelectorAll("[data-testid='loading-indicator']").length === 0, null, { timeout: 60_000 });
    const height = await page.evaluate(() => {
      const grid = document.querySelector("[data-testid='dashboard-grid']") ?? document.querySelector(".react-grid-layout");
      const top = grid ? grid.getBoundingClientRect().top : 0;
      return Math.ceil(top + (grid?.scrollHeight ?? document.body.scrollHeight) + 40);
    });
    await page.setViewportSize({ width: 390, height: Math.min(Math.max(height, 844), 12000) });
    await page.waitForTimeout(1500);
    await page.waitForFunction(() => document.querySelectorAll("[data-testid='loading-indicator']").length === 0, null, { timeout: 60_000 });
    const file = join(DATA_DIR, "dashboards", "screenshots", `${d.key}.png`);
    await page.screenshot({ path: file });
    console.log(`${d.title.padEnd(40)} ${file}`);
  }
} finally {
  await browser.close();
}
