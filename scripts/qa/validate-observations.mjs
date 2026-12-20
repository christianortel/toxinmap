// End-to-end check against actual provider responses, not saved fixtures.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";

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

async function snapshot(page, name) {
  const clipped = await page.evaluate(() => {
    const bad = [];
    if (document.documentElement.scrollWidth > innerWidth + 1)
      bad.push("document");
    for (const el of document.querySelectorAll(
      ".obs, .obs-reading, .obs-row, .obs-candidate, .obs-candidate button, .obs h2",
    )) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (
        r.left < -2 ||
        r.right > innerWidth + 2 ||
        el.scrollWidth > el.clientWidth + 2
      )
        bad.push(el.className + " " + el.innerText.slice(0, 70));
    }
    return bad;
  });
  await page.screenshot({ path: output + "/" + name + ".png" });
  assert.deepEqual(
    clipped,
    [],
    "Overflow at " + name + ": " + clipped.join(", "),
  );
}

// The globe and overlay canvases are separate. Inspect the actual station
// circle and facility diamond in the overlay, not just the list of buttons.
async function painted(page, medium, source = false) {
  await page.waitForFunction(
    ([air, source]) => {
      const c = document.querySelector("canvas[data-visible]");
      if (!c?.width || !c.height || !Number(c.dataset.visible)) return false;
      const pixels = c
        .getContext("2d")
        .getImageData(0, 0, c.width, c.height).data;
      const [r, g, b] = source
        ? [255, 171, 116]
        : air
          ? [105, 230, 198]
          : [112, 206, 255];
      let count = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (
          // The inset shadow darkens the center of a single selected diamond.
          Math.abs(pixels[i] - r) < 20 &&
          Math.abs(pixels[i + 1] - g) < 18 &&
          Math.abs(pixels[i + 2] - b) < 18 &&
          pixels[i + 3] > 220
        )
          count++;
        if (count > 20) return true;
      }
      return false;
    },
    [medium === "air", source],
    { polling: 350, timeout: 22000 },
  );
}

async function verify(medium, mobile) {
  const air = medium === "air",
    example = air ? "detroit" : "desmoines";
  const key = "live-" + medium + "-" + (mobile ? "phone" : "desktop");
  const page = await browser.newPage({
    baseURL,
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: "reduce",
    permissions: [],
    acceptDownloads: true,
  });
  page.setDefaultTimeout(30000);
  page.on("pageerror", (e) => errors.push(key + " " + e.message));
  page.on("console", (m) => {
    if (
      m.type() === "error" &&
      /react error|shader|hydration|content security/i.test(m.text())
    )
      errors.push(key + " " + m.text());
  });
  const press = (el) => (mobile ? el.tap() : el.click());
  const panel = page.locator(".atlas-rail section.obs");
  const [response] = await Promise.all([
    page.waitForResponse(
      (r) => new URL(r.url()).pathname === "/api/observations/" + medium,
      { timeout: 60000 },
    ),
    page.goto("/?live=" + medium + "&example=" + example, { timeout: 90000 }),
  ]);
  assert.equal(
    response.status(),
    200,
    key + " upstream temporarily unavailable",
  );
  assert.match(response.headers()["cache-control"] ?? "", /no-store/);
  assert.equal(response.request().method(), "POST");
  assert.equal(new URL(response.url()).search, "");
  const form = new URLSearchParams(response.request().postData());
  for (const name of ["lat", "lng"])
    assert.match(form.get(name), /^-?\d{1,3}(?:\.\d)?$/);
  const report = await response.json();
  assert.equal(report.medium, medium);
  assert.ok(Number.isFinite(Date.parse(report.checkedAt)));
  const filter = panel.getByLabel("Filter measured parameter");
  await filter.waitFor();
  await painted(page, medium);
  await snapshot(page, key + "-list");
  const options = await filter
    .locator("option")
    .evaluateAll((nodes) => nodes.map((o) => o.value));
  const codes = air
    ? ["PM25", "CO", "PM10", "NO2", "OZONE", "SO2"]
    : ["99133", "99137", "00618", "00630", "00608", "00610"];
  // Choose a positive reading actually in the visible radius. The server
  // includes a buffer for coordinate rounding. Station coverage changes hourly.
  let selected;
  for (const code of codes.filter((code) => options.includes(code))) {
    await filter.selectOption(code);
    const rows = panel.locator(".obs-row");
    const names = await rows.locator("strong").allTextContents();
    const choices = names.flatMap((name, index) => {
      const station = report.stations.find(
        (s) =>
          s.name === name &&
          s.readings.some((r) => r.code === code && r.value > 0),
      );
      const reading = station?.readings.find((r) => r.code === code);
      return station && reading
        ? [
            {
              station,
              reading,
              index,
              wind:
                station.wind?.time === reading.time && station.wind.mph >= 2,
            },
          ]
        : [];
    });
    selected = choices.sort((a, b) => Number(b.wind) - Number(a.wind))[0];
    if (selected) break;
  }
  assert.ok(
    selected,
    key +
      " needs an available positive monitored parameter for facility comparison: " +
      options,
  );
  const { station, reading, index, wind } = selected;
  const rows = panel.locator(".obs-row");
  const row = rows.nth(index);
  assert.equal(await panel.locator(".obs-metric").count(), await rows.count());
  assert.equal(
    await row.locator(".obs-metric b").textContent(),
    String(reading.value) + " " + reading.unit,
  );
  await row.scrollIntoViewIfNeeded();
  await snapshot(page, key + "-filtered");
  if (!mobile) {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      press(panel.getByRole("button", { name: "CSV", exact: true })),
    ]);
    assert.equal(
      download.suggestedFilename(),
      "toxinmap-" + medium + "-readings.csv",
    );
    const csv = readFileSync(await download.path(), "utf8");
    const [header, ...lines] = csv.trim().split(/\r?\n/);
    assert.match(header, /"Station ID".*"Reading UTC".*"Source"/);
    assert.equal(lines.length, await rows.count());
    assert.ok(
      lines.every((line) => line.includes('","' + reading.code + '","')),
    );
    assert.ok(
      lines.some(
        (line) =>
          line.includes('"' + station.id + '"') &&
          line.includes('"' + reading.time + '"') &&
          line.includes('"' + (reading.url ?? station.url) + '"'),
      ),
    );
  }
  await press(row);
  const choice = panel.getByLabel("Station parameter");
  await choice.waitFor();
  assert.equal(await choice.inputValue(), reading.code);
  assert.equal(await panel.locator("h2").textContent(), station.name);
  const detail = panel.locator(".obs-reading");
  assert.equal(
    (await detail.locator("strong").textContent()).trim(),
    reading.value + " " + reading.unit,
  );
  assert.equal(
    await detail.locator("a").getAttribute("href"),
    reading.url ?? station.url,
  );
  await snapshot(page, key + "-station");
  const first = panel.locator(".obs-candidate button").first();
  await first.waitFor();
  assert.match(await first.innerText(), air ? /2023 EPA NEI/ : /2024 EPA TRI/);
  assert.match(await first.innerText(), /lb\/yr/);
  if (air && wind)
    assert.match(await panel.locator(".obs-method").innerText(), /Wind from/);
  await press(first);
  const chosen = panel.locator(".obs-candidate.chosen");
  await chosen.locator('button[aria-pressed="true"]').waitFor();
  assert.match(
    await chosen.locator("a").getAttribute("href"),
    air ? /^https:\/\// : /facility=/,
  );
  await painted(page, medium, true);
  await chosen.scrollIntoViewIfNeeded();
  await snapshot(page, key + "-facility");
  await press(page.getByRole("button", { name: /^Stations$/ }).first());
  await filter.waitFor();
  assert.equal(await filter.inputValue(), reading.code);
  await rows.first().waitFor();
  console.log(
    key,
    station.id,
    reading.code,
    reading.time,
    "filter, CSV, marker, reading, inventory and return passed",
  );
  await page.close();
}

