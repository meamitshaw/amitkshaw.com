#!/usr/bin/env node
/* =========================================================
   prerender-index.mjs
   Makes the JavaScript-filled parts of index.html visible to
   search engines and link previews.

   Three parts of the home page are built in the browser:
     - the outcomes strip           (js/non-data/outcomes.js)
     - the Cases section            (js/non-data/cases-renderer.js)
     - the Thinking section         (inline script in index.html)
   Without JavaScript they are empty, so crawlers that do not run
   scripts, and link previews, see none of them.

   What it does
     Opens the home page in a headless browser, lets your scripts
     render, and saves those parts back into index.html between
     PRERENDER markers. Nothing else in the file is touched.
     Your scripts keep running and simply redraw the same content.

   Markers (already in index.html, do not remove):
       <!-- PRERENDER:featured-cases:START --> ... <!-- PRERENDER:featured-cases:END -->
     one pair for each of: outcomes-tabs, outcomes-grid,
     featured-cases, selected-casework, contributions, thinking

   Setup (once, from the site root)
       npm install
       npx playwright install chromium

   Use
       node prerender-index.mjs             update index.html in place
       node prerender-index.mjs --dry-run   write prerender-out/index.html instead

   Run it after you change cases.js, outcomes-data.js, articles.js or
   the Thinking section, and before you publish. It is safe to repeat.
   The Off the Clock cards are handled by build-offclock.mjs.
   ========================================================= */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ORIGIN = "https://www.amitkshaw.com";
const DRY = process.argv.includes("--dry-run");

let chromium;
try { ({ chromium } = await import("playwright")); }
catch (e) {
  console.error("\nPlaywright is not installed. From the site root run:\n  npm install\n  npx playwright install chromium\n");
  process.exit(1);
}

const REGIONS = [
  { name: "outcomes-tabs",     selector: "#outcomes-tabs",     mode: "inner" },
  { name: "outcomes-grid",     selector: "#outcomes-grid",     mode: "inner" },
  { name: "featured-cases",    selector: "#featured-cases",    mode: "inner" },
  { name: "selected-casework", selector: "#selected-casework", mode: "inner" },
  { name: "contributions",     selector: "#contributions",     mode: "inner" },
  { name: "thinking",          selector: "#thinking",          mode: "outer" }
];

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".gif": "image/gif", ".ico": "image/x-icon", ".woff2": "font/woff2", ".woff": "font/woff",
  ".mp4": "video/mp4", ".txt": "text/plain", ".xml": "application/xml"
};

function homeFile() {
  for (const n of ["index.html", "index.html"]) {
    if (fs.existsSync(path.join(ROOT, n))) { return n; }
  }
  return null;
}

function resolveFile(pathname) {
  let p = decodeURIComponent(pathname).replace(/^\/+/, "");
  const tries = (!p || p.endsWith("/")) ? [p + "index.html", p + "Index.html"] : [p, p + ".html"];
  for (const t of tries) {
    const full = path.join(ROOT, t);
    if (full.startsWith(ROOT) && fs.existsSync(full) && fs.statSync(full).isFile()) { return full; }
  }
  return null;
}

async function open(browser, homeHtml) {

  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });

  await context.route("**/*", async (route) => {

    const url = new URL(route.request().url());

    if (url.origin === ORIGIN) {
      if (homeHtml && (url.pathname === "/" || /^\/index\.html$/i.test(url.pathname))) {
        return route.fulfill({ status: 200, contentType: TYPES[".html"], body: homeHtml });
      }
      const file = resolveFile(url.pathname);
      if (!file) { return route.fulfill({ status: 404, contentType: "text/plain", body: "Not found" }); }
      return route.fulfill({
        status: 200,
        contentType: TYPES[path.extname(file).toLowerCase()] || "application/octet-stream",
        body: fs.readFileSync(file)
      });
    }

    if (/aos\.js/.test(url.href)) {
      return route.fulfill({
        status: 200, contentType: "application/javascript",
        body: "window.AOS={init(){},refresh(){},refreshHard(){}};"
      });
    }

    return route.abort();      /* Tailwind, fonts, analytics: not needed for the content */
  });

  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => {
    if (!/tailwind|gtag|dataLayer|AOS/i.test(String(e))) { errors.push(String(e).split("\n")[0]); }
  });

  await page.goto(ORIGIN + "/", { waitUntil: "load" });
  await page.waitForLoadState("networkidle").catch(() => {});

  await page.waitForFunction(() => {
    const ok = (sel) => { const el = document.querySelector(sel); return el && el.children.length > 0; };
    const text = document.body.innerText || "";
    return ok("#outcomes-grid") && ok("#featured-cases") && ok("#selected-casework") &&
      ok("#contributions") && ok("#thinking-archive") && !/Loading (featured )?thinking/i.test(text);
  }, null, { timeout: 10000 }).catch(() => {});

  await page.waitForTimeout(600);

  return { context, page, errors };
}

