// Read-only public route audit. Start the app first or supply SMOKE_BASE_URL.
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const base = new URL(process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:3000");
const root = path.resolve(
  process.env.ATLAS_QA_OUTPUT ?? "output/playwright",
  "pages",
  base.hostname,
);
mkdirSync(root, { recursive: true });
const profiles = [
  ["desktop", 1440, 900],
  ["phone", 390, 844],
  ["small", 320, 568],
];
const cases = [
  ...readFileSync("src/data/mock/case-studies.ts", "utf8").matchAll(
    /\bslug["']?\s*:\s*["']([^"']+)["']/g,
  ),
].map((m) => "/case-studies/" + m[1]);
if (!cases.length) throw Error("No case study routes discovered");
const pages = readdirSync("src/app", { recursive: true })
  .map((file) => file.replaceAll("\\", "/"))
  .filter((file) => /(^|\/)page\.tsx$/.test(file))
  .map((file) => ("/" + file).replace(/\/page\.tsx$/, "") || "/")
  .flatMap((route) => (route === "/case-studies/[slug]" ? cases : [route]));
const isGlobe = (route) => ["/", "/explore", "/globe-debug"].includes(route);
const output = [];
const urls = process.argv.slice(2);
const routes = urls.length ? urls : pages;
if (!routes.every((route) => pages.includes(route)))
  throw Error("Only specify known public page paths");
const executablePath =
  process.env.BROWSER_EXECUTABLE_PATH ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({
  executablePath: existsSync(executablePath) ? executablePath : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
const clip = (s) => s.replace(/\s+/g, " ").slice(0, 210);

async function inspect(page, route, profile, width) {
  const mistakes = new Set();
  const check = (valid, message) => {
    if (!valid) mistakes.add(message);
  };
  const filename =
    profile + "-" + (route.slice(1).replaceAll("/", "-") || "home");
  const report = { profile, route };
  const failure = (error) => mistakes.add(clip(error.message));
  const message = (m) => {
    if (
      m.type() === "error" &&
      /[Hh]ydration|[Rr]eact error|[Ss]hader|[Cc]ontent [Ss]ecurity|[Rr]oute error|[Uu]ncaught|Exception|WebGL.*fail/.test(
        m.text(),
      )
    )
      mistakes.add(clip(m.text()));
  };
  const response = (r) => {
    const url = new URL(r.url());
    if (url.origin === base.origin && r.status() >= 400)
      mistakes.add(r.status() + " " + url.pathname);
  };
  page.on("pageerror", failure);
  page.on("console", message);
  page.on("response", response);
  try {
    const res = await page.goto(route, {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });
    report.status = res?.status();
    check(res?.ok(), "Page status " + report.status);
    check(
      new URL(page.url()).pathname === route,
      "Unexpected destination " + new URL(page.url()).pathname,
    );
    const main = page.locator("main").first();
    await main.waitFor({ state: "attached" });
    if (route === "/")
      await main
        .locator('canvas[data-visible]:not([data-visible="0"])')
        .waitFor();
    else if (route === "/explore")
      await main.locator("canvas").first().waitFor();
    else if (route === "/globe-debug")
      await main.locator("canvas").first().waitFor();
    else if (route === "/globe-support")
      await main.getByText("User agent", { exact: true }).waitFor();
    else if (route === "/case-studies") {
      await main.locator('a[href^="/case-studies/"]').first().waitFor();
      const links = await main
        .locator('a[href^="/case-studies/"]')
        .evaluateAll((links) => links.map((a) => new URL(a.href).pathname));
      for (const slug of cases)
        check(links.includes(slug), "Missing study " + slug);
    } else if (route === "/sources")
      await main.locator('a[href^="https://"]').first().waitFor();
    if (!isGlobe(route) && route !== "/globe-support") {
      const h = main.locator("h1");
      await h.first().waitFor();
      report.heading = clip(await h.first().innerText());
      check(report.heading.length >= 3, "Empty heading");
      check((await h.count()) === 1, "Multiple primary headings");
    }
    if (route.startsWith("/case-studies/") || route === "/case-studies") {
      const images = main.locator("img");
      check((await images.count()) > 0, "Missing study artwork");
      for (const image of await images.all())
        await image.scrollIntoViewIfNeeded();
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForFunction(() =>
        [...document.querySelectorAll("main img")].every((n) => n.complete),
      );
      check(
        await images.evaluateAll((nodes) =>
          nodes.every((n) => n.naturalWidth > 0 && !!n.alt),
        ),
        "Missing study image or alt text",
      );
    }
    const reveals = main.locator("article.editorial-gradient");
    if (await reveals.count()) {
      for (const block of await reveals.all())
        await block.scrollIntoViewIfNeeded();
      await page.waitForFunction(() =>
        [...document.querySelectorAll("article.editorial-gradient")].every(
          (el) => Number(getComputedStyle(el).opacity) > 0.97,
        ),
      );
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    }
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const snapshot = await page.evaluate(() => {
      const main = document.querySelector("main");
      const links = [...document.links];
      const local = links.filter((a) => a.origin === location.origin);
      const clipped = [];
      for (const el of document.querySelectorAll(
        "h1,h2,h3,h4,a,button,li,p,summary",
      )) {
        const r = el.getBoundingClientRect();
        if (
          !r.width ||
          r.width < 3 ||
          r.height < 3 ||
          el.closest("[aria-hidden=true],.sr-only")
        )
          continue;
        if (r.left < -3 || r.right > innerWidth + 3) {
          const c = el.closest(".atlas-app,[data-testid=explorer-shell]");
          if (!c) clipped.push(el.tagName + " " + el.innerText?.slice(0, 45));
        }
      }
      return {
        width: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
        title: document.title,
        canonical: document.querySelector("link[rel=canonical]")?.href,
        textLength: main.innerText.length,
        clipped: [...new Set(clipped)].slice(0, 5),
        links: [...new Set(local.map((a) => a.pathname + a.search))],
        external: links.filter((a) => a.origin !== location.origin).length,
        errors: main.innerText.match(
          /registry unavailable|this view could not be prepared|application error|could not be loaded|this page could not be found|last completed stage: failed|internal server error|failed to load|unable to connect|could not be refreshed/gi,
        ),
      };
    });
    Object.assign(report, snapshot);
    check(
      snapshot.width <= width + 1,
      "Viewport overflow " + snapshot.width + " > " + width,
    );
    check(snapshot.title, "Missing title");
    if (!isGlobe(route))
      check(snapshot.textLength > 100, "Missing page content");
    if (snapshot.errors) mistakes.add(snapshot.errors.join(", "));
    if (snapshot.clipped.length)
      mistakes.add("Offscreen: " + snapshot.clipped.join(" / "));
    for (const link of snapshot.links) {
      const u = new URL(link, base);
      if (
        !pages.includes(u.pathname) &&
        !u.pathname.startsWith("/api/") &&
        !existsSync("public" + u.pathname)
      )
        mistakes.add("Missing link target " + u.pathname);
    }
    if (route === "/sources" || route.startsWith("/case-studies/"))
      check(snapshot.external > 0, "No external evidence links");
    if (!isGlobe(route)) check(snapshot.links.includes("/"), "No link home");
    await page.screenshot({
      path: path.join(root, filename + ".jpg"),
      quality: 81,
      type: "jpeg",
      fullPage: !isGlobe(route) && snapshot.height < 14000,
    });
    const button = (name) =>
      page.getByRole("button", { name, exact: true }).first();
    if (route === "/") {
      await button("Chemical index").click();
      await main.locator(".atlas-rail input").first().waitFor();
      await button("ToxinMap home").click();
      await page
        .locator('button[aria-label="Find facilities near me"]:visible')
        .first()
        .click();
      await page.getByLabel("Find a city or ZIP", { exact: true }).waitFor();
    } else if (route === "/explore") {
      await button(width < 800 ? "Layers" : "Toggle layers").click();
      await page
        .locator(
          width < 800 ? "#toxinmap-mobile-layers" : "#toxinmap-desktop-layers",
        )
        .waitFor();
      await page.keyboard.press("Escape");
    } else if (route === "/case-studies") {
      await main
        .locator('a[href="' + cases[0] + '"]')
        .first()
        .click();
      await page.waitForURL((url) => url.pathname === cases[0]);
      await page.locator("main h1").first().waitFor();
    } else if (route === "/about") {
      if (width < 800) {
        await button("Open navigation").click();
        await page.locator("#mobile-site-nav").waitFor();
        check(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "Mobile menu overflow",
        );
      }
      await page
        .locator('header a[href="/methodology"]:visible')
        .first()
        .click();
      await page.waitForURL((url) => url.pathname === "/methodology");
      await page.locator("main h1").first().waitFor();
    }
  } catch (err) {
    failure(err);
    await page
      .screenshot({
        path: path.join(root, filename + "-failure.jpg"),
        quality: 80,
        timeout: 5000,
      })
      .catch(() => {});
  } finally {
    page.off("pageerror", failure);
    page.off("console", message);
    page.off("response", response);
    report.issues = [...mistakes];
    output.push(report);
    if (mistakes.size)
      console.error(profile, route, report.issues.join(" | ").slice(0, 580));
  }
}

async function run([profile, width, height]) {
  const page = await browser.newPage({
    baseURL: base.href,
    viewport: { width, height },
    isMobile: width < 800,
    hasTouch: width < 800,
    reducedMotion: "reduce",
    permissions: [],
  });
  page.setDefaultTimeout(13000);
  try {
    for (const route of [
      ...routes.filter((p) => !isGlobe(p)),
      ...routes.filter(isGlobe),
    ]) {
      await inspect(page, route, profile, width);
    }
    console.log(profile, "finished", routes.length, "pages");
  } finally {
    await page.close();
  }
}
try {
  for (const profile of profiles) await run(profile);
} finally {
  await browser.close();
  writeFileSync(
    path.join(root, urls.length ? "subset.json" : "report.json"),
    JSON.stringify(output, null, 2),
  );
}
const failures = output.filter((result) => result.issues.length);
console.log(
  output.length +
    " route and viewport combinations, " +
    failures.length +
    " with issues. See " +
    root,
);
if (failures.length || output.length !== profiles.length * routes.length)
  process.exitCode = 1;
