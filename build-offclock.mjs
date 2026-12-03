#!/usr/bin/env node
/* =========================================================
   build-offclock.mjs
   Generates the static Off the Clock pages from your data.

   Usage (from the site root):
       node build-offclock.mjs

   Reads
     js/data/interests.js         the items (locomotives, analyses, places)
     js/data/offclock-config.js   chapter copy, URLs, publish switches
     templates/hub.html           page template

   Writes
     off-the-clock/index.html     the hub page (complete HTML, no JS needed)
     index.html                   refreshes the cards between the
                                  OFFCLOCK:START / OFFCLOCK:END markers
     interests.html               redirect for old /interests links
     sitemap.xml                  every public page
     robots.txt                   only if it does not exist yet

     off-the-clock/ai-finance/<slug>/index.html
                                  one static page per AI + Finance analysis
     off-the-clock/model-railroading/<slug>/index.html
                                  one static page per locomotive story
     off-the-clock/travel/<slug>/index.html
                                  one static page per place
                                  (pages are written for published chapters)
   Needs Node 18 or newer. No packages to install.
   ========================================================= */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ROOT = path.dirname(fileURLToPath(import.meta.url));

const config = require("./js/data/offclock-config.js");
const R = require("./js/non-data/offclock-render.js");

const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const exists = (p) => fs.existsSync(path.join(ROOT, p));

function write(p, text) {
  const full = path.join(ROOT, p);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text, "utf8");
  console.log("  wrote", p);
}

const today = new Date().toISOString().slice(0, 10);

/* ---------------------------------------------------------
   LOAD DATA
   interests.js is an ES module (export const interests = [...]).
   Evaluate its text so no package.json or file rename is needed.
   --------------------------------------------------------- */

function loadInterests() {
  const src = read("js/data/interests.js")
    .replace(/^\s*export\s+const\s+interests\s*=/m, "const interests =");
  return new Function(src + "\n;return interests;")();
}

const interests = loadInterests();
const model = R.buildModel(interests, config);

const origin = config.site.origin;
const hubPath = "/" + config.hub.slug + "/";
const hubUrl = origin + hubPath;
const esc = R.esc;

console.log("\nOff the Clock build");

/* ---------------------------------------------------------
   DATA LINT (warnings only, nothing is changed)
   --------------------------------------------------------- */

function lint() {
  const warn = [];
  const seen = new Set();
  let noAltTotal = 0;

  model.chapters.forEach((c) => {

    const dates = {};

    c.items.forEach((it) => {

      const key = c.slug + "/" + it.slug;
      if (!it.slug) { warn.push(`${c.title}: an item has no slug ("${it.title}")`); }
      if (seen.has(key)) { warn.push(`Duplicate slug: ${key}`); }
      seen.add(key);

      if (/ddc/i.test(it.slug || "")) {
        warn.push(`Slug "${it.slug}" looks like a typo for "dcc". Fix it before publishing: the slug becomes the permanent URL.`);
      }

      if (it.date) { (dates[it.date] = dates[it.date] || []).push(it.slug); }
      else { warn.push(`${c.title}: "${it.slug}" has no date`); }

      if (c.type !== "ai" && !it.cover) { warn.push(`${c.title}: "${it.slug}" has no cover image`); }
      if (c.type === "ai") {
        if (it.description && it.description.length > 160) { warn.push(`${c.title}: "${it.slug}" description is ${it.description.length} characters; search results cut it near 160 (set metaDescription to override)`); }
        if (!it.raw.link) { warn.push(`${c.title}: "${it.slug}" has no source link`); }
        if (!it.raw.intro) { warn.push(`${c.title}: "${it.slug}" has no intro (used as the opening lede)`); }
        if ((it.title + " | " + config.site.name).length > 70) { warn.push(`${c.title}: "${it.slug}" page title is long; search results cut it near 60 characters (set seoTitle to override)`); }
      }
      if (c.type === "ai" && !it.description) { warn.push(`${c.title}: "${it.slug}" has no description (used as the meta description)`); }

      if (c.type === "railroad" || c.type === "travel") {
        const noAlt = (it.raw.media || []).filter((m) => !m.alt && !m.caption).length;
        noAltTotal += noAlt;
        if (!(it.story || []).length) { warn.push(`${c.title}: "${it.slug}" has no story text`); }
      }

      if (c.type === "railroad" && it.details.year && it.date &&
          /^\d{4}$/.test(it.details.year) && it.details.year !== it.date.slice(0, 4)) {
        warn.push(`${c.title}: "${it.slug}" year ${it.details.year} differs from date ${it.date} (fine if the year is the model's release year)`);
      }
    });

    Object.keys(dates).forEach((d) => {
      if (dates[d].length > 2) {
        warn.push(`${c.title}: ${dates[d].length} items share the date ${d} (${dates[d].join(", ")}). Placeholder? It controls the sort order.`);
      }
    });
  });

  if (noAltTotal) {
    warn.push(`${noAltTotal} photos and videos have no "alt" or "caption" in interests.js. Alt text is generated from the item title ("<title> — photo 3 of 8"); add an alt per media entry for better accessibility and image search.`);
  }

  console.log(warn.length ? "\nData notes:" : "\nData notes: none");
  warn.forEach((w) => console.log("  !", w));
}

