/* =========================================================
   OFF THE CLOCK — ITEM (gallery + modal)

   1. Gallery: turns the slides in any .oc-gallery into a carousel
      (buttons, thumbnails, arrow keys, swipe). Without this script
      all photos and videos simply stack down the page.

   2. Modal (hub page only): a click on a link marked data-oc-modal
      fetches that item's real page and shows the same content in a
      dialog, while the address bar shows the item's real URL.
      Back, Escape and the close button all return to the hub.
      Modified clicks (new tab, etc.) and any failure fall back to
      normal navigation, so every link always works.
   ========================================================= */

(function () {

  "use strict";

  /* ---------------------------------------------------
     GALLERY
     --------------------------------------------------- */

  function initGallery(root) {

    var gallery = root.querySelector(".oc-gallery");
    if (!gallery || gallery.getAttribute("data-ready")) { return; }

    var slides = Array.prototype.slice.call(gallery.querySelectorAll(".oc-gallery-slide"));
    if (!slides.length) { return; }

    gallery.setAttribute("data-ready", "true");

    var current = 0;

    /* Controls */
    var ui = document.createElement("div");
    ui.className = "oc-gallery-ui";

    var thumbs = document.createElement("div");
    thumbs.className = "oc-gallery-thumbs";

    var thumbButtons = slides.map(function (slide, i) {

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "oc-gallery-thumb";
      btn.setAttribute("aria-label", "Show item " + (i + 1) + " of " + slides.length);

      var img = slide.querySelector("img");

      if (img) {
        var t = document.createElement("img");
        t.src = img.getAttribute("src");
        t.alt = "";
        t.loading = "lazy";
        btn.appendChild(t);
      } else {
        var label = document.createElement("span");
        label.textContent = "Video";
        btn.appendChild(label);
      }

      btn.addEventListener("click", function () { show(i); });
      thumbs.appendChild(btn);
      return btn;
    });

    var controls = document.createElement("div");
    controls.className = "oc-gallery-controls";

    var prev = document.createElement("button");
    prev.type = "button";
    prev.className = "oc-gallery-btn";
    prev.setAttribute("aria-label", "Previous");
    prev.textContent = "←";

    var count = document.createElement("span");
    count.className = "oc-gallery-count";

    var next = document.createElement("button");
    next.type = "button";
    next.className = "oc-gallery-btn";
    next.setAttribute("aria-label", "Next");
    next.textContent = "→";

    controls.appendChild(prev);
    controls.appendChild(count);
    controls.appendChild(next);

    ui.appendChild(thumbs);

    if (slides.length > 1) { ui.appendChild(controls); }

    gallery.appendChild(ui);

    function show(i) {

      current = (i + slides.length) % slides.length;

      slides.forEach(function (slide, n) {
        var on = n === current;
        slide.classList.toggle("is-current", on);
        if (on) {
          var cv = slide.querySelector("video");
          if (cv && cv.preload === "none") { cv.preload = "metadata"; }
        }
        if (!on) {
          var v = slide.querySelector("video");
          if (v && !v.paused) { v.pause(); }
        }
      });

      thumbButtons.forEach(function (btn, n) {
        btn.classList.toggle("is-current", n === current);
        if (n === current) { btn.setAttribute("aria-current", "true"); }
        else { btn.removeAttribute("aria-current"); }
      });

      count.textContent =
        String(current + 1).padStart(2, "0") + " / " + String(slides.length).padStart(2, "0");

      /* keep the active thumbnail in view */
      var active = thumbButtons[current];
      if (active && thumbs.scrollTo) {
        thumbs.scrollTo({ left: active.offsetLeft - thumbs.clientWidth / 2 + active.clientWidth / 2, behavior: "smooth" });
      }
    }

    prev.addEventListener("click", function () { show(current - 1); });
    next.addEventListener("click", function () { show(current + 1); });

    gallery.addEventListener("keydown", function (e) {
      if (e.target && e.target.tagName === "VIDEO") { return; }
      if (e.key === "ArrowLeft")  { e.preventDefault(); show(current - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); show(current + 1); }
    });

    /* Swipe */
    var stage = gallery.querySelector(".oc-gallery-stage");
    var startX = null;

    stage.addEventListener("pointerdown", function (e) {
      if (e.target.tagName === "VIDEO") { return; }
      startX = e.clientX;
    });

    stage.addEventListener("pointerup", function (e) {
      if (startX === null) { return; }
      var dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 48) { show(current + (dx < 0 ? 1 : -1)); }
    });

    stage.addEventListener("pointercancel", function () { startX = null; });

    show(0);
  }


  /* ---------------------------------------------------
     TRAVEL STORY VIEWER
     Progress segments, tap zones, auto-advance (paused for
     reduced motion, on hover or focus, when off screen or when the
     tab is hidden), sound toggle for video. Without this script the
     photos and videos simply stack down the page.
     --------------------------------------------------- */

  var IMAGE_MS = 5500;

  function initTrip(root) {

    var viewer = root.querySelector(".oc-trip-viewer");
    if (!viewer || viewer.getAttribute("data-ready")) { return null; }

    var slides = Array.prototype.slice.call(viewer.querySelectorAll(".oc-gallery-slide"));
    if (!slides.length) { return null; }

    viewer.setAttribute("data-ready", "true");

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var idx = 0;
    var paused = reduceMotion;
    var hovering = false;
    var visible = true;
    var muted = true;
    var finished = false;

    /* Videos are driven by this viewer, so hide native controls */
    slides.forEach(function (slide) {
      var v = slide.querySelector("video");
      if (v) {
        v.removeAttribute("controls");
        v.muted = true;
        v.loop = false;
        v.addEventListener("timeupdate", function () {
          if (slides[idx] !== slide || !v.duration) { return; }
          fills[idx].style.width = (v.currentTime / v.duration * 100) + "%";
        });
        v.addEventListener("ended", function () {
          if (slides[idx] === slide) { advance(); }
        });
      }
    });

    /* Progress segments */
    var progress = document.createElement("ol");
    progress.className = "oc-trip-progress";
    progress.setAttribute("aria-hidden", "true");

    var fills = slides.map(function (slide, i) {
      var li = document.createElement("li");
      var f = document.createElement("span");
      f.className = "fill";
      f.addEventListener("animationend", function () {
        if (i === idx) { advance(); }
      });
      li.appendChild(f);
      li.addEventListener("click", function () { go(i); });
      progress.appendChild(li);
      return f;
    });

    /* Tap zones */
    function zone(cls, label, fn) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "oc-trip-zone " + cls;
      b.setAttribute("aria-label", label);
      b.addEventListener("click", fn);
      return b;
    }

    var prevZone = zone("oc-trip-zone--prev", "Previous", function () { go(idx - 1); });
    var nextZone = zone("oc-trip-zone--next", "Next", function () { go(idx + 1); });

    /* Bar */
    function btn(label, text) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "oc-trip-btn";
      b.setAttribute("aria-label", label);
      b.textContent = text;
      return b;
    }

    var bar = document.createElement("div");
    bar.className = "oc-trip-bar";

    var left = document.createElement("div");
    left.className = "oc-trip-bar-group";

    var playBtn = btn("Pause", "Pause");
    var soundBtn = btn("Turn sound on", "Sound off");
    soundBtn.hidden = true;

    left.appendChild(playBtn);
    left.appendChild(soundBtn);

    var count = document.createElement("span");
    count.className = "oc-trip-count";

    bar.appendChild(left);
    bar.appendChild(count);

    viewer.appendChild(progress);
    viewer.appendChild(prevZone);
    viewer.appendChild(nextZone);
    viewer.appendChild(bar);

    function running() { return !paused && !hovering && visible && !document.hidden && !finished; }

    function updateButtons() {
      var label = finished ? "Replay" : (paused ? "Play" : "Pause");
      playBtn.textContent = label;
      playBtn.setAttribute("aria-label", label);
      var isVideo = !!slides[idx].querySelector("video");
      soundBtn.hidden = !isVideo;
      soundBtn.textContent = muted ? "Sound off" : "Sound on";
      soundBtn.setAttribute("aria-label", muted ? "Turn sound on" : "Turn sound off");
    }

    function applyRunning() {

      var on = running();
      var v = slides[idx].querySelector("video");

      fills[idx].style.animationPlayState = on ? "running" : "paused";

      if (v) {
        v.muted = muted;
        if (on) { var pr = v.play(); if (pr && pr.catch) { pr.catch(function () {}); } }
        else { v.pause(); }
      }
    }

    function preloadNext() {
      var nx = slides[idx + 1];
      if (!nx) { return; }
      var img = nx.querySelector("img");
      if (img) { var pre = new Image(); pre.src = img.currentSrc || img.getAttribute("src"); }
      var vid = nx.querySelector("video");
      if (vid) { vid.preload = "auto"; }
    }

    function show(i) {

      idx = Math.max(0, Math.min(slides.length - 1, i));

      slides.forEach(function (slide, n) {
        var on = n === idx;
        slide.classList.toggle("is-current", on);
        var v = slide.querySelector("video");
        if (v && !on) { v.pause(); v.currentTime = 0; }
      });

      fills.forEach(function (f, n) {
        f.style.animation = "none";
        f.style.width = n < idx ? "100%" : "0";
      });

      var cur = slides[idx];
      var video = cur.querySelector("video");

      if (video) {
        if (video.preload === "none") { video.preload = "metadata"; }
        video.currentTime = 0;
      } else {
        void fills[idx].offsetWidth;
        fills[idx].style.animation = "oc-fill " + IMAGE_MS + "ms linear forwards";
      }

      count.textContent =
        String(idx + 1).padStart(2, "0") + " / " + String(slides.length).padStart(2, "0");

      updateButtons();
      applyRunning();
      preloadNext();
    }

    function go(i) {
      finished = false;
      show(i);
    }

    function advance() {
      if (idx >= slides.length - 1) {
        finished = true;
        fills[idx].style.width = "100%";
        updateButtons();
        applyRunning();
        return;
      }
      show(idx + 1);
    }

    playBtn.addEventListener("click", function () {
      if (finished) { finished = false; paused = false; show(0); return; }
      paused = !paused;
      updateButtons();
      applyRunning();
    });

    soundBtn.addEventListener("click", function () {
      muted = !muted;
      updateButtons();
      applyRunning();
    });

    viewer.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft")  { e.preventDefault(); go(idx - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); go(idx + 1); }
      if (e.key === " " && e.target === viewer) { e.preventDefault(); playBtn.click(); }
    });

    viewer.addEventListener("mouseenter", function () { hovering = true; applyRunning(); });
    viewer.addEventListener("mouseleave", function () { hovering = false; applyRunning(); });
    viewer.addEventListener("focusin",   function () { hovering = true; applyRunning(); });
    viewer.addEventListener("focusout",  function () { hovering = false; applyRunning(); });

    /* Swipe */
    var startX = null;
    viewer.addEventListener("pointerdown", function (e) { startX = e.clientX; });
    viewer.addEventListener("pointerup", function (e) {
      if (startX === null) { return; }
      var dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 48) { e.preventDefault(); go(idx + (dx < 0 ? 1 : -1)); }
    });

    /* Pause when scrolled out of view or the tab is hidden */
    var io = null;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        applyRunning();
      }, { threshold: 0.35 });
      io.observe(viewer);
    }

    function onVisibility() { applyRunning(); }
    document.addEventListener("visibilitychange", onVisibility);

    show(0);

    return {
      destroy: function () {
        if (io) { io.disconnect(); }
        document.removeEventListener("visibilitychange", onVisibility);
        slides.forEach(function (s) {
          var v = s.querySelector("video");
          if (v) { v.pause(); }
        });
      }
    };
  }

  /* ---------------------------------------------------
     MODAL (hub only)
     --------------------------------------------------- */

  function initModal() {

    var dialog = document.getElementById("oc-modal");
    if (!dialog || typeof dialog.showModal !== "function") { return; }

    var scroller = dialog.querySelector(".oc-modal-scroll");
    var closeBtn = dialog.querySelector(".oc-modal-close");

    var hubUrl = window.location.pathname + window.location.search;
    var hubTitle = document.title;
    var cache = {};
    var openedFromHub = false;
    var lastTrigger = null;
    var activeTrip = null;

    function stopTrip() {
      if (activeTrip) { activeTrip.destroy(); activeTrip = null; }
    }

    function sameOrigin(href) {
      try { return new URL(href, window.location.href).origin === window.location.origin; }
      catch (e) { return false; }
    }

    function load(url) {

      if (cache[url]) { return cache[url]; }

      cache[url] = fetch(url, { credentials: "same-origin" })
        .then(function (res) {
          if (!res.ok) { throw new Error("HTTP " + res.status); }
          return res.text();
        })
        .then(function (text) {
          var doc = new DOMParser().parseFromString(text, "text/html");
          var item = doc.querySelector("[data-oc-item]");
          if (!item) { throw new Error("No item"); }
          return { item: item, title: doc.title };
        });

      cache[url].catch(function () { delete cache[url]; });

      return cache[url];
    }

    function render(data, url) {

      var node = document.importNode(data.item, true);

      /* The page's H1 becomes the dialog's heading */
      var h1 = node.querySelector("h1");
      if (h1) {
        var h2 = document.createElement("h2");
        h2.className = h1.className;
        h2.id = "oc-modal-title";
        h2.innerHTML = h1.innerHTML;
        h1.replaceWith(h2);
        dialog.setAttribute("aria-labelledby", "oc-modal-title");
      }

      stopTrip();

      scroller.innerHTML = "";
      scroller.appendChild(node);
      scroller.scrollTop = 0;

      dialog.setAttribute("data-kind", node.getAttribute("data-kind") || "gallery");

      initGallery(scroller);
      activeTrip = initTrip(scroller);

      document.title = data.title;

      if (typeof window.gtag === "function") {
        window.gtag("event", "page_view", {
          page_location: new URL(url, window.location.href).href,
          page_title: data.title
        });
      }
    }

    function open(url, trigger, push) {

      lastTrigger = trigger || lastTrigger;

      if (!dialog.open) {
        scroller.innerHTML = '<div class="oc-modal-loading">Loading</div>';
        dialog.showModal();
        document.body.classList.add("oc-modal-open");
      }

      return load(url).then(function (data) {

        render(data, url);

        if (push) {
          if (!openedFromHub) {
            window.history.pushState({ ocModal: true }, "", url);
            openedFromHub = true;
          } else {
            window.history.replaceState({ ocModal: true }, "", url);
          }
        }

      }).catch(function () {
        /* Anything wrong: just go to the real page */
        window.location.href = url;
      });
    }

    function finishClose() {
      stopTrip();
      if (dialog.open) { dialog.close(); }
      document.body.classList.remove("oc-modal-open");
      document.title = hubTitle;
      scroller.innerHTML = "";
      openedFromHub = false;
      if (lastTrigger && document.body.contains(lastTrigger)) { lastTrigger.focus({ preventScroll: true }); }
    }

    function requestClose() {
      if (openedFromHub && window.history.state && window.history.state.ocModal) {
        window.history.back();                 /* popstate closes it */
      } else {
        if (dialog.open) { dialog.close(); }
      }
    }

    /* Clicks on item links (hub cards and the links inside the dialog) */
    document.addEventListener("click", function (e) {

      var closer = e.target.closest && e.target.closest("[data-oc-close]");
      if (closer && dialog.contains(closer)) {
        e.preventDefault();
        requestClose();
        return;
      }

      var link = e.target.closest && e.target.closest("a[data-oc-modal]");
      if (!link) { return; }

      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
      if (!sameOrigin(link.href)) { return; }

      e.preventDefault();
      open(link.getAttribute("href"), dialog.contains(link) ? lastTrigger : link, true);
    });

    /* Warm the cache when a card is hovered or focused */
    function prefetch(e) {
      var link = e.target.closest && e.target.closest("a[data-oc-modal]");
      if (link && sameOrigin(link.href)) { load(link.getAttribute("href")).catch(function () {}); }
    }
    document.addEventListener("mouseover", prefetch);
    document.addEventListener("focusin", prefetch);

    closeBtn.addEventListener("click", requestClose);

    /* Click on the dark backdrop closes */
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) { requestClose(); }
    });

    /* Escape: let history handle it so the URL goes back too */
    dialog.addEventListener("cancel", function (e) {
      e.preventDefault();
      requestClose();
    });

    dialog.addEventListener("close", function () {
      stopTrip();
      document.body.classList.remove("oc-modal-open");
      document.title = hubTitle;
      openedFromHub = false;
    });

    window.addEventListener("popstate", function (e) {
      if (e.state && e.state.ocModal) {
        open(window.location.pathname, null, false);
      } else if (dialog.open) {
        finishClose();
      }
    });
  }

  /* ---------------------------------------------------
     INIT
     --------------------------------------------------- */

  document.addEventListener("DOMContentLoaded", function () {
    initGallery(document);
    initTrip(document);
    initModal();
  });

})();
