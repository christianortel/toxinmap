// npm run qa:atlas with the local app running. Existing Chrome or Playwright Chromium.
import assert from "node:assert/strict";
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";
import releases from "../../src/data/release-atlas.json" with { type: "json" };
import air from "../../src/data/air-monitors.json" with { type: "json" };
import samples from "../../src/data/water-atlas.json" with { type: "json" };
import inventory from "../../src/data/chemical-index.json" with { type: "json" };
import history from "../../src/data/tri-history.json" with { type: "json" };

const baseURL = process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:3000";
const output = process.env.ATLAS_QA_OUTPUT ?? "output/playwright";
mkdirSync(output, { recursive: true });
const formatPounds = (value) =>
  value.toLocaleString("en-US", { maximumFractionDigits: 1 }) + " lb";
const timeline = history.snapshots
  .map(({ year, rows }) => ({
    year,
    pounds: rows.reduce((sum, row) => sum + row[3], 0),
  }))
  .concat({ year: 2024, pounds: inventory.meta.pounds });
const ready = (page, minimum = 0, maximum = Infinity) =>
  page.waitForFunction(
    ([min, max]) => {
      const count = Number(
        document.querySelector("canvas[data-visible]")?.dataset.visible,
      );
      return count >= min && count <= max;
    },
    [minimum, maximum],
    { timeout: 30000 },
  );
const checkLink = (page, query) =>
  page.waitForURL(
    (url) =>
      url.pathname === "/" &&
      url.searchParams.size === Object.keys(query).length &&
      Object.entries(query).every(
        ([key, value]) => url.searchParams.get(key) === String(value),
      ),
    { timeout: 10000 },
  );
