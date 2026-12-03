/* =========================================================
   NOTE ENTRY: copy this into the articles list in js/data/articles.js
   (add a comma after the previous entry), edit it, then run:
       npm run build:notes
   The page is written to thinking/<slug>.html automatically.
   Delete the comments you do not need.
   ========================================================= */

{
  id: "architecture-notes-your-slug",
  slug: "architecture-notes-your-slug",            // permanent: it becomes the URL and the file name
  page: "thinking/architecture-notes-your-slug.html", // always "thinking/" + slug + ".html"

  form: "note",
  type: "Architecture Note",
  category: "Solution Architecture",
  tags: ["Tag One", "Tag Two", "Tag Three"],        // also drive the related thinking
  keywords: ["optional", "extra", "search terms"],

  title: "A Short, Specific Title",
  subtitle: "One line that says why this matters.",
  description: "70 to 160 characters. Shown in search results and link previews.",

  author: "Amit Kumar Shaw",
  date: "2026-11-20",                // YYYY-MM-DD
  dateModified: "2026-11-20",        // optional; shows "Updated" when later than date
  readingTime: "2 min read",         // shown on hub cards; the build warns if it is far off
  featured: false,
  source: "Personal Website",
  // image: "assets/thinking/your-note.jpg",   // optional share image (1200x630)
  // seoTitle: "Shorter title for search | Amit Kumar Shaw",

  note: {

    kind: "observation",             // observation | principle | pattern | pitfall | question

    observation: "The central idea in one or two sentences.",

    body: [

      { type: "heading", text: "The Observation" },                     // level 2 by default; level: 3 for a sub-heading

      { type: "paragraph", text: "Plain text. Use **bold**, *italic*, `code` and [links](https://example.com)." },

      {
        type: "list",
        style: "unordered",                                           // unordered | ordered | checklist
        items: ["First point", "Second point", { title: "Lead words:", text: "then the rest" }]
      },

      {
        type: "callout",
        variant: "insight",                                           // insight | principle | warning | question
        title: "Optional title",
        text: "A short aside that deserves attention."
      },

      {
        type: "table",
        caption: "What the table shows",
        columns: ["First column", "Second", "Third"],
        rows: [["Row label", "Cell", "Cell"], ["Row label", "Cell", "Cell"]],
        note: "Optional note under the table."
      },

      {
        type: "code",
        language: "yaml",
        title: "Optional title",
        code: "key: value\nlist:\n  - one\n  - two",
        caption: "Optional caption."
      },

      { type: "quote", text: "A quotation.", cite: "Source" },

      { type: "figure", src: "assets/thinking/diagram.png", alt: "Describe the image", caption: "Optional caption." },

      { type: "perspective", text: "Your closing view, in a sentence or two." }

    ],

    related: []                       // optional slugs to show under the note; empty = chosen from shared tags
  }
}
