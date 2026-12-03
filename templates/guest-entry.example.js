/* =========================================================
   GUEST PERSPECTIVE ENTRY: copy this into the articles list in
   js/data/articles.js (add a comma after the previous entry), edit
   it, then run:
       npm run build:guests
   The page is written to thinking/<slug>.html automatically.
   Every name, company and link below is a placeholder.
   ========================================================= */

{
  id: "guest-example-billing-performance",
  slug: "guest-example-billing-performance",             // permanent: it becomes the URL and the file name
  page: "thinking/guest-example-billing-performance.html", // always "thinking/" + slug + ".html"

  /* ---- Metadata shared by every form ---- */
  form: "guest",
  type: "Guest Perspective",
  category: "Performance",
  tags: ["SAP BRIM", "Performance", "Billing"],
  keywords: ["optional", "extra", "search terms"],

  title: "Scaling Billing Runs Without Rewriting the Architecture",
  subtitle: "A guest perspective on where billing performance is really won or lost.",
  description: "70 to 160 characters. Shown in search results and link previews.",

  hero: { type: "image", image: "assets/guest/billing-performance.jpg", eyebrow: "Guest Perspective" },
  image: "assets/guest/billing-performance.jpg",         // also the card image and the share image (1200x630)

  source: "Guest Contribution",
  icon: "fas fa-user-pen",                                 // icon on related cards
  featured: false,
  author: "Alex Example",                                  // must match authorProfile.name

  readingTime: "6 min read",
  date: "2026-11-20",
  dateModified: "2026-11-20",                              // optional

  /* ---- The guest author (opens in the dialog when the name is clicked) ---- */
  authorProfile: {
    name: "Alex Example",
    role: "Principal Consultant",
    company: "Example Consulting",
    photo: "assets/guest/alex-example.jpg",                // optional; initials are shown without it
    bio: [
      "Alex has spent fifteen years designing high-volume billing and finance platforms, with a focus on performance and operability.",
      "A second paragraph is optional. About 40 to 80 words reads best in the dialog."
    ],
    expertise: ["SAP BRIM", "Convergent Invoicing", "Performance engineering"],
    linkedin: "https://www.linkedin.com/in/example",       // the dialog's call to action
    website: ""                                            // optional secondary link
  },

  /* ---- Optional: for a piece first published elsewhere ---- */
  // originalPublication: { name: "Example Blog", url: "https://example.com/post", note: "Republished with the author's permission." },
  // disclosure: "Replaces the default line under About the author.",

  /* ---- Summary (shown right after the hero) ---- */
  summary: {
    text: "One or two sentences that tell a busy reader what this piece argues.",
    points: [
      "First key point.",
      "Second key point.",
      "Third key point."
    ]
  },

  /* ---- Opening paragraphs, before the first section ---- */
  intro: [
    "The first paragraph is shown larger, as the lede. Use ***bold italic***, **bold**, *italic*, `code` and [links](https://example.com).",
    "Further opening paragraphs follow in normal size."
  ],

  /* ---- Sections: each has a title and a list of content blocks ---- */
  sections: [

    {
      title: "Where the Time Goes",
      content: [

        { type: "paragraph", text: "A plain paragraph." },

        {
          type: "list",
          style: "bullet",                                 // bullet | number | checklist
          items: [
            "A simple string item",
            {
              text: "An item with sub-items, nested to any depth",
              subItems: [
                "A second-level item",
                {
                  text: "A second-level item with its own sub-items",
                  subItems: [
                    "A third-level item",
                    { text: "A third-level item with sub-items", subItems: ["A fourth-level item", "Another fourth-level item"] }
                  ]
                },
                { type: "paragraph", text: "A paragraph can sit inside a list item." },
                { type: "image", src: "assets/guest/diagram.png", alt: "Describe the image", caption: "An image inside a list item." }
              ]
            }
          ]
        },

        {
          type: "list",
          style: "number",
          items: [
            { text: "Step one", subItems: ["Detail a", "Detail b"] },
            "Step two"
          ]
        },

        { type: "callout", variant: "insight", title: "Optional title", text: "variants: insight, warning, ai, architecture, principle, question, note" },

        {
          type: "table",
          color: "slate",                                  // slate | teal | amber
          caption: "What the table shows",
          data: [
            ["FIRST COLUMN", "SECOND", "THIRD"],           // the first row is the header
            ["Row one", "A cell with **bold**", "Cell"],
            ["Row two", "Cell", "Cell"]
          ],
          note: "Optional note under the table."
        },

        { type: "quote", text: "A pull quote.", cite: "Optional source" },

        { type: "image", src: "assets/guest/figure.png", alt: "Describe the image", caption: "Optional caption.", size: "wide" },   // narrow | wide | full

        { type: "heading", text: "A sub-heading inside a section" },

        { type: "code", language: "text", title: "Optional title", code: "line one\nline two", caption: "Optional caption." }

      ]
    }

  ],

  /* ---- FAQ (also becomes FAQ schema for search engines) ---- */
  faq: [
    { question: "A question readers ask?", answer: "The answer, in a few sentences." },
    { question: "Another question?", answer: "Another answer." }
  ]
}
