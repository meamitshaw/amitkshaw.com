#!/usr/bin/env node
/* =========================================================
   build-og-images.mjs
   Makes the 1200 x 630 share images (the preview card shown when a
   page is shared on LinkedIn, Slack, WhatsApp, X) and saves them to
   assets/og/<name>.jpg

   Usage (from the site root)
       node build-og-images.mjs                 home, Thinking, Off the Clock, and every
                                                 AI + Finance analysis
       node build-og-images.mjs --all           also every Thinking entry, locomotive and place
       node build-og-images.mjs --only kpmg     only names containing this
       node build-og-images.mjs --font "Family=/path/to/font.ttf"
                                                 use a local font file for a family (optional;
                                                 by default the cards load DM Serif Display,
                                                 IBM Plex Mono and Manrope from Google Fonts,
                                                 like the site)

   Needs Playwright (npm install, then npx playwright install chromium)
   and, for the brand fonts, an internet connection.

   Cards use the site's colours and type. To add a page, add a target
   in targets() below; the AI + Finance cards come straight from
   js/data/interests.js, so new analyses get a card automatically.
   ========================================================= */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ROOT = path.dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
const ALL = args.includes("--all");
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : "";
const fontArgs = args.reduce((acc, a, i) => (a === "--font" ? acc.concat(args[i + 1]) : acc), []);

let chromium;
try { ({ chromium } = await import("playwright")); }
catch (e) {
  console.error("\nPlaywright is not installed. From the site root run:\n  npm install\n  npx playwright install chromium\n");
  process.exit(1);
}

const config = require("./js/data/offclock-config.js");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const escHtml = (t) => String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const interests = new Function(read("js/data/interests.js").replace(/^\s*export\s+const\s+interests\s*=/m, "const interests =") + "\n;return interests;")();
const articles = new Function(read("js/data/articles.js") + "\n;return articles;")();

/* ---------------------------------------------------------
   TARGETS
   title may contain <em>…</em> to colour a phrase in the accent colour
   --------------------------------------------------------- */

