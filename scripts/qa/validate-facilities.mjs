// Start the local app first. SMOKE_BASE_URL overrides the default preview.
import assert from "node:assert/strict";
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";
import data from "../../public/data/tri-facilities.json" with { type: "json" };
import towns from "../../public/data/us-places.json" with { type: "json" };
import zips from "../../public/data/zip-points.json" with { type: "json" };

const baseURL = process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:3000";
const output = process.env.ATLAS_QA_OUTPUT ?? "output/playwright";
mkdirSync(output, { recursive: true });

// Compute expectations from the packed snapshot independently of the app.
// Keep EPA's original filing precision until formatting for display.
function facility(id) {
  const row = data.rows.find((r) => r[0] === id);
  assert(row, "Missing facility " + id);
  const [, name, street, city, state, zip, , lat, lng] = row;
  const chemicals = [];
  let pounds = 0;
  for (let i = 11; i < row.length; i += 7) {
    const category = data.dictionary[row[i]];
    const divisor = category.unit === "Grams" ? 453592.37 : 1000;
    const [total, fugitive, stack, water, land, injection] = row
      .slice(i + 1, i + 7)
      .map((amount) => amount / divisor);
    pounds += total;
    chemicals.push({
      ...category,
      pounds: total,
      air: stack + fugitive,
      fugitive,
      stack,
      water,
      land,
      injection,
    });
  }
  const sum = (field) => chemicals.reduce((s, c) => s + c[field], 0);
  return {
    id,
    name,
    street,
    city,
    state,
    zip,
    lat,
    lng,
    pounds,
    air: sum("air"),
    land: sum("land"),
    water: sum("water"),
    chemicals,
  };
}

const mill = facility("04694GRGPCMILLA");
const refinery = facility("08066MBLLCBILLI");
const methanol = mill.chemicals.find((c) => c.id === "methanol");
const dioxin = mill.chemicals.find((c) => c.unit === "Grams");
const benzene = refinery.chemicals.find((c) => c.id === "benzene");
const power = facility("58523NTLPV294CO");
const ammonia = power.chemicals.find((c) => c.id === "ammonia");
const shared = data.rows
  .filter((r) => r[5] === "77983")
  .map((r) => facility(r[0]));
assert.equal(shared.length, 2);
assert.equal(shared[0].lat, shared[1].lat);
assert.equal(shared[0].lng, shared[1].lng);
assert.notEqual(shared[0].id, shared[1].id);
assert.notEqual(shared[0].pounds, shared[1].pounds);
assert.equal(mill.zip, "04694");
assert(methanol.fugitive && methanol.stack && methanol.water && methanol.land);
assert(benzene && refinery.chemicals[0].id !== benzene.id);
assert(dioxin && dioxin.pounds < 0.001);
assert(ammonia.injection > 0 && ammonia.land > ammonia.injection);

const mass = (value) => {
  if (value > 0 && value < 1e-6) return value.toPrecision(3) + " lb";
  return (
    value.toLocaleString("en-US", {
      maximumFractionDigits: value < 0.001 ? 9 : 3,
    }) + " lb"
  );
};
const town = (name, state) =>
  towns.find(([n, s]) => n === name && s === state).slice(2);
// Independent spherical law of cosines to verify the radius, ordering and miles.
function nearby([lat, lng], miles) {
  const r = Math.PI / 180;
  return data.rows
    .map((row) => {
      const dot =
        Math.sin(lat * r) * Math.sin(row[7] * r) +
        Math.cos(lat * r) * Math.cos(row[7] * r) * Math.cos((lng - row[8]) * r);
      return { id: row[0], distance: 3958.76 * Math.acos(Math.min(1, dot)) };
    })
    .filter((f) => f.distance <= miles)
    .sort((a, b) => a.distance - b.distance);
}
const button = (scope, name) =>
  scope.getByRole("button", { name, exact: true });
