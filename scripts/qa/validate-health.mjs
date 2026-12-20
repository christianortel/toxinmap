// Run with node scripts/qa/validate-health.mjs against a running atlas.
import assert from "node:assert/strict";
import { existsSync, mkdirSync } from "node:fs";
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

async function verify(mobile) {
  const key = "health-" + (mobile ? "phone" : "desktop");
  const page = await browser.newPage({
    baseURL,
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: "reduce",
    permissions: [],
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
  const panel = page.locator(".health-panel:visible");
  const button = (name) => panel.getByRole("button", { name, exact: true });
  const field = (name) => panel.getByLabel(name, { exact: true });
  const source = async (href) => {
    const link = panel.locator('a[href="' + href + '"]');
    await link.waitFor();
    assert.ok(await link.innerText(), "Missing source label for " + href);
    await link.scrollIntoViewIfNeeded();
  };
  const snapshot = async (name) => {
    await page.screenshot({ path: output + "/" + key + "-" + name + ".png" });
    const fits = await panel.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return (
        document.documentElement.scrollWidth <= innerWidth + 1 &&
        el.scrollWidth <= el.clientWidth + 2 &&
        box.left >= -2 &&
        box.right <= innerWidth + 2
      );
    });
    assert.ok(fits, key + " " + name + " extends beyond its visible width");
  };

  const caseSource =
    "https://www.sec.gov/Archives/edgar/data/1043382/000106880003000555/exh99.txt";
  await page.goto("/", { timeout: 90000 });
  await page.locator("canvas[data-visible]").first().waitFor();
  await press(
    page.getByRole("button", { name: "Health & cases", exact: true }),
  );
  await panel.waitFor();
  await field("State").selectOption("PA");
  await field("Cancer type").selectOption("lung");
  const year = field("Diagnosis year");
  assert.equal(await year.getAttribute("type"), "range");
  await year.fill("2020");
  assert.equal(await year.inputValue(), "2020");
  await panel
    .getByText(/\b2020\b/)
    .filter({ visible: true })
    .first()
    .waitFor();
  // CDC age-adjusted lung and bronchus incidence in Pennsylvania in 2020.
  await panel
    .getByText(/\b53\.1\b/)
    .filter({ visible: true })
    .first()
    .waitFor();
  const county = field("County");
  await county.selectOption({ label: "Allegheny County" });
  assert.equal(
    await county.locator("option:checked").innerText(),
    "Allegheny County",
  );
  await county.scrollIntoViewIfNeeded();
  await snapshot("cancer");

  await press(button("Fertility"));
  await press(
    panel
      .locator("button")
      .filter({ hasText: "Sperm concentration across four US cities" }),
  );
  await source("https://pubmed.ncbi.nlm.nih.gov/12676592/");
  assert.match(await panel.innerText(), /58\.7/);
  await snapshot("fertility");

  await press(button("Lawsuits"));
  await press(
    panel
      .locator("button")
      .filter({ hasText: "Monsanto and Solutia in Anniston" }),
  );
  await source(caseSource);
  await snapshot("cases");
  await press(button("Nearby readings"));
  await page.waitForURL((url) => url.searchParams.get("live") === "air");
  await page.locator(".atlas-rail section.obs").waitFor();
  await panel.waitFor({ state: "hidden" });

  // A fresh navigation must reconstruct the case without prior panel state.
  await page.goto("/?evidence=cases&entry=anniston-pcbs", { timeout: 90000 });
  await source(caseSource);
  assert.match(await panel.innerText(), /Monsanto and Solutia in Anniston/);
  await button("Nearby readings").waitFor();
  await snapshot("case-link");
  await press(button("Statewide cancer trends in AL"));
  await field("State").waitFor();
  assert.equal(await field("State").inputValue(), "AL");
  if (mobile) {
    await press(page.getByRole("button", { name: "View map", exact: true }));
    const slider = page.getByLabel("Map year", { exact: true });
    await slider.fill("2009");
    await page.waitForURL(
      (url) => url.searchParams.get("diagnosis") === "2009",
    );
    await page.screenshot({ path: output + "/" + key + "-playback.png" });
    await press(page.locator(".resume-map"));
    assert.equal(await field("Diagnosis year").inputValue(), "2009");
  }
  console.log(
    key,
    "cancer, fertility, case, live readings and direct case link passed",
  );
  await page.close();
}

try {
  for (const mobile of [false, true]) await verify(mobile);
  assert.deepEqual(errors, []);
} catch (error) {
  for (const page of browser.contexts().flatMap((context) => context.pages())) {
    console.log(
      page.url(),
      (await page.locator("body").innerText()).slice(0, 1800),
    );
    await page
      .screenshot({
        path:
          output + "/health-diagnostic-" + page.viewportSize().width + ".png",
      })
      .catch(() => {});
  }
  console.log(errors);
  throw error;
} finally {
  await browser.close();
}