function measure(regions) {
  /* runs in the page */
  const out = {};
  regions.forEach((r) => {
    const el = document.querySelector(r.selector);
    out[r.name] = el ? {
      chars: (el.innerText || "").trim().length,
      links: el.querySelectorAll("a[href]").length,
      headings: el.querySelectorAll("h2,h3,h4").length,
      html: r.mode === "outer" ? el.outerHTML : el.innerHTML
    } : null;
  });
  return out;
}

function splice(source, name, html) {

  const nl = source.includes("\r\n") ? "\r\n" : "\n";
  const re = new RegExp("(<!-- PRERENDER:" + name + ":START[^>]*-->)[\\s\\S]*?(<!-- PRERENDER:" + name + ":END -->)");

  if (!re.test(source)) { return null; }

  const body = html.replace(/\r?\n/g, nl);
  const sep = name === "thinking" ? nl : "";

  return source.replace(re, (m, start, end) => start + sep + body + sep + end);
}

/* ---------------------------------------------------------
   RUN
   --------------------------------------------------------- */

const file = homeFile();
if (!file) { console.error("index.html not found in " + ROOT); process.exit(1); }

const abs = path.join(ROOT, file);
let source = fs.readFileSync(abs, "utf8");

console.log("\nPre-rendering the home page" + (DRY ? " (dry run)" : "") + "\n");

const browser = await chromium.launch();

const first = await open(browser, source);
const before = await first.page.evaluate(measure, REGIONS);
await first.context.close();

let notes = 0;
const note = (t) => { console.log("      - " + t); notes++; };

let next = source;

for (const r of REGIONS) {

  const m = before[r.name];

  if (!m || m.chars < 20) {
    console.log(`  ! ${r.name}: nothing rendered, left as it was`);
    note("check that the page scripts run (see errors below if any)");
    continue;
  }

  const result = splice(next, r.name, m.html);

  if (result === null) {
    console.log(`  ! ${r.name}: PRERENDER markers not found in ${file}, skipped`);
    notes++;
    continue;
  }

  next = result;
  console.log(`  ok ${r.name}  (${m.chars} characters, ${m.links} links, ${m.headings} headings)`);
}

if (first.errors.length) {
  console.log("\n  Script errors while rendering:");
  first.errors.forEach((e) => note(e));
}

/* Verify: load the finished page with scripts running, as a visitor would */
const second = await open(browser, next);
const after = await second.page.evaluate(measure, REGIONS);
await second.context.close();

console.log("\n  Checking that your scripts redraw the same content:");

REGIONS.forEach((r) => {
  const a = before[r.name], b = after[r.name];
  if (!a || !b) { return; }
  const drift = a.chars ? Math.abs(a.chars - b.chars) / a.chars : 0;
  if (drift > 0.03 || a.links !== b.links || a.headings !== b.headings) {
    console.log(`  ! ${r.name}: ${a.chars} to ${b.chars} characters, ${a.links} to ${b.links} links`);
    note("content changes when the scripts run on the finished page: possible duplicated or missing content");
  } else {
    console.log(`  ok ${r.name}`);
  }
});

await browser.close();

const target = DRY ? path.join(ROOT, "prerender-out", file) : abs;
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, next, "utf8");

console.log(`\n  wrote ${path.relative(ROOT, target)}`);
console.log(notes ? `\nDone with ${notes} note${notes === 1 ? "" : "s"} above.\n` : "\nDone. No issues.\n");
