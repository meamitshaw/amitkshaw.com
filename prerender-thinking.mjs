#!/usr/bin/env node
/* =========================================================
   prerender-thinking.mjs
   Turns the Thinking pages into complete static HTML.

   Why
     Every Thinking page is an empty shell that js/data/articles.js
     and the page scripts fill in after load. Search engines that do
     not run JavaScript, and link previews on LinkedIn, Slack and
     WhatsApp, therefore see empty content, an empty canonical tag
     and empty schema.

   What it does
     Opens each page in a headless browser exactly as a visitor
     would, lets your existing scripts render it, then saves the
     result back into the page: the visible content, the title,
     description, canonical and Open Graph tags, and the schema.
     Your scripts keep running in the browser as before, so
     nothing changes for visitors; crawlers just get the finished
     page. Nothing is rewritten by hand and the look is identical.
     A small inline script at the end of each page puts the filled
     containers back to their empty state before your scripts build
     them again, so nothing is ever drawn twice.

   One-time setup (from the site root)
       npm init -y
       npm install --save-dev playwright
       npx playwright install chromium

   Use
       node prerender-thinking.mjs            all Thinking pages
       node prerender-thinking.mjs brim-daas  only pages whose file name contains this
       node prerender-thinking.mjs --dry-run  write to prerender-out/ instead of in place
       node prerender-thinking.mjs --allow-network
                                              let third-party scripts load (default: blocked,
                                              which is faster and does not change the content)

   Run it again after you change js/data/articles.js, or after you edit
   a page's own HTML (for example its footer). It is safe to repeat.
   The first time, a safety copy of every page is saved in
   .prerender-backup/ (do not upload that folder). The backup is only
   a safety net: the script always works from the page itself.
   ========================================================= */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ORIGIN = "https://www.amitkshaw.com";

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const filters = args.filter((a) => !a.startsWith("--"));
const DRY = flags.has("--dry-run");
const ALLOW_NET = flags.has("--allow-network");

/* Pages that are templates, not real pages */
const EXCLUDE = new Set(["thinking/bridge-template.html"]);

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch (e) {
  console.error(
    "\nPlaywright is not installed. From the site root run:\n" +
    "  npm init -y\n  npm install --save-dev playwright\n  npx playwright install chromium\n"
  );
  process.exit(1);
}

/* ---------------------------------------------------------
   PAGES
   --------------------------------------------------------- */

function listPages() {
  const pages = [];
  if (fs.existsSync(path.join(ROOT, "thinking.html"))) { pages.push("thinking.html"); }
  const dir = path.join(ROOT, "thinking");
  if (fs.existsSync(dir)) {
    fs.readdirSync(dir)
      .filter((f) => f.endsWith(".html"))
      .sort()
      .forEach((f) => pages.push("thinking/" + f));
  }
  return pages
    .filter((p) => !EXCLUDE.has(p))
    .filter((p) => !filters.length || filters.some((f) => p.includes(f)));
}

/* ---------------------------------------------------------
   LOCAL SERVER (inside the browser, no port needed)
   Requests to the live origin are answered from disk, so the
   scripts see the real domain and compute the real canonical URLs.
   --------------------------------------------------------- */

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".gif": "image/gif", ".ico": "image/x-icon", ".woff2": "font/woff2", ".woff": "font/woff",
  ".mp4": "video/mp4", ".txt": "text/plain", ".xml": "application/xml"
};

function resolveFile(pathname) {
  let p = decodeURIComponent(pathname).replace(/^\/+/, "");
  const tries = [];
  if (!p || p.endsWith("/")) { tries.push(p + "index.html", p + "Index.html"); }
  else { tries.push(p, p + ".html"); }
  for (const t of tries) {
    const full = path.join(ROOT, t);
    if (full.startsWith(ROOT) && fs.existsSync(full) && fs.statSync(full).isFile()) { return full; }
  }
  return null;
}

