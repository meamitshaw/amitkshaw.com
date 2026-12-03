/* =========================================================
   OFF THE CLOCK — HUB (progressive enhancement)
   The page is complete HTML without this script. This adds:
   - nav state on scroll and a thin reading-progress line
   - active chapter highlight in the nav
   - reveal-on-scroll
   - redirects for old links such as ?item=<slug>
   ========================================================= */

(function () {

  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Old links: /interests?item=<slug> ---------- */
  try {
    var routesEl = document.getElementById("oc-routes");
    var params = new URLSearchParams(window.location.search);
    var slug = params.get("item");
    if (routesEl && slug) {
      var routes = JSON.parse(routesEl.textContent || "{}");
      if (routes[slug]) { window.location.replace(routes[slug]); return; }
    }
  } catch (e) { /* ignore */ }

  document.addEventListener("DOMContentLoaded", function () {

    var nav = document.querySelector(".oc-nav");
    var bar = document.getElementById("scroll-progress");

    /* ---------- Scroll: nav state + progress ---------- */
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

    /* ---------- Active chapter in nav ---------- */
    var links = document.querySelectorAll(".oc-nav-links a");
    var chapters = document.querySelectorAll(".oc-chapter");

    if ("IntersectionObserver" in window && chapters.length) {
      var activeObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) { return; }
          links.forEach(function (a) {
            var on = a.getAttribute("data-chapter") === entry.target.id;
            a.classList.toggle("is-active", on);
            if (on) { a.setAttribute("aria-current", "true"); }
            else { a.removeAttribute("aria-current"); }
          });
        });
      }, { rootMargin: "-40% 0px -55% 0px", threshold: 0 });

      chapters.forEach(function (c) { activeObserver.observe(c); });
    }

    /* ---------- Reveal on scroll ---------- */
    var reveals = document.querySelectorAll(".oc-reveal");

    if (reduceMotion || !("IntersectionObserver" in window)) {
      reveals.forEach(function (el) { el.classList.add("is-in"); });
    } else {
      var revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            revealObserver.unobserve(entry.target);
          }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });

      reveals.forEach(function (el) { revealObserver.observe(el); });
    }

  });

})();
