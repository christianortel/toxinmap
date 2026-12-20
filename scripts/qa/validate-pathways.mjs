// Start the local preview first. Forecasts are deterministic fixtures, never live requests.
import assert from "node:assert/strict";
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";
import receiving from "../../public/data/receiving.json" with { type: "json" };
import sites from "../../public/data/tri-facilities.json" with { type: "json" };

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
const requests = [];
const btn = (scope, name) => scope.getByRole("button", { name, exact: true });
const field = (scope, name) => scope.getByLabel(name, { exact: true });
const snap = (page, name) =>
  page.screenshot({ path: output + "/pathways-" + name + ".png" });

function forecast(lat, lng) {
  const start = Date.parse("2026-08-01T12:00:00Z");
  return {
    lat,
    lng,
    source: "NWS",
    url: "https://api.weather.gov/gridpoints/PBZ/77,66",
    updatedAt: new Date(start).toISOString(),
    hours: Array.from({ length: 24 }, (_, i) => ({
      time: new Date(start + i * 3600000).toISOString(),
      from: [270, 180, 90, 0][i % 4],
      mph: 10 + i,
    })),
  };
}

async function open(url, mobile = false) {
  const page = await browser.newPage({
    baseURL,
    reducedMotion: "reduce",
    isMobile: mobile,
    hasTouch: mobile,
    permissions: [],
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 900 },
  });
  page.setDefaultTimeout(20000);
  page.on("pageerror", (error) => errors.push(error.stack ?? error.message));
  page.on("console", (m) => {
    if (m.type() === "error" && /shader|react error|hydration/i.test(m.text()))
      errors.push(m.text());
  });
  await page.route("**/api/wind?**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    requests.push({
      query: Object.fromEntries(url.searchParams),
      referrer: request.headers().referer,
    });
    if (requests.length === 1)
      return route.fulfill({ status: 503, json: { error: "Fixture outage" } });
    return route.fulfill({
      json: forecast(
        Number(url.searchParams.get("lat")),
        Number(url.searchParams.get("lng")),
      ),
    });
  });
  await page.goto(url, { timeout: 90000 });
  return page;
}

// Verify the separate overlay is actually drawing the selected path on the globe.
async function painted(page, mode) {
  await page.waitForFunction(
    (air) => {
      const canvas = document.querySelector("canvas.flow-canvas");
      if (!canvas?.width || !canvas.height) return false;
      const pixels = canvas
        .getContext("2d")
        .getImageData(0, 0, canvas.width, canvas.height).data;
      let count = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] < 220) continue;
        if (
          air
            ? pixels[i] > 235 && pixels[i + 1] > 150 && pixels[i + 2] < 140
            : pixels[i] < 125 && pixels[i + 1] > 210 && pixels[i + 2] > 240
        )
          count++;
        if (count >= 24) return true;
      }
      return false;
    },
    mode === "air",
    { timeout: 30000, polling: 300 },
  );
}

async function desktop() {
  const page = await open("/?example=pittsburgh&flow=air");
  const panel = page.locator(".path-panel.air");
  await panel.locator(".path-detail").waitFor();
  assert.match(await panel.locator("h2").innerText(), /Pittsburgh/);
  assert.match(await panel.locator(".path-warning").innerText(), /exposure/i);
  await painted(page, "air");
  await snap(page, "wind");
  await btn(page, "Play paths").click();
  await btn(page, "Pause paths").click();
  const dial = field(panel, "Wind from bearing");
  await dial.press("Home");
  await dial.press("Shift+ArrowRight");
  assert.equal(await dial.getAttribute("aria-valuenow"), "15");
  await dial.press("Home");
  await panel
    .locator(".wind-input strong")
    .filter({ hasText: "N → S" })
    .waitFor();
  const speed = field(panel, "Wind speed in mph");
  await speed.press("Home");
  await panel
    .locator(".path-detail")
    .getByText(/calm throughout/)
    .waitFor();
  assert.match(
    await panel.locator(".path-result strong").innerText(),
    /^0 of [1-9]/,
  );
  await speed.press("ArrowRight");
  await btn(panel, "6 hr").click();
  await field(panel, "Distance from path to pin").selectOption("0.25");
  await field(panel, "Facility search radius").selectOption("25");
  await field(panel, "Trace a chemical").selectOption("benzene");
  await panel.locator(".path-pounds").filter({ hasText: "Benzene" }).waitFor();
  assert.equal(
    requests.length,
    0,
    "Manual wind should never request a forecast",
  );
  await btn(panel, "NWS forecast").click();
  await panel
    .getByRole("alert")
    .filter({ hasText: /Wind forecast unavailable/ })
    .waitFor();
  await btn(panel, "Retry").click();
  const start = field(panel, "Forecast start hour");
  await start.waitFor();
  assert.equal(requests.length, 2);
  for (const { query, referrer } of requests) {
    assert.deepEqual(query, { lat: "40.4", lng: "-80.0" });
    assert.equal(referrer, undefined);
  }
  assert.deepEqual(await panel.locator(".wind-strip span").allTextContents(), [
    "10",
    "11",
    "12",
    "13",
    "14",
    "15",
  ]);
  await start.press("ArrowRight");
  await panel
    .locator(".wind-input strong")
    .filter({ hasText: "S → N" })
    .waitFor();
  assert.equal(
    await panel.locator(".wind-strip span").first().textContent(),
    "11",
  );
  await start.press("End");
  await btn(panel, "12 hr").click();
  assert.equal(await start.inputValue(), "12");
  assert.equal(await panel.locator(".wind-strip span").count(), 12);
  const title = panel.locator(".path-detail>b");
  const source = await title.textContent();
  await panel.locator(".pass-bars button").first().click();
  assert.equal(await start.inputValue(), "0");
  assert.equal(await title.textContent(), source);
  await panel.locator(".pass-bars button").last().click();
  assert.equal(await title.textContent(), source);
  await btn(panel, "Isolate path").click();
  await btn(panel, "Show other paths").click();
  await btn(panel, "Fit path").click();
  await painted(page, "air");
  await snap(page, "forecast-fixture");
  await btn(panel, "Set wind").click();
  assert.equal(await speed.inputValue(), "1");
  assert.equal(await dial.getAttribute("aria-valuenow"), "0");
  await page.close();
}

