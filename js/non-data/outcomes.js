/* =========================================================
   OUTCOMES STRIP
   Career outcomes, grouped into tabs: Highlights, one tab per
   featured case, and earlier work.

   Data:   js/data/outcomes-data.js  (outcomeData, outcomeSets)
   Cases:  js/data/cases.js          (used for case number, industry, link)

   - Every published outcome shows its qualifier and, where the
     claim is not a plain delivery, an evidence label.
   - Each card links to its case page (or to the archive row).
   - Auto-rotation can be paused; it stops on hover and focus and
     never starts for visitors who prefer reduced motion.
   ========================================================= */

(function () {

  "use strict";

  var OUTCOME_INTERVAL = 9000;

  var EVIDENCE_LABELS = {
    designed: "Designed",
    observed: "Observed",
    reported: "Reported"
  };

  function esc(value) {
    if (value === undefined || value === null) { return ""; }
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  document.addEventListener("DOMContentLoaded", function () {

    var grid     = document.getElementById("outcomes-grid");
    var tabsEl   = document.getElementById("outcomes-tabs");
    var bar      = document.getElementById("outcomes-progress-bar");
    var counter  = document.getElementById("outcomes-counter");
    var toggle   = document.getElementById("outcomes-toggle");
    var section  = document.getElementById("outcomes");

    if (
      !grid || !tabsEl || !bar || !counter ||
      typeof outcomeData === "undefined" ||
      !Array.isArray(outcomeData) ||
      typeof outcomeSets === "undefined" ||
      !Array.isArray(outcomeSets)
    ) {
      return;
    }

    var published = outcomeData.filter(function (o) {
      return o.published !== false;
    });

    function getCase(id) {
      if (!id || typeof cases === "undefined" || !Array.isArray(cases)) { return null; }
      for (var i = 0; i < cases.length; i++) {
        if (cases[i].id === id) { return cases[i]; }
      }
      return null;
    }

    /* Resolve each set to its list of outcomes */
    var sets = outcomeSets.map(function (set) {
      var items;
      if (Array.isArray(set.ids)) {
        items = set.ids
          .map(function (idx) {
            return published.filter(function (o) { return o.index === idx; })[0];
          })
          .filter(Boolean);
      } else {
        var ids = set.caseIds || (set.caseId ? [set.caseId] : []);
        items = published.filter(function (o) {
          return ids.indexOf(o.caseId) !== -1;
        });
      }
      return { id: set.id, label: set.label, items: items };
    }).filter(function (set) {
      return set.items.length > 0;
    });

    if (!sets.length) { return; }

    var current = 0;
    var timer = null;
    var userPaused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var hovering = false;

    /* ---------------------------------------------------
       CARD
       --------------------------------------------------- */
    function caseLink(outcome) {
      var c = getCase(outcome.caseId);
      if (!c) { return { href: "#cases", text: "Cases" }; }

      var label = c.number + " · " + c.taxonomy.industry;
      var href = (c.casePage && c.casePage.enabled && c.casePage.slug)
        ? c.casePage.slug
        : "#case-" + c.id;

      return { href: href, text: label };
    }

    function cardHTML(o) {
      var link = caseLink(o);
      var evidence = EVIDENCE_LABELS[o.evidence];
      var category = esc(o.category) + (evidence ? " · " + evidence : "");

      return (
        '<article class="outcome-card">' +
          '<a class="outcome-case" href="' + esc(link.href) + '">' +
            '<span>' + esc(link.text) + '</span>' +
            '<i class="fas fa-arrow-right" aria-hidden="true"></i>' +
          '</a>' +
          '<div class="outcome-value">' + esc(o.value) + '</div>' +
          '<div class="outcome-label">' + esc(o.label) + '</div>' +
          '<p class="outcome-description">' + esc(o.description) + '</p>' +
          (o.qualifier
            ? '<p class="outcome-qualifier">' + esc(o.qualifier) + '</p>'
            : '') +
          '<span class="outcome-category">' + category + '</span>' +
        '</article>'
      );
    }

    /* ---------------------------------------------------
       TABS
       --------------------------------------------------- */
    tabsEl.innerHTML = sets.map(function (set, i) {
      return (
        '<button type="button" role="tab" class="outcomes-tab" ' +
          'id="outcomes-tab-' + i + '" ' +
          'aria-controls="outcomes-grid" ' +
          'data-index="' + i + '">' +
          esc(set.label) +
        '</button>'
      );
    }).join("");

    var tabButtons = Array.prototype.slice.call(
      tabsEl.querySelectorAll(".outcomes-tab")
    );

    grid.setAttribute("role", "tabpanel");

    /* ---------------------------------------------------
       RENDER
       --------------------------------------------------- */
    function show(index, instant) {

      current = (index + sets.length) % sets.length;
      var set = sets[current];

      function paint() {
        var n = set.items.length;
        var cols = Math.min(n, 4);
        var rem = n > 4 ? n % 4 : 0;

        grid.style.setProperty("--outcome-cols", cols);
        grid.style.setProperty("--outcome-last-span", rem ? 4 - rem + 1 : 1);
        grid.innerHTML = set.items.map(cardHTML).join("");
        grid.setAttribute("aria-labelledby", "outcomes-tab-" + current);
        grid.classList.remove("is-changing");
      }

      tabButtons.forEach(function (btn, i) {
        var active = i === current;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
        btn.setAttribute("tabindex", active ? "0" : "-1");
      });

      counter.textContent =
        String(current + 1).padStart(2, "0") + " / " +
        String(sets.length).padStart(2, "0");

      bar.style.width = ((current + 1) / sets.length * 100) + "%";

      if (instant) {
        paint();
      } else {
        grid.classList.add("is-changing");
        setTimeout(paint, 220);
      }
    }

    /* ---------------------------------------------------
       AUTO ROTATION
       --------------------------------------------------- */
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
    }

    function start() {
      stop();
      if (userPaused || hovering) { return; }
      timer = setInterval(function () { show(current + 1); }, OUTCOME_INTERVAL);
    }

    function updateToggle() {
      if (!toggle) { return; }
      toggle.textContent = userPaused ? "Play" : "Pause";
      toggle.setAttribute(
        "aria-label",
        userPaused ? "Resume automatic rotation" : "Pause automatic rotation"
      );
    }

    /* ---------------------------------------------------
       EVENTS
       --------------------------------------------------- */
    tabButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        userPaused = true;           /* the visitor is in control now */
        updateToggle();
        stop();
        show(parseInt(btn.getAttribute("data-index"), 10));
      });

      btn.addEventListener("keydown", function (e) {
        var dir = 0;
        if (e.key === "ArrowRight") { dir = 1; }
        if (e.key === "ArrowLeft")  { dir = -1; }
        if (!dir) { return; }
        e.preventDefault();
        userPaused = true;
        updateToggle();
        stop();
        show(current + dir, true);
        tabButtons[current].focus();
      });
    });

    if (toggle) {
      toggle.addEventListener("click", function () {
        userPaused = !userPaused;
        updateToggle();
        start();
      });
    }

    if (section) {
      section.addEventListener("mouseenter", function () { hovering = true; stop(); });
      section.addEventListener("mouseleave", function () { hovering = false; start(); });
      section.addEventListener("focusin",    function () { hovering = true; stop(); });
      section.addEventListener("focusout",   function () { hovering = false; start(); });
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { stop(); } else { start(); }
    });

    /* ---------------------------------------------------
       INIT
       --------------------------------------------------- */
    updateToggle();
    show(0, true);
    start();

  });

})();
