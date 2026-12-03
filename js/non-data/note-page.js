/* =========================================================
   NOTE PAGE (progressive enhancement)
   The page is complete HTML without this script. It adds:
   - navigation state on scroll and a thin reading-progress line
   - "On this page" highlighting
   - Copy buttons on code blocks
   ========================================================= */

(function () {

  "use strict";

  document.addEventListener("DOMContentLoaded", function () {

    var nav = document.querySelector(".nt-nav");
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

    /* Contents list: highlight the last heading that has reached the upper third */
    var links = document.querySelectorAll(".nt-toc a");
    var headings = Array.prototype.slice.call(document.querySelectorAll(".nt-h2"));

    function markActive() {
      var line = window.innerHeight * 0.3;
      var current = null;
      headings.forEach(function (h) {
        if (h.getBoundingClientRect().top <= line) { current = h; }
      });
      links.forEach(function (a) {
        a.classList.toggle("is-active", !!current && a.getAttribute("href") === "#" + current.id);
      });
    }

    if (links.length && headings.length) {
      window.addEventListener("scroll", markActive, { passive: true });
      markActive();
    }

    /* Analytics information (tap on touch screens; hover and focus work in CSS) */
    var trigger = document.querySelector(".nt-analytics__trigger");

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
    document.querySelectorAll(".nt-copy").forEach(function (btn) {

      btn.addEventListener("click", function () {

        var code = btn.closest(".nt-code").querySelector("code");
        if (!code || !navigator.clipboard) { return; }

        navigator.clipboard.writeText(code.textContent).then(function () {
          var before = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(function () { btn.textContent = before; }, 1600);
        }).catch(function () {});
      });
    });

    /* Floating Back to Top button */
    var floatingTop = document.getElementById("nt-floating-top");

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
