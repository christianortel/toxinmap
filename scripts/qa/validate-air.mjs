import assert from "node:assert/strict";
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";
import data from "../../src/data/air-monitors.json" with { type: "json" };

const baseURL =
  process.env.SMOKE_BASE_URL ?? process.env.BASE_URL ?? "http://127.0.0.1:3000";
const output = process.env.ATLAS_QA_OUTPUT ?? "output/playwright";
mkdirSync(output, { recursive: true });
const chrome =
  process.env.BROWSER_EXECUTABLE_PATH ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({
  executablePath: existsSync(chrome) ? chrome : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];

// Vertical scrolling is expected in the rail. Long labels and readings should wrap.
async function checkLayout(page, stage) {
  const clipped = await page.evaluate(() => {
    const bad = [];
    if (document.documentElement.scrollWidth > innerWidth + 1)
      bad.push("document");
    const rail = document.querySelector(".atlas-rail");
    const bounds = rail.getBoundingClientRect();
    if (bounds.top < -1 || bounds.bottom > innerHeight + 1 || !bounds.height)
      bad.push("rail height");
    for (const el of [
      rail,
      ...rail.querySelectorAll(
        ".atlas-panel, .air-filter, select, input, h2, h3, .station-id, .air-value, button",
      ),
    ]) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (
        r.left < Math.max(0, bounds.left) - 1 ||
        r.right > Math.min(innerWidth, bounds.right) + 1 ||
        el.scrollWidth > el.clientWidth + 1
      )
        bad.push(el.className + " " + el.textContent.slice(0, 50));
    }
    return bad;
  });
  assert.deepEqual(clipped, [], "Clipping on " + stage);
  await page.screenshot({ path: output + "/air-" + stage + ".png" });
}

async function exercise(device, viewport) {
  const mobile = device !== "desktop";
  const page = await browser.newPage({
    baseURL,
    viewport,
    reducedMotion: "reduce",
    isMobile: mobile,
    hasTouch: mobile,
    permissions: [],
  });
  page.setDefaultTimeout(20000);
  page.on("pageerror", (error) => errors.push(error.stack ?? error.message));
  page.on("console", (m) => {
    if (m.type() === "error" && /shader|react error|hydration/i.test(m.text()))
      errors.push(m.text());
  });
  const press = (control) => (mobile ? control.tap() : control.click());
  const panel = page.locator(".atlas-rail .atlas-panel");
  const rows = panel.locator(".atlas-list-row");
  await page.goto("/?air=1", { timeout: 90000 });
  await panel.getByRole("heading", { name: /^Air monitors\b/i }).waitFor();
  const pollutant = panel.getByLabel("Air pollutant", { exact: true });
  await pollutant.selectOption("88101");
  const search = panel.getByLabel("Find an air station", { exact: true });
  await search.fill("Pittsburgh");
  const [stationId, station, , , , samples] = data.sites.find(
    ([id]) => id === "42-003-0008",
  );
  const [, mean, count] = samples.find(([code]) => code === "88101");
  await rows.first().getByText(station, { exact: true }).waitFor();
  assert.equal(await pollutant.inputValue(), "88101");
  await checkLayout(page, device + "-search");
  await press(rows.first());

  await panel
    .getByRole("heading", { name: "Measured concentrations" })
    .waitFor();
  await panel.getByRole("heading", { name: station, exact: true }).waitFor();
  assert.ok(
    (await panel.locator(".station-id").textContent()).includes(stationId),
  );
  const reading = panel.locator(".air-value").first();
  assert.equal(await reading.locator("strong").textContent(), "PM2.5");
  assert.equal(
    await reading.locator("b").textContent(),
    mean.toLocaleString("en-US", { maximumSignificantDigits: 5 }) +
      " µg/m³ (local)",
  );
  assert.ok(
    (await reading.textContent()).includes(
      count.toLocaleString("en-US") + " observations",
    ),
  );
  assert.match(await reading.locator("small").textContent(), /AQS 88101\b/);
  await reading.scrollIntoViewIfNeeded();
  await checkLayout(page, device + "-measurements");
  await press(
    panel.getByRole("button", { name: "Find facilities near this station" }),
  );

  const air = panel.getByRole("button", {
    name: /^Air monitors\s*\(\s*[1-9][\d,]*\s*\)/i,
  });
  await air.waitFor();
  await checkLayout(page, device + "-facilities");
  await press(air);
  await rows.first().getByText(station, { exact: true }).waitFor();
  assert.match(await rows.first().innerText(), /0\.0 mi\b/);
  await rows.first().scrollIntoViewIfNeeded();
  await checkLayout(page, device + "-nearby");
  await page.close();
}

try {
  await exercise("desktop", { width: 1440, height: 900 });
  await exercise("phone", { width: 390, height: 844 });
  assert.deepEqual(errors, []);
  console.log(
    "Desktop and phone air monitor search, PM2.5 measurements and nearby station results passed",
  );
} catch (error) {
  for (const page of browser.contexts().flatMap((context) => context.pages())) {
    console.log(
      page.url(),
      (await page.locator("body").innerText()).slice(0, 1600),
    );
    await page
      .screenshot({
        path: output + "/air-diagnostic-" + page.viewportSize().width + ".png",
      })
      .catch(() => {});
  }
  console.log(errors);
  throw error;
} finally {
  await browser.close();
}
