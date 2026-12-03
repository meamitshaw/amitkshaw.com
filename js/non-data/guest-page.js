/* =========================================================
   GUEST PERSPECTIVE PAGE (progressive enhancement)
   The page is complete HTML without this script. It adds:
   - nav state on scroll and a reading-progress line
   - "On this page" highlighting
   - the guest author dialog (the name opens it; without this
     script the name jumps to the About the author section)
   - questions in the side list open the matching FAQ item
   - Copy buttons on code blocks and the analytics tooltip
   ========================================================= */

(function () {

  "use strict";

  document.addEventListener("DOMContentLoaded", function () {

    var nav = document.querySelector(".gp-nav");
    var bar = document.getElementById("scroll-progress");

    function onScroll() {
      var y = window.scrollY || 0;
      if (nav) { nav.classList.toggle("is-scrolled", y > 24); }
      if (bar) {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    /* Contents list: the last heading that has reached the upper third */
    var links = Array.prototype.slice.call(document.querySelectorAll(".gp-toc a"));
    var targets = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });

    function markActive() {
      var line = window.innerHeight * 0.3;
      var current = null;
      targets.forEach(function (t) {
        if (t && t.getBoundingClientRect().top <= line) { current = t; }
      });
      links.forEach(function (a) {
        a.classList.toggle("is-active", !!current && a.getAttribute("href") === "#" + current.id);
      });
    }

    if (links.length) {
      window.addEventListener("scroll", markActive, { passive: true });
      markActive();
    }

    /* Side questions open the FAQ item */
    document.querySelectorAll("[data-faq]").forEach(function (a) {
      a.addEventListener("click", function () {
        var item = document.getElementById(a.getAttribute("data-faq"));
        if (item && item.tagName === "DETAILS") { item.open = true; }
      });
    });

    /* Author dialog */
    var dialog = document.getElementById("gp-author-dialog");
    var lastOpener = null;

    if (dialog && typeof dialog.showModal === "function") {

      document.querySelectorAll("[data-author-open]").forEach(function (el) {
        el.addEventListener("click", function (e) {
          e.preventDefault();
          lastOpener = el;
          dialog.showModal();
          document.body.classList.add("gp-dialog-open");
        });
      });

      var close = function () { if (dialog.open) { dialog.close(); } };

      dialog.querySelector(".gp-dialog-close").addEventListener("click", close);

      dialog.addEventListener("click", function (e) {
        if (e.target === dialog) { close(); }
      });

      dialog.addEventListener("close", function () {
        document.body.classList.remove("gp-dialog-open");
        if (lastOpener) { lastOpener.focus({ preventScroll: true }); }
      });
    }

    /* Analytics information */
    var trigger = document.querySelector(".gp-analytics__trigger");

    if (trigger) {
      trigger.addEventListener("click", function (e) {
        e.stopPropagation();
        trigger.setAttribute("aria-expanded", trigger.getAttribute("aria-expanded") === "true" ? "false" : "true");
      });

      document.addEventListener("click", function () { trigger.setAttribute("aria-expanded", "false"); });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") { trigger.setAttribute("aria-expanded", "false"); }
      });
    }

    /* Copy buttons */
    document.querySelectorAll(".gp-copy").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var code = btn.closest(".gp-code").querySelector("code");
        if (!code || !navigator.clipboard) { return; }
        navigator.clipboard.writeText(code.textContent).then(function () {
          var before = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(function () { btn.textContent = before; }, 1600);
        }).catch(function () {});
      });
    });

    /* Floating Back to Top button */
    var floatingTop = document.getElementById("gp-floating-top");

    if (floatingTop) {

      function toggleFloatingTop() {
        var shouldShow = (window.scrollY || 0) > 300;

        floatingTop.classList.toggle("is-visible", shouldShow);
        floatingTop.setAttribute("aria-hidden", String(!shouldShow));
        floatingTop.setAttribute("tabindex", shouldShow ? "0" : "-1");
      }

      floatingTop.addEventListener("click", function () {
        window.scrollTo({
          top: 0,
          behavior: "smooth"
        });
      });

      window.addEventListener("scroll", toggleFloatingTop, {
        passive: true
      });

      toggleFloatingTop();
    }

  });

})();
