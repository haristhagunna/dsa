/* Site behaviour: reading progress, "pages opened" tracking, resume card, unit progress, figure lightbox,
   scroll-in reveal and stat count-up. Works with Material's instant navigation (document$).
   Everything stays in this browser (localStorage); nothing is sent anywhere.
   Copyright (c) 2026 Er. Harish Thagunna. All rights reserved. */
(function () {
  "use strict";
  var KEY = "dsa-v3:visited", LAST = "dsa-v3:last";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function base() {
    var logo = document.querySelector(".md-header__button.md-logo");
    return new URL(logo ? logo.getAttribute("href") : ".", location.href).pathname;
  }
  function rel(pathname) {
    var b = base();
    return pathname.indexOf(b) === 0 ? pathname.slice(b.length) : pathname.replace(/^\//, "");
  }

  /* ---------- reading progress bar ---------- */
  var bar = null, ticking = false;
  function progress() {
    ticking = false;
    if (!bar) return;
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, h.scrollTop / max) : 0) + ")";
  }
  function setupProgress(isHome) {
    if (!bar) { bar = document.createElement("div"); bar.id = "read-progress"; bar.setAttribute("aria-hidden", "true"); document.body.appendChild(bar); }
    bar.hidden = isHome;
    progress();
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(progress); } }, { passive: true });

  /* ---------- visited pages ---------- */
  function track(path) {
    if (!path || path === "" || path === "index.html" || /^(404|search)/.test(path)) return;
    var v = store(KEY) || {};
    v[path] = Date.now();
    store(KEY, v);
    var h1 = document.querySelector(".md-content h1");
    var unitTab = document.querySelector(".md-tabs__item--active .md-tabs__link");
    store(LAST, { p: path, t: h1 ? h1.textContent.replace(/¶/g, "").trim() : document.title, s: unitTab ? unitTab.textContent.replace(/\s+/g, " ").trim() : "" });
  }
  function markNav() {
    var v = store(KEY) || {};
    document.querySelectorAll(".md-sidebar--primary a.md-nav__link[href]").forEach(function (a) {
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#") return;
      var p = rel(new URL(href, location.href).pathname);
      a.classList.toggle("is-done", !!v[p]);
    });
  }

  /* ---------- home: resume card and unit progress ---------- */
  function home() {
    var v = store(KEY) || {}, last = store(LAST);
    var notes = Object.keys(v).filter(function (p) { return /^unit-0\d\/part-\d\//.test(p); });
    document.querySelectorAll(".ucard[data-unit]").forEach(function (c) {
      var u = c.getAttribute("data-unit"), total = +c.getAttribute("data-total");
      var n = notes.filter(function (p) { return p.indexOf("unit-0" + u + "/") === 0; }).length;
      var pct = total ? Math.round(100 * Math.min(n, total) / total) : 0;
      var i = c.querySelector(".ucard__bar i"); if (i) requestAnimationFrame(function () { i.style.width = pct + "%"; });
      var t = c.querySelector(".ucard__pct"); if (t && n) t.textContent = n + " / " + total + " pages";
    });
    var r = document.getElementById("resume");
    if (r && last && last.p) {
      var total = 87, pct = Math.round(100 * Math.min(notes.length, total) / total);
      r.hidden = false;
      r.querySelector(".resume__t").textContent = last.t;
      r.querySelector(".resume__s").textContent = (last.s ? last.s + " · " : "") + notes.length + " of " + total + " lecture-note pages opened";
      r.querySelector(".resume__go").setAttribute("href", base() + last.p);
      r.querySelector(".ring__txt").textContent = pct + "%";
      var fg = r.querySelector(".ring__fg");
      requestAnimationFrame(function () { fg.style.strokeDashoffset = String(163.4 * (1 - pct / 100)); });
    }
    /* stat count-up */
    document.querySelectorAll(".stat__num[data-count]").forEach(function (el) {
      if (reduce || el.dataset.done) return;
      el.dataset.done = "1";
      var end = +el.dataset.count, t0 = null;
      function step(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 900); el.textContent = String(Math.round(end * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); }
      requestAnimationFrame(step);
    });
  }

  /* ---------- scroll-in reveal ---------- */
  function reveal() {
    var els = document.querySelectorAll(".reveal:not(.is-in)");
    if (!els.length) return;
    if (reduce || !("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("is-in"); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---------- figure lightbox ---------- */
  var dlg = null;
  function lightbox() {
    if (!("HTMLDialogElement" in window)) return;
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.className = "lightbox";
      dlg.setAttribute("aria-label", "Figure, full size");
      dlg.innerHTML = '<button class="lightbox__close" type="button" aria-label="Close">✕</button><figure><img alt=""><figcaption></figcaption></figure>';
      document.body.appendChild(dlg);
      dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.tagName === "IMG" || e.target.classList.contains("lightbox__close")) dlg.close(); });
    }
    document.querySelectorAll(".md-typeset img").forEach(function (img) {
      if (img.dataset.zoom || img.closest("a, .sim, .home, .deck-frame, .md-header")) return;
      var isFig = img.classList.contains("fig") || img.classList.contains("note-fig") || !!img.closest("figure");
      if (!isFig) {
        if (!img.complete) { img.addEventListener("load", lightbox, { once: true }); return; }
        if (img.naturalWidth < 260) return;
      }
      img.dataset.zoom = "1";
      img.classList.add("zoomable");
      img.setAttribute("tabindex", "0");
      img.setAttribute("role", "button");
      img.setAttribute("aria-label", "Enlarge figure" + (img.alt ? ": " + img.alt : ""));
      function open() {
        var big = dlg.querySelector("img");
        big.src = img.currentSrc || img.src; big.alt = img.alt || "";
        var cap = img.closest("figure") && img.closest("figure").querySelector("figcaption");
        dlg.querySelector("figcaption").textContent = cap ? cap.textContent : (img.alt || "");
        dlg.showModal();
      }
      img.addEventListener("click", open);
      img.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
  }

  function init() {
    var path = rel(location.pathname), isHome = !!document.querySelector(".home");
    setupProgress(isHome);
    track(path);
    markNav();
    if (isHome) home();
    reveal();
    lightbox();
  }

  if (window.document$ && window.document$.subscribe) window.document$.subscribe(init);
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