async function setupRouting(context, sourceOverride) {

  await context.route("**/*", async (route) => {

    const url = new URL(route.request().url());

    if (url.origin === ORIGIN) {

      const rel = url.pathname.replace(/^\/+/, "");
      if (sourceOverride && sourceOverride.rel === rel) {
        return route.fulfill({ status: 200, contentType: TYPES[".html"], body: sourceOverride.text });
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

    if (ALLOW_NET) { return route.continue(); }
    return route.abort();
  });
}

/* ---------------------------------------------------------
   RENDER ONE PAGE
   Runs inside the browser: merges the rendered result into the
   original source document and returns the final HTML.
   --------------------------------------------------------- */

function mergeInPage(originalHtml) {

  const orig = new DOMParser().parseFromString(originalHtml, "text/html");

  /* If the source was already pre-rendered, put it back into its shell state first */
  const prior = orig.getElementById("prerender-shell");
  if (prior) {
    try {
      const map = JSON.parse(prior.textContent);
      Object.keys(map).forEach((id) => {
        const el = orig.getElementById(id);
        if (el) { el.innerHTML = map[id]; }
      });
    } catch (e) { /* ignore */ }
    prior.remove();
  }
  const oldHydrate = orig.getElementById("prerender-hydrate");
  if (oldHydrate) { oldHydrate.remove(); }

  /* Head: replace SEO tags with what the scripts produced */
  const seoSelectors = [
    "title",
    'meta[name="description"]',
    'link[rel="canonical"]',
    'meta[property^="og:"]',
    'meta[property^="article:"]',
    'meta[name^="twitter:"]',
    'script[type="application/ld+json"]'
  ].join(",");

  const rendered = Array.prototype.slice.call(document.head.querySelectorAll(seoSelectors))
    /* an empty JSON-LD block is invalid schema: drop it */
    .filter((el) => !(el.tagName === "SCRIPT" && !el.textContent.trim()));

  const anchor = orig.head.querySelector("title") || orig.head.firstChild;

  orig.head.querySelectorAll(seoSelectors).forEach((el) => el.remove());

  const fragment = orig.createDocumentFragment();
  rendered.forEach((el) => {
    fragment.appendChild(orig.importNode(el, true));
    fragment.appendChild(orig.createTextNode("\n"));
  });

  orig.head.insertBefore(fragment, anchor && anchor.parentNode === orig.head ? anchor : orig.head.firstChild);

  /* collapse runs of blank lines left in the head by earlier runs */
  Array.prototype.slice.call(orig.head.childNodes).forEach((n) => {
    if (n.nodeType === 3 && !n.textContent.trim()) { n.textContent = "\n"; }
  });
  Array.prototype.slice.call(orig.head.childNodes).forEach((n, i, all) => {
    if (n.nodeType === 3 && all[i - 1] && all[i - 1].nodeType === 3) { n.remove(); }
  });

  /* Containers the scripts fill: remember how they looked in the shell */
  const candidates = [];
  orig.body.querySelectorAll("[id]").forEach((el) => {
    if (el.tagName === "SCRIPT" || el.tagName === "STYLE") { return; }
    const live = document.getElementById(el.id);
    if (live && live.innerHTML.trim() !== el.innerHTML.trim()) { candidates.push(el); }
  });
  const roots = candidates.filter((el) => !candidates.some((o) => o !== el && o.contains(el)));
  const shell = {};
  roots.forEach((el) => { shell[el.id] = el.innerHTML; });

  /* Body: the rendered content (without any previous run's helper) */
  const liveBody = document.body.cloneNode(true);
  ["prerender-shell", "prerender-hydrate"].forEach((id) => {
    const old = liveBody.querySelector("#" + id);
    if (old) { old.remove(); }
  });
  while (liveBody.lastChild && liveBody.lastChild.nodeType === 3 && !liveBody.lastChild.textContent.trim()) {
    liveBody.removeChild(liveBody.lastChild);
  }
  orig.body.innerHTML = liveBody.innerHTML;

  /* Hydration helper.
     The finished page already holds its content for search engines and
     link previews. Your page scripts expect to build that content
     themselves, so at the very end of the page this puts the filled
     containers back to their original (empty) state, before any of
     your scripts run. Visitors see exactly what they saw before. */
  if (roots.length) {

    const json = orig.createElement("script");
    json.type = "application/json";
    json.id = "prerender-shell";
    json.textContent = JSON.stringify(shell).replace(/</g, "\\u003c");

    const hydrate = orig.createElement("script");
    hydrate.id = "prerender-hydrate";
    hydrate.textContent =
      "(function(){var h=document.getElementById('prerender-shell');if(!h){return;}" +
      "try{var m=JSON.parse(h.textContent);Object.keys(m).forEach(function(id){" +
      "var e=document.getElementById(id);if(e){e.innerHTML=m[id];}});}catch(e){}})();";

    orig.body.appendChild(orig.createTextNode("\n"));
    orig.body.appendChild(json);
    orig.body.appendChild(orig.createTextNode("\n"));
    orig.body.appendChild(hydrate);
    orig.body.appendChild(orig.createTextNode("\n"));
  }

  return "<!DOCTYPE html>\n<!-- Pre-rendered by prerender-thinking.mjs. Edit the page source or js/data/articles.js, then run the script again. -->\n" +
    orig.documentElement.outerHTML + "\n";
}

async function renderPage(browser, rel, sourceText, skipMerge) {

  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await setupRouting(context, sourceText ? { rel, text: sourceText } : null);

  const page = await context.newPage();
  const problems = [];

  page.on("pageerror", (e) => {
    /* Tailwind / analytics are blocked on purpose; ignore those */
    if (!/tailwind|gtag|dataLayer|AOS/i.test(String(e))) { problems.push("script error: " + String(e).split("\n")[0]); }
  });

  await page.goto(ORIGIN + "/" + rel, { waitUntil: "load" });

  /* Wait for the scripts to finish rendering */
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForFunction(() => {
    const text = document.body.innerText || "";
    if (/Loading (featured|latest) thinking/i.test(text)) { return false; }
    const c = document.querySelector('link[rel="canonical"]');
    return !!(c && c.getAttribute("href"));
  }, null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(700);

  const info = await page.evaluate(() => {
    const main = document.querySelector("main") || document.body;
    const canonical = document.querySelector('link[rel="canonical"]');
    const ld = Array.prototype.slice.call(document.querySelectorAll('script[type="application/ld+json"]'));
    let ldOk = ld.length > 0;
    ld.forEach((s) => { try { JSON.parse(s.textContent); } catch (e) { ldOk = false; } });
    const desc = document.querySelector('meta[name="description"]');
    return {
      title: document.title,
      canonical: canonical ? canonical.getAttribute("href") : "",
      description: desc ? desc.getAttribute("content") : "",
      h1: (document.querySelector("h1") || {}).textContent || "",
      h1Count: document.querySelectorAll("h1").length,
      h2Count: document.querySelectorAll("main h2").length,
      textLength: (main.innerText || "").trim().length,
      ldCount: ld.length,
      ldOk
    };
  });

  const html = skipMerge
    ? ""
    : await page.evaluate(mergeInPage, sourceText || fs.readFileSync(path.join(ROOT, rel), "utf8"));

  await context.close();
  return { html, info, problems };
}

/* ---------------------------------------------------------
   VERIFY
   Loads the finished page with your scripts running, as a visitor
   would, and checks they do not duplicate or lose content.
   --------------------------------------------------------- */

async function verify(browser, rel, html, before) {

  const again = await renderPage(browser, rel, html, true);
  const issues = [];

  const a = before.textLength, b = again.info.textLength;
  if (a && Math.abs(a - b) / a > 0.03) {
    issues.push(`content changes when the scripts run on the finished page (${a} to ${b} characters): possible duplicated or missing sections`);
  }
  if (before.h2Count !== again.info.h2Count) {
    issues.push(`heading count changes when the scripts run (${before.h2Count} to ${again.info.h2Count})`);
  }
  if (again.info.canonical !== before.canonical) { issues.push("canonical changes when the scripts run"); }

  return issues;
}

/* ---------------------------------------------------------
   CHECKS
   --------------------------------------------------------- */

function check(rel, info, problems) {

  const expected = ORIGIN + "/" + rel;
  const out = [...problems];

  if (!info.title || /^\s*$/.test(info.title)) { out.push("empty title"); }
  if (/Architecture Note Title|Loading/i.test(info.title)) { out.push(`placeholder title: "${info.title}"`); }
  if (!info.description) { out.push("no meta description"); }
  if (!info.canonical) { out.push("canonical is still empty"); }
  else if (info.canonical.split("#")[0] !== expected && !(rel === "thinking.html" && info.canonical.replace(/\/$/, "") === ORIGIN + "/thinking")) {
    out.push(`canonical is ${info.canonical} (page lives at ${expected})`);
  }
  if (info.h1Count !== 1) { out.push(`${info.h1Count} H1 elements (should be 1)`); }
  if (info.textLength < 800 && rel !== "thinking.html") { out.push(`only ${info.textLength} characters of content; the page may not have rendered`); }
  if (!info.ldCount) { out.push("no schema (JSON-LD)"); }
  else if (!info.ldOk) { out.push("schema (JSON-LD) is not valid JSON"); }

  return out;
}

/* ---------------------------------------------------------
   RUN
   --------------------------------------------------------- */

const pages = listPages();

if (!pages.length) {
  console.log("No pages matched.");
  process.exit(0);
}

console.log(`\nPre-rendering ${pages.length} page${pages.length === 1 ? "" : "s"}${DRY ? " (dry run, writing to prerender-out/)" : ""}\n`);

const browser = await chromium.launch();
const seen = new Map();
let warnings = 0;

for (const rel of pages) {

  const abs = path.join(ROOT, rel);
  const backup = path.join(ROOT, ".prerender-backup", rel);

  if (!DRY && !fs.existsSync(backup)) {
    fs.mkdirSync(path.dirname(backup), { recursive: true });
    fs.copyFileSync(abs, backup);
  }

  /* Notes and guest perspectives are complete static pages (built by build-notes.mjs / build-guests.mjs) */
  const generated = fs.readFileSync(abs, "utf8").slice(0, 700).match(/GENERATED by (build-[a-z]+\.mjs)/);
  if (generated) {
    console.log(`  - ${rel}  (static page built by ${generated[1]}, nothing to pre-render)`);
    continue;
  }

  /* Render from the page itself. A page that was already pre-rendered is put back
     into its empty state first, so you can edit pages directly and re-run any time. */
  const source = fs.readFileSync(abs, "utf8");

  let result;
  try {
    result = await renderPage(browser, rel, source);
  } catch (e) {
    console.log(`  x ${rel}\n      failed: ${String(e).split("\n")[0]}`);
    warnings++;
    continue;
  }

  /* Validate the schema in what will actually be saved */
  const ldBlocks = [...result.html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1].trim());
  result.info.ldCount = ldBlocks.length;
  result.info.ldOk = ldBlocks.every((t) => { try { JSON.parse(t); return true; } catch (e) { return false; } });

  const issues = check(rel, result.info, result.problems);

  try { issues.push(...await verify(browser, rel, result.html, result.info)); }
  catch (e) { issues.push("could not verify: " + String(e).split("\n")[0]); }

  const key = result.info.canonical || result.info.title;
  if (seen.has(key)) { issues.push(`same canonical as ${seen.get(key)} (duplicate page)`); }
  else { seen.set(key, rel); }

  const target = DRY ? path.join(ROOT, "prerender-out", rel) : abs;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, result.html, "utf8");

  console.log(`  ${issues.length ? "!" : "ok"} ${rel}  (${Math.round(result.html.length / 1024)} KB, ${result.info.textLength} characters of content)`);
  issues.forEach((i) => { console.log("      - " + i); warnings++; });
}

await browser.close();

console.log(warnings ? `\nDone with ${warnings} note${warnings === 1 ? "" : "s"} above.\n` : "\nDone. No issues.\n");
