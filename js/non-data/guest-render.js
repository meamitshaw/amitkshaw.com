/* =========================================================
   GUEST PERSPECTIVE RENDERER
   Turns a Guest Perspective entry from js/data/articles.js into HTML.
   Used by build-guests.mjs (Node). Content blocks follow the Guide form:

     paragraph   { type: "paragraph", text }
     list        { type: "list", style: "bullet" | "number" | "checklist",
                   items: [ "text" | { text, subItems: [ ... ] } ] }
                 Sub-items can be nested to any depth. A sub-item is a string,
                 another { text, subItems } item, or a block (paragraph,
                 list, image, callout, quote, table, code).
     callout     { type: "callout", variant: insight | warning | ai | architecture
                   | principle | question | note, title, text }
     quote       { type: "quote", text, cite }
     image       { type: "image", src, alt, caption, size: "narrow" | "wide" | "full" }
     table       { type: "table", data: [ [header cells], [row cells], ... ],
                   color: "slate" | "teal" | "amber", caption, note }
                 (or columns: [..], rows: [[..]] like Notes)
     code        { type: "code", language, title, caption, code }
     heading     { type: "heading", text, level: 3 }   a sub-heading inside a section

   Text accepts light inline markup: ***bold italic***, **bold**, *italic*,
   `code` and [links](https://example.com).
   ========================================================= */

"use strict";

const N = require("./note-render.js");

const esc = N.esc;
const inline = N.inline;
const plain = N.plain;
const slugify = N.slugify;

function arr(v) {
  if (v === undefined || v === null) { return []; }
  return Array.isArray(v) ? v : [v];
}