// Change the order, then omit the selected series on a simulated refresh.
// No fabricated measurements are ever sent to the live site.
async function verifyRefresh() {
  const page = await browser.newPage({ baseURL, reducedMotion: "reduce" });
  let phase = 0;
  await page.route("**/api/observations/air", (route) => {
    const now = Date.now();
    const reading = {
      name: "Carbon monoxide",
      code: "CO",
      kind: "pollutant",
      value: 0.1,
      unit: "PPM",
      time: new Date(now - 7200000).toISOString(),
    };
    const other = {
      ...reading,
      code: "SO2",
      name: "Sulfur dioxide",
      time: new Date(now - (phase ? 3600000 : 10800000)).toISOString(),
    };
    return route.fulfill({
      json: {
        medium: "air",
        checkedAt: new Date(now).toISOString(),
        partial: false,
        stations: [
          {
            id: "test",
            name: "Test station",
            url: "https://www.airnow.gov/",
            lat: 42.33,
            lng: -83.04,
            readings: phase === 2 ? [other] : [other, reading],
          },
        ],
      },
    });
  });
  await page.goto("/?live=air&example=detroit", { timeout: 90000 });
  await page.locator(".obs-row").first().click();
  const param = page.getByLabel("Station parameter");
  assert.equal(await param.inputValue(), "CO");
  phase = 1;
  await page.locator(".obs-refresh").click();
  await page.locator(".obs-refresh:enabled").waitFor();
  assert.equal(await param.inputValue(), "CO");
  phase = 2;
  await page.locator(".obs-refresh").click();
  await page.getByText(/selected measurement is no longer/).waitFor();
  assert.equal(await page.locator(".obs-candidate,.obs-reading").count(), 0);
  console.log(
    "Station selection survives reordering and stops comparing when a reading disappears",
  );
  await page.close();
}
try {
  await verifyRefresh();
  for (const mobile of [false, true])
    for (const m of ["air", "water"]) await verify(m, mobile);
  assert.deepEqual(errors, []);
} catch (error) {
  for (const page of browser.contexts().flatMap((context) => context.pages())) {
    console.log(
      page.url(),
      (await page.locator("body").innerText()).slice(0, 1600),
    );
    await page
      .screenshot({
        path: output + "/live-diagnostic-" + page.viewportSize().width + ".png",
      })
      .catch(() => {});
  }
  console.log(errors);
  throw error;
} finally {
  await browser.close();
}
