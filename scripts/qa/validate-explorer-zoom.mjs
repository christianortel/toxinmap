// Exercise the published snapshot, including labels after a close-range flight.
import assert from "node:assert/strict";
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";

const baseURL = process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:3000";
const out = process.env.ATLAS_QA_OUTPUT ?? "output/playwright";
mkdirSync(out, { recursive: true });
const chrome =
  process.env.BROWSER_EXECUTABLE_PATH ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({
  executablePath: existsSync(chrome) ? chrome : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const width of [1400, 390]) {
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height: 860 },
      isMobile: width < 500,
      hasTouch: width < 500,
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    try {
      await page.goto("/explore", { timeout: 60000 });
      const box = page.getByRole("combobox").first();
      const search = page.waitForResponse(
        (r) => new URL(r.url()).pathname === "/api/search",
      );
      await box.fill("PFAS");
      const response = await search;
      assert.equal(response.status(), 200);
      assert.equal(response.request().method(), "POST");
      assert.equal(new URL(response.url()).search, "");
      assert.match(response.headers()["cache-control"], /no-store/);
      await page.getByText("Top result", { exact: true }).first().waitFor();
      const details = page.waitForResponse((r) =>
        r.url().includes("/api/entities/"),
      );
      await box.press("Enter");
      const detail = await details;
      assert.equal(detail.status(), 200);
      const record = await detail.json();
      assert.ok(record.id && record.title);
      const labels = page.locator("[data-inspection-label]");
      await labels.first().waitFor({ state: "visible" });
      await page.waitForTimeout(1400);
      const bounds = await labels.evaluateAll((nodes) =>
        nodes.map((node) => {
          const rect = node.getBoundingClientRect();
          return {
            id: node.dataset.inspectionLabel,
            width: rect.width,
            height: rect.height,
          };
        }),
      );
      assert.ok(
        bounds.some((b) => b.id === record.id && b.width > 0 && b.height > 0),
        JSON.stringify(bounds),
      );
      assert.ok(
        bounds.every((b) => b.width <= 211 && b.height <= 76),
        JSON.stringify(bounds),
      );
      assert.deepEqual(errors, []);
      console.log(
        "Explorer search, private request and local labels passed",
        width,
        record.id,
        bounds.length,
      );
    } finally {
      await page
        .screenshot({ path: out + "/explorer-" + width + ".png" })
        .catch(() => {});
      await page.close();
    }
  }
} finally {
  await browser.close();
}