function asset(p) {
  if (!p) { return ""; }
  if (/^https?:\/\//.test(p)) { return p; }
  return "/" + String(p).replace(/^(\.\.\/)+/, "").replace(/^\/+/, "");
}

const CALLOUTS = {
  insight: "Insight",
  warning: "Watch out",
  ai: "AI perspective",
  architecture: "Architecture note",
  principle: "Principle",
  question: "Question",
  note: "Note"
};

/* ---------------------------------------------------------
   BLOCKS
   --------------------------------------------------------- */

function renderBlocks(blocks, ctx) {
  return arr(blocks).map((b) => renderBlock(b, ctx)).join("\n");
}

function renderBlock(b, ctx) {

  if (typeof b === "string") {
    ctx.words += plain(b).split(/\s+/).filter(Boolean).length;
    return "<p>" + inline(b) + "</p>";
  }

  switch (b && b.type) {

    case "paragraph":
      ctx.words += plain(b.text).split(/\s+/).filter(Boolean).length;
      return "<p>" + inline(b.text) + "</p>";

    case "heading":
      return '<h3 class="gp-h3">' + inline(b.text) + "</h3>";

    case "list":
      return renderList(b, ctx, 0);

    case "callout": {
      const variant = CALLOUTS[b.variant] ? b.variant : "insight";
      arr(b.text).forEach((t) => { ctx.words += plain(t).split(/\s+/).filter(Boolean).length; });
      return '<aside class="gp-callout gp-callout--' + variant + '" role="note">' +
        '<span class="gp-callout-label">' + esc(b.title || CALLOUTS[variant]) + "</span>" +
        arr(b.text).map((t) => "<p>" + inline(t) + "</p>").join("") +
      "</aside>";
    }

    case "quote":
      arr(b.text).forEach((t) => { ctx.words += plain(t).split(/\s+/).filter(Boolean).length; });
      return '<blockquote class="gp-quote">' +
        arr(b.text).map((t) => "<p>" + inline(t) + "</p>").join("") +
        (b.cite ? "<footer>" + inline(b.cite) + "</footer>" : "") +
      "</blockquote>";

    case "image":
      if (!b.alt) { ctx.issues.push("an image has no alt text (" + (b.src || "no src") + ")"); }
      return '<figure class="gp-figure gp-figure--' + esc(b.size || "wide") + '">' +
        '<img src="' + esc(asset(b.src)) + '" alt="' + esc(b.alt || "") + '" loading="lazy" decoding="async">' +
        (b.caption ? "<figcaption>" + inline(b.caption) + "</figcaption>" : "") +
      "</figure>";

    case "table":
      return renderTable(b, ctx);

    case "code": {
      if (!b.code) { ctx.issues.push("a code block has no code"); }
      const code = String(b.code || "").replace(/^\n+|\s+$/g, "");
      return '<figure class="gp-code"><div class="gp-code-head"><span>' + esc(b.title || "Example") + "</span>" +
        (b.language ? "<span>" + esc(b.language) + "</span>" : "") +
        '<button type="button" class="gp-copy" aria-label="Copy code">Copy</button></div>' +
        "<pre tabindex=\"0\"><code>" + esc(code) + "</code></pre>" +
        (b.caption ? "<figcaption>" + inline(b.caption) + "</figcaption>" : "") + "</figure>";
    }

    default:
      ctx.issues.push('unknown block type "' + (b && b.type) + '"');
      return "";
  }
}

/* Lists, with sub-items nested to any depth */
function renderList(b, ctx, depth) {

  const style = b.style === "number" || b.style === "numbered" || b.style === "ordered" ? "number"
    : b.style === "checklist" ? "check" : "bullet";
  const tag = style === "number" ? "ol" : "ul";

  const items = arr(b.items).map((it) => renderItem(it, ctx, depth, style)).join("");

  return "<" + tag + ' class="gp-list gp-list--' + style + " gp-depth-" + Math.min(depth, 3) + '">' + items + "</" + tag + ">";
}

function renderItem(it, ctx, depth, style) {

  if (typeof it === "string") {
    ctx.words += plain(it).split(/\s+/).filter(Boolean).length;
    return "<li>" + inline(it) + "</li>";
  }

  /* An item that is itself a block (paragraph, image, ...) */
  if (it && it.type && it.text === undefined && it.type !== "paragraph") {
    return "<li>" + renderBlock(it, ctx) + "</li>";
  }

  const text = it.text !== undefined ? it.text : "";
  ctx.words += plain(text).split(/\s+/).filter(Boolean).length;

  const subs = arr(it.subItems !== undefined ? it.subItems : it.items);

  let nested = "";

  if (subs.length) {

    /* Consecutive plain items form one nested list; blocks stand alone */
    let run = [];

    const flush = () => {
      if (run.length) {
        nested += renderList({ style: it.subStyle || (style === "number" ? "number" : "bullet"), items: run }, ctx, depth + 1);
        run = [];
      }
    };

    subs.forEach((s) => {
      const isBlock = s && typeof s === "object" && s.type && s.type !== "paragraph";
      if (isBlock) { flush(); nested += renderBlock(s, ctx); }
      else if (s && typeof s === "object" && s.type === "paragraph") { flush(); nested += renderBlock(s, ctx); }
      else { run.push(s); }
    });

    flush();
  }

  return "<li>" + (text ? '<span class="gp-li-text">' + inline(text) + "</span>" : "") + nested + "</li>";
}

function renderTable(b, ctx) {

  let head = [];
  let rows = [];

  if (Array.isArray(b.data)) {
    head = arr(b.data[0]);
    rows = b.data.slice(1);
  } else {
    head = arr(b.columns);
    rows = arr(b.rows);
  }

  if (!rows.length) { ctx.issues.push("a table has no rows"); }

  const colour = ["slate", "teal", "amber"].includes(b.color) ? b.color : "slate";

  rows.forEach((r) => arr(r).forEach((c) => { ctx.words += plain(c).split(/\s+/).filter(Boolean).length; }));

  return '<figure class="gp-table gp-table--' + colour + '">' +
    '<div class="gp-table-wrap" tabindex="0" role="region" aria-label="' + esc(b.caption || "Table") + '"><table>' +
    (b.caption ? "<caption>" + esc(b.caption) + "</caption>" : "") +
    (head.length ? "<thead><tr>" + head.map((c) => '<th scope="col">' + inline(c) + "</th>").join("") + "</tr></thead>" : "") +
    "<tbody>" + rows.map((r) => "<tr>" + arr(r).map((c) => "<td>" + inline(c) + "</td>").join("") + "</tr>").join("") + "</tbody>" +
    "</table></div>" +
    (b.note ? "<figcaption>" + inline(b.note) + "</figcaption>" : "") +
  "</figure>";
}

/* ---------------------------------------------------------
   FULL ARTICLE BODY
   Returns { html, toc, words, issues }
   --------------------------------------------------------- */

function renderArticle(entry) {

  const ctx = { words: 0, issues: [] };
  const used = {};
  const toc = [];

  function uniqueId(t) {
    const base = slugify(t);
    let id = base, n = 2;
    while (used[id]) { id = base + "-" + n++; }
    used[id] = true;
    return id;
  }

  /* Summary comes first in the page, so reserve its id */
  used["summary"] = true;
  used["faq"] = true;
  used["about-the-author"] = true;

  const intro = arr(entry.intro);

  const introHtml = intro.length
    ? '<div class="gp-intro">' + intro.map((p, i) => {
        ctx.words += plain(p).split(/\s+/).filter(Boolean).length;
        return '<p class="' + (i === 0 ? "gp-lede" + (plain(p).length > 300 ? " is-long" : "") : "") + '">' + inline(p) + "</p>";
      }).join("") + "</div>"
    : "";

  const sections = arr(entry.sections).map((sec) => {

    const id = uniqueId(sec.title || "section");
    toc.push({ id, title: plain(sec.title || "Section") });

    return '<section class="gp-section" id="' + id + '" aria-labelledby="' + id + '-h">' +
      '<h2 class="gp-h2" id="' + id + '-h">' + inline(sec.title) + "</h2>" +
      renderBlocks(sec.content, ctx) +
    "</section>";
  }).join("\n");

  return { html: introHtml + "\n" + sections, toc, words: ctx.words, issues: ctx.issues };
}

function renderSummary(entry) {

  const s = entry.summary || {};
  const text = arr(s.text);
  const points = arr(s.points || entry.keyTakeaways);

  if (!text.length && !points.length) { return ""; }

  return '<section class="gp-summary" id="summary" aria-labelledby="summary-h">' +
    '<span class="gp-label">In summary</span>' +
    '<h2 class="gp-sr" id="summary-h">Summary</h2>' +
    text.map((t) => "<p>" + inline(t) + "</p>").join("") +
    (points.length ? '<ul class="gp-points">' + points.map((p) => "<li>" + inline(p) + "</li>").join("") + "</ul>" : "") +
  "</section>";
}

function renderFaq(entry) {

  const faq = arr(entry.faq).filter((f) => f && f.question && f.answer);
  if (!faq.length) { return { html: "", side: "" }; }

  const html = '<section class="gp-faq" id="faq" aria-labelledby="faq-h">' +
    '<h2 class="gp-h2" id="faq-h">Frequently asked questions</h2>' +
    '<div class="gp-faq-list">' + faq.map((f, i) =>
      '<details class="gp-faq-item" id="faq-' + (i + 1) + '">' +
        "<summary><span>" + inline(f.question) + "</span><i class=\"fas fa-plus\" aria-hidden=\"true\"></i></summary>" +
        "<div class=\"gp-faq-answer\"><p>" + inline(f.answer) + "</p></div>" +
      "</details>").join("") +
    "</div></section>";

  const side = '<nav class="gp-faq-side" aria-label="Questions readers ask"><span class="gp-label">Questions readers ask</span><ol>' +
    faq.slice(0, 6).map((f, i) => '<li><a href="#faq-' + (i + 1) + '" data-faq="faq-' + (i + 1) + '">' + inline(f.question) + "</a></li>").join("") +
    "</ol></nav>";

  return { html, side };
}

function initials(name) {
  return String(name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
}

function renderAuthorCard(p) {

  const photo = p.photo
    ? '<img class="gp-avatar" src="' + esc(asset(p.photo)) + '" alt="' + esc(p.name) + '" width="96" height="96" loading="lazy" decoding="async">'
    : '<span class="gp-avatar gp-avatar--initials" aria-hidden="true">' + esc(initials(p.name)) + "</span>";

  const role = [p.role, p.company].filter(Boolean).join(", ");
  const bio = arr(p.bio);

  return { photo, role, bio };
}

module.exports = {
  renderArticle, renderSummary, renderFaq, renderAuthorCard, initials, asset, arr
};