async function mobile() {
  const page = await open("/?nearby=1", true);
  const finder = field(page, "Find a city or ZIP");
  await finder.fill("08066");
  await page.locator(".atlas-list-row").filter({ hasText: "ZIP 08066" }).tap();
  await btn(page, "Trace water").tap();
  const panel = page.locator(".path-panel.water");
  await panel.locator(".path-detail").waitFor();
  assert.match(await panel.locator("h2").innerText(), /08066/);
  assert.match(
    await panel.locator(".path-warning").innerText(),
    /drinking water/i,
  );
  const id = "08066MBLLCBILLI",
    chemical = "nitrate-compounds-aqueous";
  const name = sites.rows.find((row) => row[0] === id)[1];
  const substance = sites.dictionary.find((c) => c.id === chemical).name;
  const water = receiving.sites[id].find((s) => s.name === "DELAWARE RIVER");
  assert.equal(water.chemicals[chemical], 289441);
  await field(panel, "Facility search radius").selectOption("10");
  await field(panel, "Trace a chemical").selectOption(chemical);
  await panel.locator(".path-row").filter({ hasText: name }).tap();
  const detail = panel.locator(".path-detail");
  await detail
    .locator(".path-pounds")
    .filter({ hasText: "289,441 lb" })
    .waitFor();
  await detail
    .getByText("Reported to DELAWARE RIVER", { exact: true })
    .waitFor();
  await detail.locator("summary").tap();
  await detail
    .getByText("DELAWARE RIVER · 289,441 lb", { exact: true })
    .waitFor();
  await painted(page, "water");
  await snap(page, "river");
  await btn(detail, "Chemicals & effects").tap();
  const report = page.locator(".site-record");
  await report.getByRole("heading", { name: substance, exact: true }).waitFor();
  assert.match(
    await report.locator(".record-date").innerText(),
    new RegExp(name),
  );
  assert.deepEqual(await report.locator(".effect-card h3").allTextContents(), [
    "People",
    "Wildlife",
  ]);
  await btn(report, "Facility").tap();
  await btn(report, "Back").tap();
  await panel.locator(".path-detail").waitFor();
  assert.equal(await field(panel, "Trace a chemical").inputValue(), chemical);
  assert.equal(await detail.locator("b").first().textContent(), name);
  await btn(panel, "Wind").tap();
  await page.locator(".path-panel.air .weather-choice").waitFor();
  assert.equal(
    requests.length,
    2,
    "Water and manual mode must not send coordinates",
  );
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.close();
}

try {
  await desktop();
  await mobile();
  assert.deepEqual(errors, []);
  console.log(
    "Pathway overlays, manual wind, forecast failure and retry, rounding, hourly changes, ZIP water filters, mobile reports and return passed",
  );
} catch (error) {
  for (const page of browser.contexts().flatMap((c) => c.pages())) {
    console.log(
      page.url(),
      (await page.locator("body").innerText()).slice(0, 1600),
    );
    await snap(page, "diagnostic-" + page.viewportSize().width).catch(() => {});
  }
  console.log(errors);
  throw error;
} finally {
  await browser.close();
}
