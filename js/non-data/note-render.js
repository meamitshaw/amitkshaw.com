/* =========================================================
   NOTE RENDERER
   Turns a Note entry from js/data/articles.js into HTML.

   Pure functions with no page dependencies. build-notes.mjs uses
   them to write each Note as a complete static page.

   Note data (form: "note"), the part inside `note: { ... }`:

     kind         observation | principle | pattern | pitfall | question
     observation  the central idea, one or two sentences
     body         the content, an ordered list of blocks (below)
     related      optional list of slugs to show under the note;
                  otherwise related thinking is chosen by shared tags

   Block types (every text field accepts light inline markup:
   **bold**, *italic*, `code`, [text](https://link)):

     { type: "heading",  text, level: 2 | 3 }
     { type: "paragraph", text }
     { type: "list",     style: "unordered" | "ordered" | "checklist", items: [ "text" | { title, text } ] }
     { type: "callout",  variant: "insight" | "principle" | "warning" | "question", title, text }
     { type: "code",     language, title, caption, code }
     { type: "table",    caption, columns: [..], rows: [[..], ..], note }
     { type: "quote",    text, cite }
     { type: "figure",   src, alt, caption }
     { type: "perspective", title, text }      the architect's closing view

   Older shapes still work and are converted automatically:
     note.sections: [ { heading, blocks: [...] } ]
     note.paragraphs: [ "text", ... ]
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

  function toArray(v) {
    if (v === undefined || v === null) { return []; }
    return Array.isArray(v) ? v : [v];
  }

  function slugify(text) {
    return String(text || "").toLowerCase()
      .replace(/[’']/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "section";
  }

  function asset(path) {
    if (!path) { return ""; }
    return /^https?:\/\//.test(path) ? path : "/" + String(path).replace(/^\/+/, "");
  }

  /* Light inline markup, applied after escaping so nothing can inject HTML */
  function inline(text) {

    var tokens = [];
    var s = esc(text);

    s = s.replace(/`([^`]+)`/g, function (m, code) {
      tokens.push("<code>" + code + "</code>");
      return "\u0000" + (tokens.length - 1) + "\u0000";
    });

    s = s.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");

    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*|mailto:[^\s)]+)\)/g, function (m, label, url) {
      var external = /^https?:/.test(url);
      return '<a href="' + url + '"' + (external ? ' target="_blank" rel="noopener noreferrer"' : "") + ">" + label + "</a>";
    });

    return s.replace(/\u0000(\d+)\u0000/g, function (m, i) { return tokens[Number(i)]; });
  }

  function plain(text) {
    return String(text || "")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\*\*\*([^*]+)\*\*\*/g, "$1")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/\*([^*]+)\*/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  }

  var KINDS = {
    observation: "Observation",
    principle: "Principle",
    pattern: "Pattern",
    pitfall: "Pitfall",
    question: "Open question"
  };

  var CALLOUT_LABELS = {
    insight: "Insight",
    principle: "Principle",
    warning: "Watch out",
    question: "Question"
  };

  function kindLabel(kind) {
    return KINDS[kind] || KINDS.observation;
  }

  /* ---------------------------------------------------
     NORMALISE
     Always returns { kind, observation, blocks }
     --------------------------------------------------- */

  function normalizeNote(entry) {

    var n = (entry && entry.note) || {};
    var blocks = [];

    if (Array.isArray(n.body)) {
      blocks = n.body.slice();
    } else if (Array.isArray(n.sections)) {
      n.sections.forEach(function (sec) {
        if (sec.heading) { blocks.push({ type: "heading", text: sec.heading, level: 2 }); }
        toArray(sec.blocks).forEach(function (b) { blocks.push(b); });
      });
    } else if (Array.isArray(n.paragraphs)) {
      n.paragraphs.forEach(function (p) { blocks.push({ type: "paragraph", text: p }); });
    }

    return {
      kind: n.kind || "observation",
      observation: n.observation || "",
      blocks: blocks,
      related: toArray(n.related)
    };
  }

  /* ---------------------------------------------------
     BLOCKS
     --------------------------------------------------- */

  function renderList(b) {

    var style = b.style || "unordered";
    var ordered = style === "ordered" || style === "numbered";
    var tag = ordered ? "ol" : "ul";
    var cls = "nt-list" + (ordered ? " nt-list--numbered" : "") + (style === "checklist" ? " nt-list--check" : "");

    return "<" + tag + ' class="' + cls + '">' + toArray(b.items).map(function (it) {
      if (it && typeof it === "object") {
        return "<li><strong>" + inline(it.title) + "</strong> " + inline(it.text) + "</li>";
      }
      return "<li>" + inline(it) + "</li>";
    }).join("") + "</" + tag + ">";
  }

  function renderCallout(b) {

    var variant = CALLOUT_LABELS[b.variant] ? b.variant : "insight";

    return '<aside class="nt-callout nt-callout--' + variant + '" role="note">' +
      '<span class="nt-callout-label">' + esc(b.title || CALLOUT_LABELS[variant]) + "</span>" +
      toArray(b.text).map(function (t) { return "<p>" + inline(t) + "</p>"; }).join("") +
    "</aside>";
  }

  function renderCode(b) {

    var code = String(b.code || "").replace(/^\n+|\s+$/g, "");

    return '<figure class="nt-code">' +
      '<div class="nt-code-head">' +
        '<span class="nt-code-title">' + esc(b.title || "Example") + "</span>" +
        (b.language ? '<span class="nt-code-lang">' + esc(b.language) + "</span>" : "") +
        '<button type="button" class="nt-copy" aria-label="Copy code">Copy</button>' +
      "</div>" +
      '<pre tabindex="0"><code' + (b.language ? ' class="language-' + esc(b.language) + '"' : "") + ">" + esc(code) + "</code></pre>" +
      (b.caption ? "<figcaption>" + inline(b.caption) + "</figcaption>" : "") +
    "</figure>";
  }

  function renderTable(b) {

    var cols = toArray(b.columns);

    return '<figure class="nt-table">' +
      '<div class="nt-table-wrap" tabindex="0" role="region" aria-label="' + esc(b.caption || "Table") + '"><table>' +
        (b.caption ? "<caption>" + esc(b.caption) + "</caption>" : "") +
        (cols.length ? "<thead><tr>" + cols.map(function (c) { return '<th scope="col">' + inline(c) + "</th>"; }).join("") + "</tr></thead>" : "") +
        "<tbody>" + toArray(b.rows).map(function (row) {
          return "<tr>" + toArray(row).map(function (cell, i) {
            return i === 0
              ? '<th scope="row">' + inline(cell) + "</th>"
              : "<td>" + inline(cell) + "</td>";
          }).join("") + "</tr>";
        }).join("") + "</tbody>" +
      "</table></div>" +
      (b.note ? "<figcaption>" + inline(b.note) + "</figcaption>" : "") +
    "</figure>";
  }

  function renderQuote(b) {
    return '<blockquote class="nt-quote">' +
      toArray(b.text).map(function (t) { return "<p>" + inline(t) + "</p>"; }).join("") +
      (b.cite ? "<footer>" + inline(b.cite) + "</footer>" : "") +
    "</blockquote>";
  }

  function renderFigure(b) {
    return '<figure class="nt-figure">' +
      '<img src="' + esc(asset(b.src)) + '" alt="' + esc(b.alt || "") + '" loading="lazy" decoding="async">' +
      (b.caption ? "<figcaption>" + inline(b.caption) + "</figcaption>" : "") +
    "</figure>";
  }

  function renderPerspective(b) {
    return '<aside class="nt-perspective">' +
      '<span class="nt-perspective-label">' + esc(b.title || "Architect’s perspective") + "</span>" +
      toArray(b.text).map(function (t) { return "<p>" + inline(t) + "</p>"; }).join("") +
    "</aside>";
  }

  /* Returns { html, toc: [{id, title}], words, issues: [] } */
  function renderBody(blocks) {

    var used = {};
    var toc = [];
    var issues = [];
    var words = 0;

    function uniqueId(title) {
      var base = slugify(title), id = base, n = 2;
      while (used[id]) { id = base + "-" + n++; }
      used[id] = true;
      return id;
    }

    function count(text) {
      words += plain(text).split(/\s+/).filter(Boolean).length;
    }

    var html = toArray(blocks).map(function (b, i) {

      switch (b && b.type) {

        case "heading": {
          var level = b.level === 3 ? 3 : 2;
          var id = uniqueId(b.text);
          if (level === 2) { toc.push({ id: id, title: plain(b.text) }); }
          count(b.text);
          return "<h" + level + ' class="nt-h' + level + '" id="' + id + '">' + inline(b.text) + "</h" + level + ">";
        }

        case "paragraph":
          count(b.text);
          return "<p>" + inline(b.text) + "</p>";

        case "list":
          toArray(b.items).forEach(function (it) { count(typeof it === "object" ? (it.title + " " + it.text) : it); });
          return renderList(b);

        case "callout":
          toArray(b.text).forEach(count);
          return renderCallout(b);

        case "code":
          if (!b.code) { issues.push("block " + (i + 1) + ": code block has no code"); }
          return renderCode(b);

        case "table":
          if (!toArray(b.rows).length) { issues.push("block " + (i + 1) + ": table has no rows"); }
          toArray(b.rows).forEach(function (r) { toArray(r).forEach(count); });
          return renderTable(b);

        case "quote":
          toArray(b.text).forEach(count);
          return renderQuote(b);

        case "figure":
          if (!b.alt) { issues.push("block " + (i + 1) + ": figure has no alt text"); }
          return renderFigure(b);

        case "perspective":
          toArray(b.text).forEach(count);
          return renderPerspective(b);

        default:
          issues.push("block " + (i + 1) + ": unknown block type \"" + (b && b.type) + "\"");
          return "";
      }

    }).join("\n");

    return { html: html, toc: toc, words: words, issues: issues };
  }

  /* ---------------------------------------------------
     RELATED THINKING
     Same selection rule as the article and guide pages:
     the same category +3, each shared tag +2, shared SAP
     topics +1, then the order in articles.js. A manual list
     (note.related, slugs) overrides it.
     --------------------------------------------------- */

  function hrefOf(x) {
    return x.bridge || x.page || x.link || "";
  }

  function tagsOf(x) {
    return (x.tags || x.keywords || []).map(function (t) { return String(t).toLowerCase(); });
  }

  function pickRelated(entry, all, limit) {

    var max = limit || 3;
    var candidates = all.map(function (x, i) { return { item: x, index: i }; })
      .filter(function (c) { return c.item.slug !== entry.slug && hrefOf(c.item); });

    var manual = toArray(entry.note && entry.note.related)
      .map(function (slug) { return candidates.filter(function (c) { return c.item.slug === slug; })[0]; })
      .filter(Boolean)
      .map(function (c) { return c.item; });

    if (manual.length) { return manual.slice(0, max); }

    var mine = tagsOf(entry);

    return candidates.map(function (c) {
      var theirs = tagsOf(c.item);
      var shared = theirs.filter(function (t) { return mine.indexOf(t) !== -1; });
      var sap = shared.filter(function (t) { return t.indexOf("sap") === 0; }).length;
      var score = (c.item.category && c.item.category === entry.category ? 3 : 0) + shared.length * 2 + sap;
      return { item: c.item, score: score, index: c.index };
    }).sort(function (a, b) {
      return b.score - a.score || a.index - b.index;
    }).slice(0, max).map(function (r) { return r.item; });
  }

  function renderRelated(items) {

    return items.map(function (x) {

      var href = hrefOf(x);
      var external = /^https?:\/\//.test(href);
      var url = external ? href : "/" + href.replace(/^\/+/, "");
      var tags = (x.tags || []).slice(0, 2).join(" · ");

      return '<a class="nt-rel-card" href="' + esc(url) + '"' +
          (external ? ' target="_blank" rel="noopener noreferrer"' : "") + ">" +
        (x.image ? '<img class="nt-rel-image" src="' + esc("/" + String(x.image).replace(/^\/+/, "")) + '" alt="" loading="lazy" decoding="async">' : "") +
        '<div class="nt-rel-body">' +
          '<div class="nt-rel-meta">' +
            '<span class="nt-rel-category">' + esc(x.category || x.type || "") + "</span>" +
            (tags ? '<span class="nt-rel-tags">' + esc(tags) + "</span>" : "") +
          "</div>" +
          "<h3>" + esc(x.title) + "</h3>" +
          '<p class="nt-rel-description">' + esc(x.description || "") + "</p>" +
        "</div>" +
        '<div class="nt-rel-footer">' +
          '<span class="nt-rel-source"><i class="' + esc(x.icon || "fas fa-link") + '" aria-hidden="true"></i>' + esc(x.source || "Amit Kumar Shaw") + "</span>" +
          '<span class="nt-rel-read">Read <i class="fas fa-arrow-right nt-rel-arrow" aria-hidden="true"></i></span>' +
        "</div>" +
      "</a>";

    }).join("");
  }

  /* ---------------------------------------------------
     DATES
     --------------------------------------------------- */

  function fmtDate(iso) {
    var d = new Date(iso + "T00:00:00Z");
    if (!iso || isNaN(d.getTime())) { return ""; }
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  }

  var api = {
    esc: esc, inline: inline, plain: plain, slugify: slugify, kindLabel: kindLabel,
    normalizeNote: normalizeNote, renderBody: renderBody,
    pickRelated: pickRelated, renderRelated: renderRelated, fmtDate: fmtDate
  };

  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.NoteRender = api; }

})(typeof window !== "undefined" ? window : globalThis);