const ready = (page, minimum = 1) =>
  page.waitForFunction(
    (min) =>
      Number(document.querySelector("canvas[data-visible]")?.dataset.visible) >=
      min,
    minimum,
    { timeout: 30000 },
  );
const imagery = new WeakMap();
async function snap(page, name) {
  // USGS tiles are optional. Give the local mosaic time to settle before
  // capturing a reference image without making the QA depend on remote tiles.
  if (!name.startsWith("diagnostic")) {
    const tiles = imagery.get(page);
    const start = Date.now();
    while (
      Date.now() - start < 8000 &&
      (tiles.pending.size || Date.now() - Math.max(tiles.last, start) < 650)
    ) {
      await page.waitForTimeout(150);
    }
  }
  await page.screenshot({ path: output + "/facilities-" + name + ".png" });
}
const link = (page, site, chemical) =>
  page.waitForURL(
    ({ pathname, searchParams: params }) =>
      pathname === "/" &&
      params.size === (chemical ? 2 : 1) &&
      params.get("facility") === site.id &&
      params.get("substance") === (chemical?.id ?? null),
  );
const chrome =
  process.env.BROWSER_EXECUTABLE_PATH ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({
  executablePath: existsSync(chrome) ? chrome : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];

async function open(mobile = false) {
  const page = await browser.newPage({
    baseURL,
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 900 },
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: "reduce",
    permissions: [],
  });
  page.setDefaultTimeout(12000);
  let requests = 0;
  const tiles = { pending: new Set(), last: 0 };
  imagery.set(page, tiles);
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/data/tri-facilities.json")
      requests++;
    if (request.url().includes("/MapServer/tile/")) tiles.pending.add(request);
  });
  function complete(request) {
    if (tiles.pending.delete(request)) tiles.last = Date.now();
  }
  page.on("requestfinished", complete);
  page.on("requestfailed", complete);
  page.on("pageerror", (error) =>
    errors.push({
      url: page.url(),
      message: error.message,
      stack: error.stack,
    }),
  );
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /shader|react error|hydration/i.test(message.text())
    )
      errors.push(message.text());
  });
  await page.goto("/", { timeout: 90000 });
  await ready(page, 2000);
  return { page, requests: () => requests };
}

async function search(page, address) {
  const input = page.getByRole("textbox", { name: /Search places/ });
  await input.fill(address);
  await input.press("Enter");
}

const siteRow = (page, site) =>
  page.locator(".site-row").filter({ hasText: site.name });
const resolution = (page, mode) =>
  page.locator('canvas[data-resolution="' + mode + '"]').waitFor();
const radius = (page, miles) =>
  button(page.getByRole("group", { name: "Search radius" }), miles + " mi");
const chemicals = (page) =>
  page.getByRole("combobox", { name: "Filter nearby chemicals" });
const panel = (page) => page.locator(".site-record");

async function checkList(page, center, miles) {
  const expected = nearby(center, miles);
  await radius(page, miles).click();
  await page
    .locator(".matched-records")
    .filter({
      hasText: new RegExp(
        "^" + expected.length + " matching records within " + miles + " miles",
      ),
    })
    .waitFor();
  assert.equal(
    await page.locator(".local-total strong").first().textContent(),
    String(expected.length),
  );
  if (expected.length) {
    const nearest = facility(expected[0].id);
    const first = await page.locator(".site-row").first().innerText();
    assert(first.includes(nearest.name), "Unexpected nearest site: " + first);
    assert(first.includes(expected[0].distance.toFixed(2) + " mi"));
  } else {
    assert.equal(await page.locator(".site-row").count(), 0);
    await page.getByText(/No matching on-site releases/).waitFor();
  }
}

