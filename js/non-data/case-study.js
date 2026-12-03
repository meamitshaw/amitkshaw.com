/* Case study page behaviour. No dependencies. */
(function () {
  "use strict";

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;


  /* Fixed navbar: compact on scroll */
  var header = document.querySelector(".case-site-header");

  function updateHeader() {
    if (!header) return;

    header.classList.toggle("is-scrolled", window.scrollY > 40);
  }

  window.addEventListener("scroll", updateHeader, { passive: true });

  updateHeader();


  /* Reading progress bar (transform-based, rAF-throttled) */
  var bar = document.getElementById("case-scroll-progress");
  var ticking = false;

  function paintProgress() {
    ticking = false;
    if (!bar) return;
    var scrollable = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = scrollable > 0 ? Math.min(window.scrollY / scrollable, 1) : 0;
    bar.style.transform = "scaleX(" + ratio + ")";
  }

  function requestPaint() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(paintProgress);
    }
  }

  window.addEventListener("scroll", requestPaint, { passive: true });
  window.addEventListener("resize", requestPaint);
  paintProgress();

  /* Scroll reveal */
  var revealEls = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window) || reduce) {
    revealEls.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  }

  /* On-page nav: visibility and active section tracking */
  var toc = document.querySelector(".case-toc");

  var tocLinks = Array.prototype.slice.call(
    document.querySelectorAll(".case-toc a")
  );

  var sections = tocLinks
    .map(function (a) {
      return document.querySelector(a.getAttribute("href"));
    })
    .filter(Boolean);


  /* TOC visibility: show only after completely passing the hero */
  var hero = document.querySelector(".case-hero");

  if (toc && hero) {
	
	function updateTocVisibility() {
	  
	  var heroBottom =
	    hero.getBoundingClientRect().bottom;
	  
	  var shouldShow = heroBottom <= 0;
	  
	  toc.classList.toggle("is-visible", shouldShow);
	}
	
	window.addEventListener("scroll", updateTocVisibility, {
	  passive: true
	});

    window.addEventListener("resize", updateTocVisibility);
	updateTocVisibility();
  }

  if ("IntersectionObserver" in window && sections.length) {
    var current = null;
    var tocObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) current = entry.target.id;
      });
      tocLinks.forEach(function (a) {
        a.setAttribute("aria-current", a.getAttribute("href") === "#" + current ? "true" : "false");
      });
    }, { rootMargin: "-30% 0px -60% 0px", threshold: 0 });
    sections.forEach(function (s) { tocObserver.observe(s); });
  }

  /* Footer year */
  var year = document.getElementById("case-year");
  if (year) year.textContent = new Date().getFullYear();



  /* Next Case Study - Dynamic Content Load */
  var page = document.querySelector(".case-page");
  var section = document.getElementById("next-case-study");

  if (!page || !section || typeof cases === "undefined") {
    return;
  }

  /* Current case identifier from body */
  var currentId = document.body.dataset.caseId;

  if (!currentId) {
    return;
  }

  var currentCase = cases.find(function (item) {
    return item.id === currentId;
  });

  /* Only show published cases with enabled case pages */
  var eligibleCases = cases
    .filter(function (item) {
      return (
        item.id !== currentId &&
        item.published === true &&
        item.casePage &&
        item.casePage.enabled === true &&
        item.casePage.slug
      );
    })
    .sort(function (a, b) {
      return a.rank - b.rank;
    });

  /* Find the next case by rank */
  var nextCase = currentCase
    ? eligibleCases.find(function (item) {
        return item.rank > currentCase.rank;
      })
    : null;

  /* No eligible next case */
  if (!nextCase) {
    return;
  }

  function setText(id, value) {
    var element = document.getElementById(id);

    if (element) {
      element.textContent = value || "";
    }
  }

  /* Populate case information */
  setText("next-case-number", "CASE " + (nextCase.number || ""));
  setText("next-case-title", nextCase.title);
  setText(
    "next-case-taxonomy",
    [
      nextCase.taxonomy && nextCase.taxonomy.industry,
      nextCase.taxonomy && nextCase.taxonomy.category
    ].filter(Boolean).join(" / ")
  );

  setText("next-case-summary", nextCase.summary);
  setText(
    "next-case-project",
    nextCase.project && nextCase.project.name
  );
  setText("next-case-role", nextCase.role);
  setText(
    "next-case-release",
    nextCase.project && nextCase.project.release
  );

  /* Platform technology chips */
  var platformContainer = document.getElementById(
    "next-case-platform"
  );

  if (platformContainer) {
    platformContainer.replaceChildren();

    (Array.isArray(nextCase.platform) ? nextCase.platform : [])
      .forEach(function (technology) {
        var chip = document.createElement("span");
        chip.textContent = technology;
        platformContainer.appendChild(chip);
      });
  }

  /* Destination */
  var link = document.getElementById("next-case-link");

  if (link) {
    link.href = nextCase.casePage.slug;

    link.setAttribute(
      "aria-label",
      "Explore " + nextCase.title
    );
  }

  /* Reveal only after successful population */
  section.hidden = false;



})();