const chrome =
  process.env.BROWSER_EXECUTABLE_PATH ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({
  executablePath: existsSync(chrome) ? chrome : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
    baseURL,
  });
  const button = (name, target = page) =>
    target.getByRole("button", { name, exact: true });
  const nav = (name, target = page) =>
    button(name, target.getByRole("navigation", { name: "Views" }));
  const layerCount = (target = page) =>
    target.getByRole("switch", { checked: true }).count();
  const overview = page.locator(".release-story");
  const topRank = page.locator(".rank-name").first();
  const search = page.getByRole("textbox", { name: /Search places/ });
  const snap = (name) =>
    page.screenshot({ path: output + "/atlas-" + name + ".png" });
  const heading = (name) =>
    page.getByRole("heading", { name, exact: true }).waitFor({ timeout: 6000 });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /shader|react error|hydration/i.test(message.text())
    )
      errors.push(message.text());
  });
  await page.goto("/", { timeout: 90000 });
  await ready(page, 2000);
  await page.waitForLoadState("networkidle", { timeout: 20000 });
  // The release lights should be vivid when other evidence layers are off.
  const brightPixels = await page
    .locator("canvas[data-visible]")
    .evaluate((canvas) => {
      const data = canvas
        .getContext("2d")
        .getImageData(0, 0, canvas.width, canvas.height).data;
      let count = 0;
      for (let i = 0; i < data.length; i += 4)
        if (
          data[i] > 225 &&
          data[i + 1] < 145 &&
          data[i + 2] < 110 &&
          data[i + 3] > 175
        )
          count++;
      return count;
    });
  assert(brightPixels > 200, "Missing bright industrial release markers");
  await snap("desktop");

  await button("Map layers").click();
  await heading("Map layers");
  assert.equal(await layerCount(), 1);
  const industrial = page.getByRole("switch", { name: "Industrial releases" });
  assert.equal(await industrial.getAttribute("aria-checked"), "true");
  await button("Show all layers").click();
  assert.equal(await layerCount(), 6);
  await industrial.click();
  assert.equal(await layerCount(), 5);
  await ready(page, 15, samples.length + air.sites.length + 12);
  await button("ToxinMap home").click();
  await ready(page, 2000);

  // Use the visible Colorado study as the canvas test target. Locate its green center
  // rather than relying on a React event or the internal record selection handler.
  await nav("Wildlife studies").click();
  await heading("Wildlife studies");
  await ready(page, 1, 12);
  const point = await page
    .locator("canvas[data-visible]")
    .evaluate((canvas) => {
      const x = 730,
        y = 345,
        w = 120;
      const pixels = canvas.getContext("2d").getImageData(x, y, w, 104).data;
      for (let i = 0; i < pixels.length; i += 4)
        if (
          pixels[i] < 120 &&
          pixels[i + 1] > 205 &&
          pixels[i + 2] > 135 &&
          pixels[i + 2] < 195 &&
          pixels[i + 3] > 235
        )
          return [x + ((i / 4) % w), y + Math.floor(i / (w * 4))];
      return null;
    });
  assert(point, "Boulder marker should be visible");
  await page.mouse.move(...point);
  await page.locator(".atlas-tooltip").getByText("White suckers").waitFor();
  await snap("hover");
  await page.mouse.click(...point);
  await heading("White suckers");
  await checkLink(page, { record: "boulder-white-suckers" });
  await page.reload();
  await ready(page, 1);
  await heading("White suckers");
  await button("Close record").click();
  await button("ToxinMap home").click();
  await ready(page, 2000);

  const timeSteps = page.getByRole("group", { name: "EPA reporting year" });
  assert.equal(await timeSteps.getByRole("button").count(), 10);
  await button("Show daily average").click();
  const daily = inventory.meta.pounds / 366 / 1e6;
  assert.equal(
    await overview.locator(".big-mass strong").textContent(),
    daily.toLocaleString("en-US", { maximumSignificantDigits: 3 }),
  );
  await button("Show annual total").click();

  // Observe every playback step and its independent annual total. No fixed
  // sleep is needed, and a skipped year cannot pass by showing the last frame.
  await button("Play timeline").click();
  for (const { year, pounds } of timeline) {
    await timeSteps
      .getByRole("button", { name: String(year), pressed: true })
      .waitFor({ timeout: 8000 });
    await checkLink(page, year === 2024 ? {} : { period: year });
    assert(
      (await overview.locator(".big-mass").getAttribute("title")).startsWith(
        formatPounds(pounds),
      ),
      "Incorrect total for " + year,
    );
  }
  await button("Pause timeline").click();
  await button("2019").click();
  await checkLink(page, { period: 2019 });
  const [county, , , pounds] = history.snapshots.find(
    (row) => row.year === 2019,
  ).rows[1];
  const historical = history.counties[county];
  await page.locator(".rank-row").nth(1).click();
  await checkLink(page, { period: 2019, record: historical.id });
  await page.reload();
  await ready(page, 1);
  await heading(historical.county + ", " + historical.state);
  assert.match(await page.locator(".record-date").innerText(), /2019/);
  assert.equal(
    await page.locator(".mass-number").textContent(),
    formatPounds(pounds),
  );
  assert.equal(await page.locator(".chemical-fact").count(), 0);
  const plot = page.locator(".trend-plot button");
  assert.equal(await plot.count(), 10);
  await plot.last().click();
  await checkLink(page, { record: historical.id });
  assert.match(await page.locator(".record-date").innerText(), /2024/);
  await plot.nth(4).click();
  await checkLink(page, { period: 2019, record: historical.id });
  await button("Close record").click();
  await button("2024").click();
  await checkLink(page, {});
  const state = page.getByRole("combobox", { name: "Reporting area" });
  await state.selectOption("UT");
  assert.equal(await topRank.getAttribute("title"), "Salt Lake County, UT");
  await button("View all rankings").click();
  await heading("Release hotspots");
  await page
    .getByPlaceholder("Filter by county or state code")
    .fill("Salt Lake");
  assert.equal(await page.locator(".rank-row").count(), 1);
  await button("Close panel").click();
  await state.selectOption("");
  await ready(page, 2000);
  for (const [medium, key] of [
    ["Air", "air"],
    ["Water", "water"],
    ["Land", "land"],
    ["Total", "pounds"],
  ]) {
    await button(medium).click();
    const first = releases.areas.reduce((a, b) => (a[key] > b[key] ? a : b));
    assert.equal(
      await topRank.getAttribute("title"),
      first.county + ", " + first.state,
    );
  }
  await page.locator(".rank-row").nth(1).click();
  await heading("Salt Lake County, UT");
  await page.getByText("Top chemicals · all media").waitFor();
  const countyRows = page.locator(".chemical-fact");
  assert.equal(await countyRows.count(), 5);
  const totalCategories =
    inventory.rows[inventory.countyIds.indexOf("ut-salt-lake")].length / 5;
  await button("See all " + totalCategories + " categories").click();
  assert.equal(await countyRows.count(), totalCategories);
  await page
    .getByRole("textbox", { name: "Filter county chemicals" })
    .fill("benzene");
  await countyRows.getByText("Benzene", { exact: true }).click();
  await heading("Benzene");
  await checkLink(page, { compound: "benzene" });
  await button("Air").click();
  const benzeneIndex = inventory.dictionary.findIndex(
    (c) => c.id === "benzene",
  );
  const airLeaders = inventory.rows
    .map((row, i) => {
      const offset = row.findIndex((v, j) => j % 5 === 0 && v === benzeneIndex);
      return {
        id: inventory.countyIds[i],
        air: offset === -1 ? 0 : row[offset + 2] / 1000,
      };
    })
    .sort((a, b) => b.air - a.air);
  const leader = airLeaders[0];
  const area = releases.areas.find((a) => a.id === leader.id);
  assert.equal(
    await topRank.getAttribute("title"),
    area.county + ", " + area.state,
  );
  await page.locator(".rank-row").first().click();
  await checkLink(page, {
    compound: "benzene",
    record: leader.id,
    medium: "air",
  });
  await page
    .locator(".selected-chemical")
    .getByText(formatPounds(leader.air), { exact: false })
    .waitFor();
  await page.reload();
  await ready(page, 1);
  await heading(area.county + ", " + area.state);
  await page
    .locator(".selected-chemical")
    .getByText(formatPounds(leader.air), { exact: false })
    .waitFor();
  await page
    .locator(".selected-chemical")
    .getByText("Benzene", { exact: true })
    .waitFor();
  await button("Close record").click();
  await button("Switch to night").click();
  await button("Switch to satellite").click();

  await nav("Chemical index").click();
  await heading("Chemical index");
  const chemicals = page.locator(".chemical-row");
  const filter = page.getByRole("textbox", { name: "Filter chemical index" });
  await page
    .getByRole("combobox", { name: "Sort chemicals" })
    .selectOption("counties");
  const widest = inventory.national.reduce(
    (best, n, i) => (n[4] > inventory.national[best][4] ? i : best),
    0,
  );
  assert.equal(
    await chemicals.first().getAttribute("title"),
    inventory.dictionary[widest].fullName,
  );
  await button("PFAS only").click();
  await page.getByRole("button", { name: /Show more .* left/ }).click();
  assert.equal(await chemicals.count(), inventory.meta.pfasCategories);
  await filter.fill("1763-23-1");
  assert.equal(await chemicals.count(), 1);
  await chemicals.getByText("PFOS", { exact: true }).click();
  await heading("PFOS");
  await checkLink(page, { compound: "pfos" });
  const pfosIndex = inventory.dictionary.findIndex((c) => c.id === "pfos");
  assert.equal(
    await page.locator(".rank-row").count(),
    inventory.national[pfosIndex][4],
  );
  await ready(page, 1, inventory.national[pfosIndex][4]);
  await snap("pfos");
  await button("Close panel").click();
  // The global search also finds water samples. These must not be merged
  // into the separate 2024 industrial release results of the same name.
  await search.fill("PFOS");
  await search.press("Enter");
  await heading("PFOS");
  await checkLink(page, {});
  await page.getByText(/matching air, water and wildlife records/).waitFor();
  await page.locator(".atlas-list-row").first().click();
  await page
    .getByText(/USGS reported/)
    .first()
    .waitFor();
  await button("Close record").click();
  await search.fill("Chicago");
  await search.press("Enter");
  await heading("Chicago");
  await button("10 mi").click();
  await page.getByText(/matching records within 10 miles/).waitFor();
  await page.waitForTimeout(650);
  await page.waitForLoadState("networkidle", { timeout: 25000 });
  await snap("chicago");
  await button("ToxinMap home").click();
  await ready(page, 2000);
  await page.mouse.move(810, 460);
  await page.mouse.down();
  await page.mouse.move(945, 488, { steps: 6 });
  await page.mouse.up();
  await page.mouse.move(320, 65);
  await page.waitForFunction(
    () =>
      !document
        .querySelector(".earth-coordinates")
        ?.textContent.includes("97.60"),
  );
  await button("Reset camera").click();
  await page.waitForFunction(() =>
    document.querySelector(".earth-coordinates")?.textContent.includes("97.60"),
  );
  // An unmarked location in Canada, away from the dense U.S. release layer.
  await page.mouse.click(795, 190);
  await heading("Nearby records");
  await button("Close panel").click();

  const mobile = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  mobile.on("pageerror", (error) => errors.push(error.message));
  await mobile.goto("/", { timeout: 90000 });
  await mobile.waitForLoadState("networkidle");
  await ready(mobile, 2000);
  await mobile.screenshot({ path: output + "/atlas-mobile.png" });
  await button("Show release overview", mobile).tap();
  await button("Water", mobile).tap();
  assert.equal(
    await button("Water", mobile).getAttribute("aria-pressed"),
    "true",
  );
  await button("Close overview", mobile).tap();
  await nav("Chemical index", mobile).tap();
  await mobile
    .getByRole("textbox", { name: "Filter chemical index" })
    .fill("71-43-2");
  await mobile
    .locator(".chemical-row")
    .getByText("Benzene", { exact: true })
    .tap();
  await checkLink(mobile, { compound: "benzene" });
  await button("View map", mobile).tap();
  await mobile.locator(".resume-map").tap();
  await mobile.locator(".rank-row").first().tap();
  await mobile
    .locator(".selected-chemical")
    .getByText("Benzene", { exact: true })
    .waitFor();
  await button("Close record", mobile).tap();
  await nav("Wildlife studies", mobile).tap();
  assert.equal(await mobile.locator(".atlas-list-row").count(), 12);
  await mobile
    .locator(".atlas-list-row")
    .filter({ hasText: "African clawed frogs" })
    .tap();
  await mobile.getByText(/four developed ovaries/).waitFor();
  await mobile.screenshot({ path: output + "/atlas-frogs.png" });
  await mobile.getByRole("button", { name: "Close record" }).tap();
  await button("ToxinMap home", mobile).tap();
  await button("Map layers", mobile).tap();
  assert.equal(await layerCount(mobile), 1);
  await mobile.getByRole("switch", { name: "PFAS in tap water" }).tap();
  assert.equal(await layerCount(mobile), 2);
  assert.equal(new Set(samples.map((s) => s.id)).size, samples.length);
  assert.equal(releases.areas.length, 2306);
  assert.deepEqual(errors, []);
  console.log(
    "Atlas desktop, mobile touch, release lights, hover, 10-year playback, deep links, county inventories, chemical index, PFOS, rankings, radius, layers, search and rotation passed",
  );
} catch (error) {
  for (const context of browser.contexts()) {
    const page = context.pages()[0];
    if (page) {
      console.log(
        page.url(),
        (await page.locator("body").innerText()).slice(0, 410),
      );
      await page
        .screenshot({
          path:
            output + "/atlas-diagnostic-" + page.viewportSize().width + ".png",
        })
        .catch(() => {});
    }
  }
  console.log(errors);
  throw error;
} finally {
  await browser.close();
}