lint();
console.log("\nGenerating:");

/* ---------------------------------------------------------
   HUB PAGE
   --------------------------------------------------------- */

function hubJsonLd() {

  const itemList = [];

  model.chapters.forEach((c) => {
    if (c.published) {
      c.items.forEach((it) => itemList.push({ name: it.title, url: origin + it.url }));
    } else {
      itemList.push({ name: c.title, url: hubUrl + "#" + c.slug });
    }
  });

  const graph = [
    {
      "@type": "CollectionPage",
      "@id": hubUrl + "#page",
      name: config.hub.h1,
      url: hubUrl,
      description: config.hub.description,
      inLanguage: "en",
      isPartOf: { "@type": "WebSite", name: config.site.name, url: origin + "/" },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: itemList.map((x, i) => ({
          "@type": "ListItem", position: i + 1, name: x.name, url: x.url
        }))
      }
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: origin + "/" },
        { "@type": "ListItem", position: 2, name: config.hub.h1, item: hubUrl }
      ]
    }
  ];

  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 2)
    .replace(/</g, "\\u003c");
}

function routes() {
  const map = {};
  model.chapters.forEach((c) => {
    c.items.forEach((it) => { map[it.slug] = c.published ? it.url : hubPath + "#" + c.slug; });
  });
  return JSON.stringify(map).replace(/</g, "\\u003c");
}

function buildHub() {

  const tokens = {
    TITLE: esc(config.hub.title),
    DESCRIPTION: esc(config.hub.description),
    CANONICAL: esc(hubUrl),
    SITE_NAME: esc(config.site.name),
    OG_IMAGE: esc(origin + (config.hub.ogImage || config.site.ogImage)),
    JSONLD: hubJsonLd(),
    ROUTES: routes(),
    CHAPTER_NAV: R.renderChapterNav(model),
    HERO_INDEX: R.renderHeroIndex(model),
    CHAPTERS: R.renderChapters(model, { assetBase: "/" }),
    INTRO: esc(config.hub.intro),
    THREAD: esc(config.hub.thread),
    CLOSING: esc(config.closing)
  };

  let html = read("templates/hub.html");
  Object.keys(tokens).forEach((k) => { html = html.split("{{" + k + "}}").join(tokens[k]); });

  write(config.hub.slug + "/index.html", html);
}

/* ---------------------------------------------------------
   AI + FINANCE ARTICLE PAGES
   --------------------------------------------------------- */

const SOURCE_KIND = { blog: "blog post", article: "article", whitepaper: "whitepaper" };

function articleJsonLd(chapter, item, art, ogImage) {

  const post = item.raw;
  const url = origin + item.url;

  const graph = [
    {
      "@type": "Article",
      "@id": url + "#article",
      headline: item.title,
      description: item.description,
      url,
      mainEntityOfPage: url,
      datePublished: item.date,
      dateModified: item.date,
      inLanguage: "en",
      articleSection: item.tag || chapter.title,
      wordCount: art.words,
      image: ogImage,
      author: { "@type": "Person", name: config.site.name, url: origin + "/" },
      publisher: { "@type": "Person", name: config.site.name, url: origin + "/" },
      isBasedOn: {
        "@type": "CreativeWork",
        name: item.subtitle,
        url: post.link,
        publisher: { "@type": "Organization", name: item.source }
      },
      citation: post.link
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: origin + "/" },
        { "@type": "ListItem", position: 2, name: config.hub.h1, item: hubUrl },
        { "@type": "ListItem", position: 3, name: chapter.title, item: hubUrl + "#" + chapter.slug },
        { "@type": "ListItem", position: 4, name: item.title, item: url }
      ]
    }
  ];

  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 2)
    .replace(/</g, "\\u003c");
}