async function checkSite(page, site, chemical) {
  await link(page, site, chemical);
  await resolution(page, "facility");
  const card = panel(page),
    values = chemical ?? site;
  await card.getByRole("heading", { name: values.name, exact: true }).waitFor();
  assert.equal(
    await card.locator(".site-figure strong").textContent(),
    mass(values.pounds),
  );
  assert.deepEqual(
    await card.locator(".site-amounts .record-fact b").allTextContents(),
    [values.land, values.air, values.water].map(mass),
  );
  assert.equal(
    await card
      .getByRole("link", { name: "EPA 2024 forms" })
      .getAttribute("href"),
    "https://enviro.epa.gov/envirofacts/tri/form-r/dcn-list/" +
      site.id +
      "/2024",
  );
  if (chemical) {
    await card.locator(".record-date").filter({ hasText: site.name }).waitFor();
    if (chemical.air)
      await card
        .getByText(
          "Stack " +
            mass(chemical.stack) +
            " · Fugitive " +
            mass(chemical.fugitive),
        )
        .waitFor();
    if (chemical.injection)
      await card
        .getByText(
          "Includes " + mass(chemical.injection) + " injected underground",
        )
        .waitFor();
    assert.deepEqual(await card.locator(".effect-card h3").allTextContents(), [
      "People",
      "Wildlife",
    ]);
    const sources = await card
      .locator(".effect-card a")
      .evaluateAll((links) => links.map((a) => a.href));
    assert.equal(sources.length, 2);
    for (const href of sources) assert.match(href, /^https:\/\//);
  } else {
    assert(
      (await card.locator(".site-address").innerText()).includes(site.street),
    );
    assert.equal(
      await card.locator(".site-inventory-title span").textContent(),
      String(site.chemicals.length),
    );
  }
}

try {
  const { page, requests } = await open();
  assert(requests() <= 1, "Duplicate facility requests on initial load");
  await resolution(page, "county");
  // Switch resolution via actual zoom buttons, before using any search feature.
  for (
    let i = 0;
    i < 8 &&
    !(await page.locator('canvas[data-resolution="facility"]').count());
    i++
  ) {
    await button(page, "Zoom in").click();
  }
  await resolution(page, "facility");
  await button(page, "Search this area").waitFor();
  assert.equal(requests(), 1);
  await button(page, "Search this area").click();
  await checkList(page, [38.2, -97.6], 25);
  await button(page, "ToxinMap home").click();
  await button(page, "Reset camera").click();
  await resolution(page, "county");

  // ZIP starting with zero. All four release pathways have positive amounts.
  await search(page, mill.zip);
  await page
    .getByRole("heading", { name: "ZIP " + mill.zip, exact: true })
    .waitFor();
  await checkList(page, zips[mill.zip], 10);
  assert.equal(
    await page.locator(".local-total [title]").getAttribute("title"),
    mass(mill.pounds),
  );
  const path = page.getByRole("group", { name: "Facility release pathway" });
  await button(path, "Water").click();
  assert.equal(
    await page.locator(".local-total [title]").getAttribute("title"),
    mass(mill.water),
  );
  await button(path, "Total").click();
  await siteRow(page, mill).click();
  await checkSite(page, mill);
  await page
    .getByRole("textbox", { name: "Filter facility chemicals" })
    .fill(methanol.cas);
  const substance = page.locator(".site-substance");
  assert.equal(await substance.count(), 1);
  assert.equal(
    await substance.locator("b").textContent(),
    mass(methanol.pounds),
  );
  await substance.click();
  await checkSite(page, mill, methanol);
  await snap(page, "methanol");
  assert.equal(requests(), 1, "Facilities should be fetched once per document");
  await page.reload();
  await checkSite(page, mill, methanol);
  assert.equal(requests(), 2);
  await button(panel(page), "Facility").click();
  await checkSite(page, mill);
  await substance.getByText(dioxin.name, { exact: true }).click();
  await checkSite(page, mill, dioxin);
  await button(page, "ToxinMap home").click();

  // Two distinct reports at exactly the same coordinates must remain reachable.
  await search(page, "Seadrift, TX");
  await checkList(page, town("Seadrift", "TX"), 10);
  await siteRow(page, shared[0]).click();
  await checkSite(page, shared[0]);
  await button(panel(page), shared[1].name).click();
  await checkSite(page, shared[1]);
  await button(panel(page), shared[0].name).waitFor();
  await button(page, "ToxinMap home").click();

  // No device permission. Both manual options and an empty-result city still work.
  await button(page, "Find facilities near me").click();
  await button(page.locator(".atlas-panel"), "Use my location").click();
  await page.locator(".atlas-panel [role=status]").waitFor();
  await button(page, "Drop a pin on the globe").waitFor();
  await button(page, "Search the map center").waitFor();
  const finder = page.getByRole("searchbox", { name: "Find a city or ZIP" });
  await finder.fill("Adak, AK");
  await button(page, "Adak, AK").click();
  await checkList(page, town("Adak", "AK"), 25);
  await button(page, "Change location").click();
  await finder.fill("Paulsboro, NJ");
  await button(page, "Paulsboro, NJ").click();
  await checkList(page, town("Paulsboro", "NJ"), 5);
  await chemicals(page).selectOption(benzene.id);
  await page
    .getByRole("searchbox", { name: "Filter facilities" })
    .fill(refinery.id);
  assert.equal(await page.locator(".site-row").count(), 1);
  assert.equal(
    await page.locator(".local-total [title]").getAttribute("title"),
    mass(benzene.pounds),
  );
  await siteRow(page, refinery).click();
  await checkSite(page, refinery, benzene);
  await snap(page, "benzene");
  assert.equal(requests(), 2);
  // A fresh link to a chemical with injection. Never add it a second time to land.
  await page.goto("/?facility=" + power.id + "&substance=" + ammonia.id);
  await checkSite(page, power, ammonia);

  // Use a synthetic position only. This must not persist the coordinates in a URL.
  await button(page, "ToxinMap home").click();
  await page
    .context()
    .setGeolocation({ latitude: mill.lat, longitude: mill.lng, accuracy: 15 });
  await page.context().grantPermissions(["geolocation"]);
  await button(page, "Find facilities near me").click();
  await button(page.locator(".atlas-panel"), "Use my location").click();
  await page
    .getByRole("heading", { name: "My location", exact: true })
    .waitFor();
  await checkList(page, [mill.lat, mill.lng], 1);
  assert.equal(new URL(page.url()).search, "");
  assert.equal(
    await page.getByRole("link", { name: "Advanced record explorer" }).count(),
    0,
  );

  const { page: mobile } = await open(true);
  await button(mobile, "Find facilities near me").tap();
  await mobile
    .getByRole("searchbox", { name: "Find a city or ZIP" })
    .fill(mill.zip);
  await mobile
    .locator(".atlas-list-row")
    .filter({ hasText: "ZIP " + mill.zip })
    .tap();
  await radius(mobile, 10).tap();
  await siteRow(mobile, mill).tap();
  await checkSite(mobile, mill);
  await panel(mobile)
    .locator(".site-substance")
    .getByText(methanol.name, { exact: true })
    .tap();
  await checkSite(mobile, mill, methanol);
  assert(
    await mobile.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  );
  await snap(mobile, "mobile");
  await button(panel(mobile), "View map").tap();
  await mobile.locator(".resume-map").tap();
  await checkSite(mobile, mill, methanol);
  assert.deepEqual(errors, []);
  console.log(
    "Facility zoom, ZIP and city distances, denied GPS, empty results, shared coordinates, filtered totals, chemical details, reload and mobile passed",
  );
} catch (error) {
  for (const page of browser.contexts().flatMap((context) => context.pages())) {
    console.log(
      page.url(),
      (await page.locator("body").innerText()).slice(0, 1000),
    );
    await snap(page, "diagnostic-" + page.viewportSize().width).catch(() => {});
  }
  console.log(errors);
  throw error;
} finally {
  await browser.close();
}