function fmtDate(iso) {
  const d = new Date(iso + "T00:00:00Z");
  return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

function targets() {

  const t = [

    {
      name: "home",
      label: "SAP Solution Architect",
      eyebrow: "Enterprise architecture",
      title: "I architect the systems that turn <em>commercial complexity</em> into <em>financial truth.</em>",
      subtitle: "BRIM · RAR · FSCM · S/4HANA Finance",
      chips: [],
      footer: "amitkshaw.com"
    },

    {
      name: "thinking",
      label: "Thinking",
      eyebrow: "Decisions · Guides · Articles · Notes",
      title: "Architecture is rarely about finding the answer. <em>It is about understanding the decision.</em>",
      subtitle: "Architectural decisions, guides, articles, notes, and invited perspectives.",
      chips: [],
      footer: "amitkshaw.com/thinking"
    },

    {
      name: "off-the-clock",
      label: "Off the Clock",
      eyebrow: "Machines · Ideas · Places",
      title: "A little less architecture. <em>A little more curiosity.</em>",
      subtitle: "Model railroading, AI and finance, and travel: the details that make the world interesting.",
      chips: ["Model Railroading", "AI + Finance", "Travel"],
      footer: "amitkshaw.com/off-the-clock"
    }

  ];

  /* AI + Finance analyses */
  const ai = interests.find((s) => s.type === "ai");
  (ai ? ai.posts : []).forEach((p) => {
    t.push({
      name: p.slug,
      label: "Off the Clock / AI + Finance",
      eyebrow: "AI + Finance · Analysis",
      title: p.title,
      subtitle: p.source ? `My analysis of a ${String(p.tag || "piece").toLowerCase()} by ${p.source}` : "",
      chips: [p.source, p.tag].filter(Boolean),
      footer: fmtDate(p.date)
    });
  });

  if (ALL) {

    /* Thinking entries */
    articles.forEach((a) => {
      if (!a.slug || a.form === "guest" && !(a.sections || []).length) { return; }
      t.push({
        name: a.slug,
        label: "Thinking",
        eyebrow: a.type || a.form,
        title: a.title,
        subtitle: a.subtitle || "",
        chips: (a.tags || []).slice(0, 3),
        footer: fmtDate(a.date)
      });
    });

    /* Locomotives and places */
    interests.forEach((sec) => {
      if (sec.type === "railroad" || sec.type === "travel") {
        const chapter = config.chapters.find((c) => c.type === sec.type);
        (sec.items || []).forEach((it) => {
          t.push({
            name: it.slug,
            label: "Off the Clock / " + (chapter ? chapter.title : sec.type),
            eyebrow: sec.type === "travel" ? String(it.meta || "").split("•")[0].trim() : "Model Railroading",
            title: it.name,
            subtitle: sec.type === "travel" ? String(it.meta || "").split("•")[1] || "" : "",
            chips: [],
            footer: fmtDate(it.date)
          });
        });
      }
    });
  }

  /* de-duplicate names, first one wins */
  const seen = new Set();
  return t.filter((x) => (seen.has(x.name) ? false : seen.add(x.name)));
}

/* ---------------------------------------------------------
   FONTS
   --------------------------------------------------------- */

function fontsHtml() {

  let css = "";

  fontArgs.forEach((spec) => {
    const i = spec.indexOf("=");
    const family = spec.slice(0, i), file = spec.slice(i + 1);
    if (!fs.existsSync(file)) { console.log(`  ! font file not found: ${file}`); return; }
    const b64 = fs.readFileSync(file).toString("base64");
    css += `@font-face{font-family:"${family}";src:url(data:font/ttf;base64,${b64}) format("truetype");}\n`;
  });

  const link =
    '<link rel="preconnect" href="https://fonts.googleapis.com">' +
    '<link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=IBM+Plex+Mono:wght@400;500&family=Manrope:wght@400;500;600&display=block" rel="stylesheet">';

  return (css ? "<style>" + css + "</style>" : link);
}

/* ---------------------------------------------------------
   RENDER
   --------------------------------------------------------- */

const list = targets().filter((x) => !only || x.name.includes(only));

if (!list.length) { console.log("\nNo targets matched.\n"); process.exit(0); }

const template = read("templates/og.html");
const outDir = path.join(ROOT, "assets", "og");
fs.mkdirSync(outDir, { recursive: true });

console.log(`\nShare images (${list.length})\n`);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });

for (const x of list) {

  const html = template
    .replace("{{FONTS}}", fontsHtml())
    .replace("{{LABEL}}", escHtml(x.label))
    .replace("{{EYEBROW}}", escHtml(x.eyebrow))
    .replace("{{TITLE}}", escHtml(x.title).replace(/&lt;(\/?)em&gt;/g, "<$1em>"))
    .replace("{{SUBTITLE}}", escHtml(x.subtitle))
    .replace("{{CHIPS}}", (x.chips || []).map((c) => `<span>${escHtml(c)}</span>`).join(""))
    .replace("{{FOOTER}}", escHtml(x.footer));

  await page.setContent(html, { waitUntil: fontArgs.length ? "load" : "networkidle", timeout: 20000 }).catch(() => {});
  await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
  await page.waitForTimeout(150);

  /* the title shrinks to fit; re-run after fonts are ready */
  await page.evaluate(() => {
    const main = document.getElementById("main"), title = document.getElementById("title");
    let size = 88; title.style.fontSize = size + "px";
    while (size > 40 && main.scrollHeight > main.clientHeight + 1) { size -= 2; title.style.fontSize = size + "px"; }
  });

  const file = path.join(outDir, x.name + ".jpg");
  await page.screenshot({ path: file, type: "jpeg", quality: 88, clip: { x: 0, y: 0, width: 1200, height: 630 } });

  console.log(`  ok assets/og/${x.name}.jpg  (${Math.round(fs.statSync(file).size / 1024)} KB)`);
}

await browser.close();

console.log("\nDone. Upload the assets/og folder, then run: npm run build (so pages point to the new images).\n");
