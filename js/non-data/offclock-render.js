/* =========================================================
   OFF THE CLOCK — RENDERER
   Pure functions that turn data into HTML strings.

   The same file runs in two places:
     - Node (build-offclock.mjs) to pre-render static HTML, so the
       hub page and the index teaser are complete without JavaScript
     - the browser, if you ever want to render client side

   Data:   js/data/interests.js + js/data/offclock-config.js
   ========================================================= */

(function (root) {

  "use strict";

  /* ---------------------------------------------------
     HELPERS
     --------------------------------------------------- */

  function esc(value) {
    if (value === undefined || value === null) { return ""; }
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function fmtDate(iso) {
    if (!iso) { return ""; }
    var d = new Date(iso + "T00:00:00Z");
    if (isNaN(d.getTime())) { return ""; }
    return d.toLocaleDateString("en-US", {
      month: "short", year: "numeric", timeZone: "UTC"
    });
  }

  function excerpt(text, max) {
    var t = String(text || "").replace(/\s+/g, " ").trim();
    if (t.length <= max) { return t; }
    var cut = t.slice(0, max);
    cut = cut.slice(0, cut.lastIndexOf(" "));
    return cut.replace(/[.,;:—-]+$/, "") + "…";
  }

  function plural(n, nouns) {
    return n + " " + (n === 1 ? nouns[0] : nouns[1]);
  }

  /* Spec values worth showing: skip placeholders such as NA, -- */
  function meaningful(v) {
    var s = String(v === undefined || v === null ? "" : v).trim();
    return s && !/^(na|n\/a|--|-|multiple|all)$/i.test(s);
  }

  function sortByDateDesc(items) {
    return items.slice().sort(function (a, b) {
      if (!a.date && !b.date) { return 0; }
      if (!a.date) { return 1; }
      if (!b.date) { return -1; }
      return new Date(b.date) - new Date(a.date);
    });
  }

  /* Cover paths in the data are relative to the site root.
     Pages in sub-folders pass assetBase "/" so they resolve. */
  function asset(path, base) {
    if (!path) { return ""; }
    return (base || "") + String(path).replace(/^\/+/, "");
  }

  function pageUrl(chapter, item) {
    return "/" + chapter.hubSlug + "/" + chapter.slug + "/" + item.slug + "/";
  }

  /* ---------------------------------------------------
     MODEL
     Normalises the three data shapes into one structure.
     --------------------------------------------------- */

  function buildModel(interests, config) {

    var hubSlug = config.hub.slug;

    var chapters = config.chapters.map(function (cfg) {

      var section = interests.filter(function (s) { return s.type === cfg.type; })[0] || {};
      var raw = section.items || section.posts || [];

      var items = sortByDateDesc(raw).map(function (it) {

        var meta = String(it.meta || "").split("•").map(function (s) { return s.trim(); });

        return {
          raw: it,
          slug: it.slug,
          date: it.date,
          title: it.name || it.title,
          subtitle: it.subtitle || "",
          cover: it.cover || "",
          details: it.details || {},
          theme: it.theme || "",
          region: meta[0] || "",
          lesson: meta[1] || "",
          source: it.source || "",
          tag: it.tag || "",
          readTime: it.readTime || "",
          description: it.description || "",
          story: Array.isArray(it.story) ? it.story : [],
          url: pageUrl({ hubSlug: hubSlug, slug: cfg.slug }, it)
        };
      });

      return Object.assign({}, cfg, {
        hubSlug: hubSlug,
        items: items,
        count: items.length,
        countLabel: plural(items.length, cfg.noun)
      });

    });

    return { config: config, chapters: chapters };
  }

  /* ---------------------------------------------------
     CARD PIECES
     --------------------------------------------------- */

  function wrap(chapter, item, className, inner, label) {
    if (chapter.published) {
      return '<a class="' + className + '" href="' + esc(item.url) + '"' +
        (chapter.modal ? ' data-oc-modal' : '') +
        ' aria-label="' + esc(label) + '">' + inner + '</a>';
    }
    return '<div class="' + className + '">' + inner + '</div>';
  }

  function arrow() {
    return '<span class="oc-arrow" aria-hidden="true">→</span>';
  }

  function img(item, base, alt) {
    return '<img src="' + esc(asset(item.cover, base)) + '" alt="' + esc(alt) +
      '" loading="lazy" decoding="async">';
  }

  /* ---------- Railroad ---------- */

  function railSpecs(details) {
    var rows = [
      ["Scale", details.scale],
      ["Maker", details.manufacturer],
      ["Year", details.year]
    ].filter(function (r) { return meaningful(r[1]); });

    if (!rows.length) { return ""; }

    return '<dl class="oc-spec">' + rows.map(function (r) {
      return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>';
    }).join("") + '</dl>';
  }

  function railCard(chapter, item, index, base, wide) {

    var featured = index === 0;

    var inner =
      '<div class="oc-card-media">' +
        img(item, base, item.title + " — model railroad locomotive") +
        '<span class="oc-card-chip">Open ' + arrow() + '</span>' +
      '</div>' +
      '<div class="oc-card-body">' +
        '<div class="oc-card-meta">' +
          '<time datetime="' + esc(item.date) + '">' + esc(fmtDate(item.date)) + '</time>' +
          (featured ? '<span>Latest</span>' : '') +
        '</div>' +
        '<h3 class="oc-card-title">' + esc(item.title) + '</h3>' +
        '<p class="oc-card-excerpt">' + esc(excerpt(item.story[0], featured ? 240 : 150)) + '</p>' +
        railSpecs(item.details) +
      '</div>';

    return '<article class="oc-rail-card' + (featured ? ' is-featured' : '') + (wide ? ' is-wide' : '') + '">' +
      wrap(chapter, item, "oc-card-link", inner, item.title) +
    '</article>';
  }

  /* ---------- AI + Finance ---------- */

  function aiRow(chapter, item, index) {

    var inner =
      '<span class="oc-ai-index">' + String(index + 1).padStart(2, "0") + '</span>' +
      '<div class="oc-ai-main">' +
        '<div class="oc-ai-meta">' +
          (item.tag ? '<span class="oc-ai-tag">' + esc(item.tag) + '</span>' : '') +
          (item.source ? '<span>Source: ' + esc(item.source) + '</span>' : '') +
        '</div>' +
        '<h3 class="oc-ai-title">' + esc(item.title) + '</h3>' +
        '<p class="oc-ai-desc">' + esc(item.description) + '</p>' +
      '</div>' +
      '<div class="oc-ai-side">' +
        '<time datetime="' + esc(item.date) + '">' + esc(fmtDate(item.date)) + '</time>' +
        (item.readTime ? '<span>' + esc(item.readTime.replace(/\s*read$/i, "")) + '</span>' : '') +
        arrow() +
      '</div>';

    return '<li class="oc-ai-row">' + wrap(chapter, item, "oc-ai-link", inner, item.title) + '</li>';
  }

  /* ---------- Travel ---------- */

  function travelPanel(chapter, item, index, base) {

    var inner =
      img(item, base, item.title + " — travel photograph") +
      '<span class="oc-panel-wash" aria-hidden="true"></span>' +
      '<span class="oc-panel-num">' + String(index + 1).padStart(2, "0") + '</span>' +
      '<div class="oc-panel-body">' +
        '<span class="oc-panel-region">' + esc(item.region) + '</span>' +
        '<h3 class="oc-panel-title">' + esc(item.title) + '</h3>' +
        '<p class="oc-panel-lesson">' + esc(item.lesson) + '</p>' +
        '<span class="oc-panel-date">' + esc(fmtDate(item.date)) + ' ' + arrow() + '</span>' +
      '</div>';

    return '<article class="oc-panel" data-theme="' + esc(item.theme) + '">' +
      wrap(chapter, item, "oc-panel-link", inner, item.title + " — " + item.lesson) +
    '</article>';
  }

  /* ---------------------------------------------------
     CHAPTERS (hub page)
     --------------------------------------------------- */

  var SURFACES = { railroad: "surface", ai: "dark", travel: "paper" };

  function renderChapter(chapter, base) {

    var body = "";

    if (chapter.type === "railroad") {
      var rest = Math.max(chapter.items.length - 1, 0);
      var rem = rest % 4;
      var lastSpan = rem ? 5 - rem : 1;

      body = '<div class="oc-rail-grid" style="--oc-last-span:' + lastSpan + '">' +
        chapter.items.map(function (it, i) {
          return railCard(chapter, it, i, base, lastSpan > 1 && i === chapter.items.length - 1);
        }).join("") +
      '</div>';
    }

    if (chapter.type === "ai") {
      body = '<ol class="oc-ai-list">' +
        chapter.items.map(function (it, i) { return aiRow(chapter, it, i); }).join("") +
      '</ol>';
    }

    if (chapter.type === "travel") {
      body = '<div class="oc-panels">' +
        chapter.items.map(function (it, i) { return travelPanel(chapter, it, i, base); }).join("") +
      '</div>';
    }

    return (
      '<section id="' + esc(chapter.slug) + '" class="oc-chapter oc-chapter--' + SURFACES[chapter.type] +
        '" aria-labelledby="h-' + esc(chapter.slug) + '">' +
        '<div class="oc-container">' +
          '<header class="oc-chapter-head oc-reveal">' +
            '<span class="oc-chapter-num">' + esc(chapter.number) + '</span>' +
            '<div class="oc-chapter-heading">' +
              '<div class="oc-kicker">' + esc(chapter.kicker) + '</div>' +
              '<h2 id="h-' + esc(chapter.slug) + '">' + esc(chapter.title) + '</h2>' +
              '<p class="oc-chapter-intro">' + esc(chapter.intro) + '</p>' +
              '<p class="oc-chapter-note">' + esc(chapter.note) + '</p>' +
            '</div>' +
            '<span class="oc-chapter-count">' + esc(chapter.countLabel) + '</span>' +
          '</header>' +
          '<div class="oc-reveal">' + body + '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function renderChapters(model, opts) {
    var base = (opts && opts.assetBase) || "/";
    return model.chapters.map(function (c) { return renderChapter(c, base); }).join("\n\n");
  }

  /* ---------------------------------------------------
     HERO INDEX (hub page)
     --------------------------------------------------- */

  function renderHeroIndex(model) {
    return '<ol class="oc-hero-index">' + model.chapters.map(function (c) {
      return '<li><a href="#' + esc(c.slug) + '">' +
        '<span class="oc-hero-index-num">' + esc(c.number) + '</span>' +
        '<span class="oc-hero-index-title">' + esc(c.title) + '</span>' +
        '<span class="oc-hero-index-count">' + esc(c.countLabel) + '</span>' +
        '<span class="oc-arrow" aria-hidden="true">↓</span>' +
      '</a></li>';
    }).join("") + '</ol>';
  }

  function renderChapterNav(model, opts) {
    var hubPath = (opts && opts.hubPath) || "";
    var active = opts && opts.active;
    return model.chapters.map(function (c) {
      var on = active === c.slug;
      return '<a href="' + esc(hubPath) + '#' + esc(c.slug) + '" data-chapter="' + esc(c.slug) + '"' +
        (on ? ' class="is-active" aria-current="true"' : '') + '>' + esc(c.title) + '</a>';
    }).join("");
  }

  /* ---------------------------------------------------
     TEASER (index page)
     One card per chapter, led by its latest item.
     --------------------------------------------------- */

  function renderTeaser(model, opts) {

    var base = (opts && opts.assetBase) || "";
    var hub = (opts && opts.hubUrl) || ("/" + model.config.hub.slug + "/");

    return '<div class="offclock-cards">' + model.chapters.map(function (c) {

      var latest = c.items[0];
      var media;

      if (c.type === "ai") {
        media = '<div class="offclock-card-media offclock-card-media--type" aria-hidden="true">' +
          '<span class="offclock-card-count">' + String(c.count).padStart(2, "0") + '</span>' +
          '<span class="offclock-card-count-label">' + esc(c.count === 1 ? c.noun[0] : c.noun[1]) + '</span>' +
        '</div>';
      } else {
        media = '<div class="offclock-card-media">' +
          (latest ? img(latest, base, latest.title) : '') +
        '</div>';
      }

      return (
        '<a class="offclock-card" href="' + esc(hub) + '#' + esc(c.slug) + '">' +
          media +
          '<div class="offclock-card-body">' +
            '<div class="offclock-card-top">' +
              '<span>' + esc(c.number) + '</span>' +
              '<span>' + esc(c.countLabel) + '</span>' +
            '</div>' +
            '<h3 class="offclock-card-title">' + esc(c.title) + '</h3>' +
            '<p class="offclock-card-intro">' + esc(c.intro) + '</p>' +
            (latest ? '<p class="offclock-card-latest"><span>Latest</span>' + esc(latest.title) + '</p>' : '') +
            '<span class="offclock-card-cta">Explore ' + arrow() + '</span>' +
          '</div>' +
        '</a>'
      );

    }).join("") + '</div>';
  }


  /* ---------------------------------------------------
     ARTICLE BODY (AI + Finance pages)

     Content blocks in interests.js:
       { title, type: paragraph | paragraphs | quote | highlight | image | list }
       { title, sections: [ { subtitle, type, text | items | src } ] }

     Text conventions understood:
       "## Heading" in a subtitle      the hashes are dropped
       lines starting " - " or "# "     bullet list
       lines starting "1. "            numbered list
       "Lead words: rest of the line"  the lead is set in bold (list items)
     --------------------------------------------------- */

  function slugify(text) {
    return String(text || "").toLowerCase()
      .replace(/[’']/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "section";
  }

  function toArray(v) {
    if (v === undefined || v === null) { return []; }
    return Array.isArray(v) ? v : [v];
  }

  function stripHashes(t) {
    return String(t || "").replace(/^\s*#+\s*/, "").trim();
  }

  function leadBold(text) {
    var t = String(text);
    var i = t.indexOf(": ");
    if (i > 0 && i <= 70 && !/[.!?]/.test(t.slice(0, i))) {
      return "<strong>" + esc(t.slice(0, i + 1)) + "</strong> " + esc(t.slice(i + 2));
    }
    return esc(t);
  }

  function paragraphsHTML(lines) {

    var out = "";
    var i = 0;

    while (i < lines.length) {

      var line = String(lines[i]);

      if (/^\s*[-•#]\s+/.test(line)) {
        var ul = "";
        while (i < lines.length && /^\s*[-•#]\s+/.test(String(lines[i]))) {
          ul += "<li>" + leadBold(String(lines[i]).replace(/^\s*[-•#]\s+/, "")) + "</li>";
          i++;
        }
        out += '<ul class="oc-art-list">' + ul + "</ul>";
        continue;
      }

      if (/^\s*\d+[.)]\s+/.test(line)) {
        var ol = "";
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(String(lines[i]))) {
          ol += "<li>" + leadBold(String(lines[i]).replace(/^\s*\d+[.)]\s+/, "")) + "</li>";
          i++;
        }
        out += '<ol class="oc-art-list oc-art-list--numbered">' + ol + "</ol>";
        continue;
      }

      if (line.trim()) { out += "<p>" + esc(line.trim()) + "</p>"; }
      i++;
    }

    return out;
  }

  function listHTML(items, style) {
    var tag = style === "number" || style === "numbered" || style === "ordered" ? "ol" : "ul";
    return "<" + tag + ' class="oc-art-list' + (tag === "ol" ? " oc-art-list--numbered" : "") + '">' +
      toArray(items).map(function (it) { return "<li>" + leadBold(it) + "</li>"; }).join("") +
      "</" + tag + ">";
  }

  function figureHTML(sec, base) {
    return '<figure class="oc-art-figure">' +
      '<img src="' + esc(asset(sec.src, base)) + '" alt="' + esc(sec.caption || sec.title || "") + '" loading="lazy" decoding="async">' +
      (sec.caption ? "<figcaption>" + esc(sec.caption) + "</figcaption>" : "") +
    "</figure>";
  }

  function sectionHTML(sec, base) {

    var h3 = sec.subtitle ? '<h3 class="oc-art-h3">' + esc(stripHashes(sec.subtitle)) + "</h3>" : "";

    if (sec.type === "list") { return h3 + listHTML(sec.items, sec.style); }

    if (sec.type === "image") { return h3 + figureHTML(sec, base); }

    if (sec.type === "quote") {
      return h3 + '<div class="oc-art-take"><span>My take</span>' + paragraphsHTML(toArray(sec.text)) + "</div>";
    }

    return h3 + paragraphsHTML(toArray(sec.text));
  }

  function plainText(post) {
    var parts = [post.intro || ""];
    (post.content || []).forEach(function (b) {
      [b].concat(b.sections || []).forEach(function (x) {
        toArray(x.text).forEach(function (t) { parts.push(t); });
        toArray(x.items).forEach(function (t) { parts.push(t); });
      });
    });
    return parts.join(" ");
  }

  /* Returns { html, toc: [{id, title}], words } */
  function renderArticle(post, opts) {

    var base = (opts && opts.assetBase) || "/";
    var used = {};
    var toc = [];

    function uniqueId(title) {
      var id = slugify(title), n = 2, base0 = id;
      while (used[id]) { id = base0 + "-" + n++; }
      used[id] = true;
      return id;
    }

    /* The intro in the data is an excerpt of the opening paragraphs.
       When it overlaps the body, promote the first body paragraph to be
       the lede, so nothing is shown twice. Otherwise use the intro. */
    function norm(t) { return String(t || "").replace(/\s+/g, " ").trim(); }

    var intro = norm(post.intro);
    var lede = intro;
    var blocks = JSON.parse(JSON.stringify(post.content || []));
    var overlaps = false;

    if (blocks[0]) {
      var first = blocks[0].sections ? blocks[0].sections[0] : blocks[0];
      var txt = toArray(first && first.text);
      var p0 = norm(txt[0]);

      if (p0 && (!intro || intro.indexOf(p0) === 0 || p0.indexOf(intro) === 0)) {
        lede = p0;
        first.text = txt.slice(1);
        overlaps = true;
      }
    }

    var html = blocks.map(function (b) {

      if (b.type === "highlight") {
        return '<aside class="oc-art-highlight" aria-label="Key takeaway">' +
          "<span>Key takeaway</span><p>" + esc(toArray(b.text).join(" ")) + "</p></aside>";
      }

      var inner = (b.sections ? b.sections : [b]).map(function (s) { return sectionHTML(s, base); }).join("");

      if (!inner.replace(/<[^>]+>/g, "").trim() && inner.indexOf("<img") === -1) { return ""; }

      var id = b.title ? uniqueId(b.title) : "";
      if (b.title) { toc.push({ id: id, title: b.title }); }

      return '<section class="oc-art-section"' + (id ? ' aria-labelledby="' + id + '"' : "") + ">" +
        (b.title ? '<h2 class="oc-art-h2" id="' + id + '">' + esc(b.title) + "</h2>" : "") +
        inner + "</section>";

    }).join("\n");

    var words = plainText({ intro: overlaps ? "" : intro, content: post.content })
      .split(/\s+/).filter(Boolean).length;

    return { html: html, toc: toc, words: words, lede: lede };
  }

  function firstImage(post) {
    var found = "";
    (post.content || []).forEach(function (b) {
      [b].concat(b.sections || []).forEach(function (x) {
        if (!found && x.type === "image" && x.src) { found = x.src; }
      });
    });
    return found;
  }


  /* ---------------------------------------------------
     MODEL RAILROADING ITEM (page and modal share this markup)

     The standalone page is the real thing. On the hub, a click
     fetches that page and shows this same fragment in a dialog,
     so the page and the modal can never drift apart.
     --------------------------------------------------- */

  function railSlides(item, base) {

    var media = item.raw.media || [];
    var total = media.length;

    return media.map(function (m, i) {

      var src = asset(m.src, base);
      var n = (i + 1) + " of " + total;
      var label = m.alt || m.caption ||
        (item.title + " — " + (m.type === "video" ? "video " : "photo ") + n);

      var inner = m.type === "video"
        ? '<video controls playsinline preload="none" src="' + esc(src) + '#t=0.1" aria-label="' + esc(label) + '"></video>'
        : '<img src="' + esc(src) + '" alt="' + esc(label) + '" decoding="async"' + (i === 0 ? "" : ' loading="lazy"') + '>';

      return '<figure class="oc-gallery-slide" data-type="' + (m.type === "video" ? "video" : "image") +
        '" role="group" aria-roledescription="slide" aria-label="' + n + '">' + inner +
        (m.caption ? "<figcaption>" + esc(m.caption) + "</figcaption>" : "") + "</figure>";

    }).join("");
  }

  function railPlate(item) {

    var d = item.details || {};

    var rows = [
      ["Scale", d.scale],
      ["Manufacturer", d.manufacturer],
      ["Year", d.year],
      ["Replica of", d.replica_of],
      ["Added", fmtDate(item.date)]
    ].filter(function (r) { return meaningful(r[1]); });

    if (!rows.length) { return ""; }

    return '<dl class="oc-plate">' + rows.map(function (r) {
      return "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>";
    }).join("") + "</dl>";
  }

  function railPager(chapter, newer, older, hubPath, label) {

    function a(item, label) {
      return '<a href="' + esc(item.url) + '" data-oc-modal><span>' + label + "</span><strong>" + esc(item.title) + "</strong></a>";
    }

    var back = '<a href="' + esc(hubPath) + '#' + esc(chapter.slug) + '" data-oc-close><span>Back</span><strong>All ' + esc(chapter.title) + "</strong></a>";

    return '<nav class="oc-item-pager" aria-label="' + esc(label || "More items") + '">' +
      (newer ? a(newer, "← Newer") : back) +
      (older ? a(older, "Older →") : back) +
    "</nav>";
  }

  function renderRailItem(chapter, item, opts) {

    var base = (opts && opts.assetBase) || "/";
    var hubPath = (opts && opts.hubPath) || "/";
    var story = item.story || [];
    var lede = story[0] || "";

    return (
      '<div class="oc-item" data-oc-item data-title="' + esc(item.title) + '">' +

        '<header class="oc-item-head">' +
          '<div class="oc-kicker">' + esc(chapter.title) + '</div>' +
          '<h1 class="oc-item-title">' + esc(item.title) + '</h1>' +
        '</header>' +

        '<section class="oc-gallery" tabindex="0" aria-roledescription="carousel" aria-label="Photos and video: ' + esc(item.title) + '">' +
          '<div class="oc-gallery-stage">' + railSlides(item, base) + '</div>' +
        '</section>' +

        '<div class="oc-item-grid">' +
          '<aside class="oc-item-aside" aria-label="Specifications">' +
            '<span class="oc-plate-label">Spec plate</span>' + railPlate(item) +
          '</aside>' +
          '<div class="oc-item-story">' +
            (lede ? '<p class="oc-item-lede' + (lede.length > 320 ? " is-long" : "") + '">' + esc(lede) + "</p>" : "") +
            story.slice(1).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
          '</div>' +
        '</div>' +

        railPager(chapter, opts && opts.newer, opts && opts.older, hubPath, "More locomotives") +

      '</div>'
    );
  }


  /* ---------------------------------------------------
     TRAVEL ITEM (page and modal share this markup)
     A story viewer on one side, the field note on the other.
     --------------------------------------------------- */

  function renderTripItem(chapter, item, opts) {

    var base = (opts && opts.assetBase) || "/";
    var hubPath = (opts && opts.hubPath) || "/";
    var story = item.story || [];
    var lede = story[0] || "";

    return (
      '<div class="oc-item oc-trip" data-oc-item data-kind="trip" data-title="' + esc(item.title) + '" data-theme="' + esc(item.theme) + '">' +

        '<div class="oc-trip-viewer" tabindex="0" role="region" aria-roledescription="carousel" ' +
          'aria-label="Photos and video: ' + esc(item.title) + '">' +
          '<div class="oc-trip-stage">' + railSlides(item, base) + '</div>' +
        '</div>' +

        '<div class="oc-trip-note">' +
          '<div class="oc-kicker">' + esc(chapter.title) + (item.region ? " · " + esc(item.region) : "") + '</div>' +
          '<h1 class="oc-trip-title">' + esc(item.title) + '</h1>' +
          (item.lesson ? '<p class="oc-trip-lesson">' + esc(item.lesson) + '</p>' : '') +
          '<time class="oc-trip-date" datetime="' + esc(item.date) + '">' + esc(fmtDate(item.date)) + '</time>' +
          '<div class="oc-trip-story">' +
            (lede ? '<p class="oc-trip-lede' + (lede.length > 320 ? " is-long" : "") + '">' + esc(lede) + '</p>' : '') +
            story.slice(1).map(function (para) { return "<p>" + esc(para) + "</p>"; }).join("") +
          '</div>' +
          railPager(chapter, opts && opts.newer, opts && opts.older, hubPath, "More places") +
        '</div>' +

      '</div>'
    );
  }

  /* ---------------------------------------------------
     EXPORT
     --------------------------------------------------- */

  var api = {
    esc: esc,
    fmtDate: fmtDate,
    excerpt: excerpt,
    buildModel: buildModel,
    renderChapters: renderChapters,
    renderHeroIndex: renderHeroIndex,
    renderChapterNav: renderChapterNav,
    renderArticle: renderArticle,
    renderRailItem: renderRailItem,
    renderTripItem: renderTripItem,
    firstImage: firstImage,
    slugify: slugify,
    renderTeaser: renderTeaser
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.OffclockRender = api;
  }

})(typeof window !== "undefined" ? window : globalThis);
