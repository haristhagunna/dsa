/* Render the notes' LaTeX blocks (```latex fences, arithmatex generic mode) with the self-hosted KaTeX.
   KaTeX is fetched only on pages that contain maths, and re-run after every instant-navigation page change. */
(function () {
  var me = document.currentScript && document.currentScript.src;
  var base = me ? me.replace(/katex-init\.js.*$/, "vendor/katex/") : "javascripts/vendor/katex/";
  var loading = null;
  function load() {
    if (window.renderMathInElement) return Promise.resolve();
    if (loading) return loading;
    var css = document.createElement("link"); css.rel = "stylesheet"; css.href = base + "katex.min.css"; document.head.appendChild(css);
    function js(src) { return new Promise(function (ok, bad) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = bad; document.head.appendChild(s); }); }
    loading = js(base + "katex.min.js").then(function () { return js(base + "auto-render.min.js"); });
    return loading;
  }
  function render() {
    var els = document.querySelectorAll(".arithmatex:not([data-katex])");
    if (!els.length) return;
    load().then(function () {
      els.forEach(function (el) {
        el.setAttribute("data-katex", "1");
        window.renderMathInElement(el, {
          delimiters: [{ left: "\\[", right: "\\]", display: true }, { left: "\\(", right: "\\)", display: false }],
          throwOnError: false
        });
      });
    });
  }
  if (window.document$ && window.document$.subscribe) window.document$.subscribe(render);
  else document.addEventListener("DOMContentLoaded", render);
})();