function buildAiPages() {

  model.chapters
    .filter((c) => c.type === "ai" && c.published)
    .forEach((chapter) => {

      const template = read("templates/article.html");
      const chapterUrl = hubPath + "#" + chapter.slug;

      chapter.items.forEach((item, i) => {

        const post = item.raw;
        const art = R.renderArticle(post, { assetBase: "/" });
        const img = R.firstImage(post);
        /* share image: post.ogImage, else the generated card (assets/og/<slug>.jpg), else the first image, else the default */
        const generatedCard = exists("assets/og/" + item.slug + ".jpg") ? origin + "/assets/og/" + item.slug + ".jpg" : "";
        const ogImage = post.ogImage ? origin + "/" + String(post.ogImage).replace(/^\/+/, "")
          : generatedCard || (img ? origin + img : origin + config.site.ogImage);
        const kind = SOURCE_KIND[(item.tag || "").toLowerCase()] || (item.tag || "piece").toLowerCase();

        const toc = art.toc.length >= 3
          ? '<nav class="oc-toc" aria-label="On this page"><span class="oc-toc-label">On this page</span><ol>' +
            art.toc.map((t) => '<li><a href="#' + esc(t.id) + '">' + esc(t.title) + "</a></li>").join("") +
            "</ol></nav>"
          : "";

        const sourceInner =
          '<span class="oc-art-source-label">Source material</span>' +
          "<strong>" + esc(item.source) + "</strong>" +
          "<p>This page is my own analysis of " + (/^[aeiou]/i.test(kind) ? "an " : "a ") + esc(kind) + " published by " + esc(item.source) +
          ". The original remains the work of its publisher.</p>" +
          (post.link
            ? '<a class="oc-art-source-link" href="' + esc(post.link) + '" target="_blank" rel="noopener noreferrer">' +
              '<span>Read the original</span><span aria-hidden="true">↗</span></a>'
            : "") +
          '<p>Views are my own. <a class="oc-art-source-fine" href="/disclaimer.html">Disclaimer</a></p>';

        const newer = chapter.items[i - 1];
        const older = chapter.items[i + 1];

        const pager =
          (newer
            ? '<a href="' + esc(newer.url) + '"><span>← Newer analysis</span><strong>' + esc(newer.title) + "</strong></a>"
            : '<a href="' + esc(chapterUrl) + '"><span>← Back</span><strong>All AI + Finance analyses</strong></a>') +
          (older
            ? '<a href="' + esc(older.url) + '"><span>Older analysis →</span><strong>' + esc(older.title) + "</strong></a>"
            : '<a href="' + esc(chapterUrl) + '"><span>Back →</span><strong>All AI + Finance analyses</strong></a>');

        const intro = String(art.lede || "");

        const tokens = {
          TITLE: esc((post.seoTitle || item.title) + " | " + config.site.name),
          DESCRIPTION: esc(post.metaDescription || item.description),
          CANONICAL: esc(origin + item.url),
          SITE_NAME: esc(config.site.name),
          OG_IMAGE: esc(ogImage),
          DATE_ISO: esc(item.date),
          DATE_LABEL: esc(R.fmtDate(item.date)),
          READ_TIME: esc(item.readTime || Math.max(1, Math.round(art.words / 200)) + " min read"),
          TAG: esc(item.tag),
          SOURCE: esc(item.source),
          CHAPTER_TITLE: esc(chapter.title),
          CHAPTER_URL: esc(chapterUrl),
          HUB_URL: esc(hubPath),
          JSONLD: articleJsonLd(chapter, item, art, ogImage),
          CHAPTER_NAV: R.renderChapterNav(model, { hubPath, active: chapter.slug }),
          H1: esc(item.title),
          BASIS: esc(item.subtitle),
          LEDE: esc(intro),
          LEDE_CLASS: intro.length > 320 ? " is-long" : "",
          TOC: toc,
          BODY: art.html,
          SOURCE_CARD: '<div class="oc-art-source">' + sourceInner + "</div>",
          SOURCE_CARD_INNER: sourceInner,
          PREV_NEXT: pager,
          CLOSING: esc(chapter.closing || config.closing)
        };

        let html = template;
        Object.keys(tokens).forEach((k) => { html = html.split("{{" + k + "}}").join(tokens[k]); });

        write(item.url.replace(/^\//, "") + "index.html", html);
      });
    });
}

/* ---------------------------------------------------------
   MODEL RAILROADING PAGES
   The same markup is shown in the hub dialog (fetched from these pages).
   --------------------------------------------------------- */

function railJsonLd(chapter, item) {

  const post = item.raw;
  const url = origin + item.url;
  const abs = (p) => origin + "/" + String(p).replace(/^\/+/, "");
  const media = post.media || [];
  const images = [post.cover].concat(media.filter((m) => m.type !== "video").map((m) => m.src))
    .filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).slice(0, 10).map(abs);

  const videos = media.filter((m) => m.type === "video").map((m, i) => ({
    "@type": "VideoObject",
    name: item.title + " — video " + (i + 1),
    description: R.excerpt((item.story || [])[0], 155),
    thumbnailUrl: abs(post.cover),
    uploadDate: item.date,
    contentUrl: abs(m.src)
  }));

  const d = item.details || {};
  const keywords = (chapter.type === "travel"
    ? ["travel", item.region, item.lesson]
    : ["model railroading", d.scale, d.manufacturer])
    .filter((x) => x && !/^(na|n\/a|--|multiple|all)$/i.test(String(x)));

  const article = {
    "@type": "Article",
    "@id": url + "#article",
    headline: item.title,
    description: R.excerpt((item.story || [])[0], 155),
    url,
    mainEntityOfPage: url,
    datePublished: item.date,
    dateModified: item.date,
    inLanguage: "en",
    articleSection: chapter.title,
    keywords: keywords.join(", "),
    image: images,
    author: { "@type": "Person", name: config.site.name, url: origin + "/" },
    publisher: { "@type": "Person", name: config.site.name, url: origin + "/" }
  };

  if (chapter.type === "travel") {
    article.contentLocation = { "@type": "Place", name: item.title };
  } else if (d.replica_of && !/^(na|n\/a|--)$/i.test(d.replica_of)) {
    article.about = { "@type": "Thing", name: d.replica_of };
  }

  if (videos.length) { article.video = videos; }

  const graph = [
    article,
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: origin + "/" },
        { "@type": "ListItem", position: 2, name: config.hub.h1, item: hubUrl },
        { "@type": "ListItem", position: 3, name: chapter.title, item: hubUrl + "#" + chapter.slug },
        { "@type": "ListItem", position: 4, name: item.title, item: url }
      ]
    }
  ];

  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 2)
    .replace(/</g, "\\u003c");
}

