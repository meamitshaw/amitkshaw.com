/* =========================================================
   OFF THE CLOCK — CONFIGURATION
   Chapter copy, URLs and publish switches.

   The items themselves (locomotives, analyses, places) live in
   js/data/interests.js. This file only describes how they are
   framed on the hub page and on the index page.

   modal
     true   on the hub, a click opens the item in a dialog while the
            address bar shows its real page URL (the page also exists
            on its own for search engines and direct visits)

   published
     false  cards render as plain, non-clickable cards
     true   cards link to their real page at
            /off-the-clock/<chapter slug>/<item slug>/

   Flip each switch to true once that chapter's pages exist.
   After any edit to this file or interests.js, run:
       node build-offclock.mjs
   ========================================================= */

const offclockConfig = {

  site: {
    origin: "https://www.amitkshaw.com",
    name: "Amit Kumar Shaw",
    ogImage: "/assets/og/home.jpg"   /* default share image for any page without its own */
  },

  hub: {
    slug: "off-the-clock",
    title: "Off the Clock | Amit Kumar Shaw",
    ogImage: "/assets/og/off-the-clock.jpg",
    description:
      "Model railroading, AI and finance analysis, and travel: what Amit Kumar Shaw pays attention to when he is not designing enterprise systems.",
    h1: "Off the Clock",
    intro:
      "A little less architecture. A little more curiosity. A closer look at machines, places, ideas, and the connections that make the world fascinating.",
    thread:
      "There's always more beneath the surface — a mechanism to understand, an idea to explore, or a perspective waiting to be discovered."
  },

  /* The hub page ends with this line. Each chapter also has its own
     `closing` below, used at the end of that chapter's item pages
     (falls back to this line when a chapter has none). */
  closing:
    "Across engineering systems, intelligent models, and global environments, I explore how complexity is designed, understood, and evolved.",

  chapters: [

    {
      type: "railroad",
      slug: "model-railroading",
      number: "01",
      title: "Model Railroading",
      kicker: "Precision / Engineering",
      intro:
        "A hands-on system for understanding constraints, sequencing, and operational complexity.",
      note:
        "Brass and diecast steam, DCC control, and an almost unreasonable amount of attention to detail.",
      closing:
        "Small scale, full systems: precision, patience, and the discipline of making complex things run.",
      noun: ["locomotive story", "locomotive stories"],
      modal: true,
      published: true
    },

    {
      type: "ai",
      slug: "ai-finance",
      number: "02",
      title: "AI + Finance",
      kicker: "Intelligence / Finance",
      intro:
        "Exploring how AI reshapes financial systems, from pattern recognition to decision-making under uncertainty.",
      note:
        "My analysis of what leading firms publish on AI and ERP, tracking the shift since 2022.",
      closing:
        "Where finance, intelligent technologies, and enterprise architecture meet, the work stays the same: turning complexity into purposeful design.",
      noun: ["analysis", "analyses"],
      published: true
    },

    {
      type: "travel",
      slug: "travel",
      number: "03",
      title: "Travel",
      kicker: "Places / Perspective",
      intro:
        "Travel is how I test ideas against reality — seeing how infrastructure, culture, and design behave in the real world.",
      note:
        "Cities and landscapes, and what each one taught me about systems.",
      closing:
        "Every place is another system to observe: how people, infrastructure, and design adapt to each other over time.",
      noun: ["place", "places"],
      modal: true,
      published: true
    }

  ]

};

if (typeof module !== "undefined") { module.exports = offclockConfig; }