const MEDIA_PAGES = {
  railroad: { template: "templates/rail.html", render: R.renderRailItem },
  travel:   { template: "templates/travel.html", render: R.renderTripItem }
};

function buildMediaPages() {

  model.chapters
    .filter((c) => MEDIA_PAGES[c.type] && c.published)
    .forEach((chapter) => {

      const kind = MEDIA_PAGES[chapter.type];
      const template = read(kind.template);
      const chapterUrl = hubPath + "#" + chapter.slug;

      chapter.items.forEach((item, i) => {

        const desc = item.raw.metaDescription || R.excerpt((item.story || [])[0], 155);
        const ogImage = item.cover ? origin + "/" + item.cover.replace(/^\/+/, "") : origin + config.site.ogImage;

        const tokens = {
          TITLE: esc(item.raw.seoTitle ||
            (chapter.type === "travel" && item.lesson
              ? item.title + " — " + item.lesson + " | " + config.site.name
              : item.title + " | " + config.site.name)),
          DESCRIPTION: esc(desc),
          CANONICAL: esc(origin + item.url),
          SITE_NAME: esc(config.site.name),
          OG_IMAGE: esc(ogImage),
          DATE_ISO: esc(item.date),
          CHAPTER_TITLE: esc(chapter.title),
          CHAPTER_URL: esc(chapterUrl),
          HUB_URL: esc(hubPath),
          JSONLD: railJsonLd(chapter, item),
          CHAPTER_NAV: R.renderChapterNav(model, { hubPath, active: chapter.slug }),
          ITEM: kind.render(chapter, item, {
            assetBase: "/",
            hubPath,
            newer: chapter.items[i - 1],
            older: chapter.items[i + 1]
          }),
          CLOSING: esc(chapter.closing || config.closing)
        };

        let html = template;
        Object.keys(tokens).forEach((k) => { html = html.split("{{" + k + "}}").join(tokens[k]); });

        write(item.url.replace(/^\//, "") + "index.html", html);
      });
    });
}

/* ---------------------------------------------------------
   INDEX PAGE TEASER (between markers, keeps the file's line endings)
   --------------------------------------------------------- */

function injectTeaser() {

  const file = ["index.html", "Index.html"].find(exists);
  if (!file) { console.log("  skipped the home page (index.html not found)"); return; }

  let html = read(file);
  const nl = html.includes("\r\n") ? "\r\n" : "\n";

  const re = /<!-- OFFCLOCK:START[^>]*-->[\s\S]*?<!-- OFFCLOCK:END -->/;
  if (!re.test(html)) {
    console.log("  skipped " + file + " (OFFCLOCK markers not found)");
    return;
  }

  const teaser = R.renderTeaser(model, { assetBase: "", hubUrl: hubPath.slice(1) })
    .split("\n").join(nl);

  html = html.replace(re,
    "<!-- OFFCLOCK:START (generated by build-offclock.mjs, do not edit by hand) -->" + nl +
    teaser + nl +
    "<!-- OFFCLOCK:END -->");

  write(file, html);
}

/* ---------------------------------------------------------
   LEGACY /interests REDIRECT
   --------------------------------------------------------- */

function buildLegacyRedirect() {

  const aliases = {
    "model-railroad": "model-railroading",
    "railroad": "model-railroading",
    "model-railroading": "model-railroading",
    "ai": "ai-finance",
    "ai-finance": "ai-finance",
    "travel": "travel"
  };

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Moved: Off the Clock | ${esc(config.site.name)}</title>
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="${esc(hubUrl)}">
<meta http-equiv="refresh" content="0; url=${esc(hubPath)}">
<script>
(function () {
  var routes = ${routes()};
  var aliases = ${JSON.stringify(aliases)};
  var target = ${JSON.stringify(hubPath)};
  var params = new URLSearchParams(window.location.search);
  var item = params.get("item");
  if (item && routes[item]) { target = routes[item]; }
  else {
    params.forEach(function (v, k) { if (aliases[k]) { target = ${JSON.stringify(hubPath)} + "#" + aliases[k]; } });
    if (window.location.hash && target === ${JSON.stringify(hubPath)}) { target += window.location.hash; }
  }
  window.location.replace(target);
})();
</script>
</head>
<body>
<p>This page has moved to <a href="${esc(hubPath)}">Off the Clock</a>.</p>
</body>
</html>
`;

  write("interests.html", html);
}

/* ---------------------------------------------------------
   SITEMAP + ROBOTS
   --------------------------------------------------------- */

function buildSitemap() {

  const urls = [];
  const add = (loc, lastmod) => urls.push({ loc, lastmod });

  add(origin + "/", null);
  add(hubUrl, today);

  model.chapters.forEach((c) => {
    if (c.published) { c.items.forEach((it) => add(origin + it.url, it.date || null)); }
  });

  /* Left out of the sitemap on purpose. Remove a name from this list
     once that page is finished (or delete the file). */
  const EXCLUDE = new Set([
    "bridge-template.html",                          // template, not a real page
    "adr-fi-ca-vs-fi-ar.html",                       // old duplicate of fi-ca-vs-fi-ar.html
    "brim-Performance.html"                          // guest perspective not finished
  ]);

  ["thinking.html", "privacy.html", "disclaimer.html"].forEach((f) => {
    if (exists(f)) { add(origin + "/" + f, null); }
  });

  ["cases", "thinking"].forEach((dir) => {
    const full = path.join(ROOT, dir);
    if (!fs.existsSync(full)) { return; }
    fs.readdirSync(full)
      .filter((f) => f.endsWith(".html") && !EXCLUDE.has(f))
      .sort()
      .forEach((f) => add(origin + "/" + dir + "/" + f, null));
  });

  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) =>
      "  <url><loc>" + esc(u.loc) + "</loc>" +
      (u.lastmod ? "<lastmod>" + u.lastmod + "</lastmod>" : "") + "</url>"
    ).join("\n") + "\n</urlset>\n";

  write("sitemap.xml", xml);

  if (!exists("robots.txt")) {
    write("robots.txt", "User-agent: *\nAllow: /\n\nSitemap: " + origin + "/sitemap.xml\n");
  }
}

/* ---------------------------------------------------------
   RUN
   --------------------------------------------------------- */

buildHub();
buildAiPages();
buildMediaPages();
injectTeaser();
buildLegacyRedirect();
buildSitemap();

console.log("\nDone.\n");
