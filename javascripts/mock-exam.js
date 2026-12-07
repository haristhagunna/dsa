/* Timed mock exam (Added). Uses window.DSA_BANK from mcq-bank.js. Vanilla JS, no globals besides one IIFE. */
(function () {
  "use strict";
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fmt(sec) { var m = Math.floor(sec / 60), s = sec % 60; return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s; }

  function mount(root) {
    if (root.dataset.ready) return; root.dataset.ready = "1";
    var bank = window.DSA_BANK;
    if (!bank) { root.textContent = "Question bank failed to load."; return; }
    var timer = null;

    function setup() {
      clearInterval(timer);
      var units = [1, 2, 3, 4, 5, 6, 7];
      root.innerHTML =
        '<div class="mx-setup">' +
        '<fieldset><legend>Units</legend>' + units.map(function (u) {
          return '<label class="mx-chk"><input type="checkbox" value="' + u + '" checked> Unit ' + u + '</label>';
        }).join("") + '</fieldset>' +
        '<label>MCQs <select class="mx-n"><option>10</option><option selected>20</option><option>30</option><option value="999">All selected</option></select></label> ' +
        '<label>Time <select class="mx-t"><option value="10">10 min</option><option value="20" selected>20 min</option><option value="30">30 min</option><option value="45">45 min</option></select></label> ' +
        '<label>Written questions <select class="mx-w"><option>0</option><option selected>3</option><option>5</option></select></label>' +
        '<p><button class="md-button md-button--primary mx-start" type="button">Start exam</button></p></div>';
      root.querySelector(".mx-start").addEventListener("click", function () {
        var sel = [].map.call(root.querySelectorAll(".mx-setup input:checked"), function (i) { return +i.value; });
        if (!sel.length) { root.querySelector(".mx-start").textContent = "Pick at least one unit"; return; }
        start(sel, +root.querySelector(".mx-n").value, +root.querySelector(".mx-t").value, +root.querySelector(".mx-w").value);
      });
    }

    function start(units, n, minutes, nw) {
      var qs = shuffle(bank.mcq.filter(function (q) { return units.indexOf(q.u) >= 0; })).slice(0, n);
      var ws = shuffle(bank.written.filter(function (q) { return units.indexOf(q.u) >= 0; })).slice(0, nw);
      var left = minutes * 60, done = false;
      var html = '<div class="mx-bar" role="status" aria-live="off"><span>' + qs.length + ' MCQs · Units ' + units.join(", ") +
        '</span><span class="mx-clock" aria-label="time left">' + fmt(left) + '</span></div><ol class="mx-list">';
      qs.forEach(function (q, i) {
        html += '<li class="mx-q" data-i="' + i + '"><p class="mx-stem">' + esc(q.q) + ' <small>(Unit ' + q.u + ')</small></p>' +
          q.o.map(function (o, k) {
            return '<label class="mx-opt"><input type="radio" name="mx' + i + '" value="' + k + '"> <span>' + esc(o) + '</span></label>';
          }).join("") + '<p class="mx-why" hidden></p></li>';
      });
      html += '</ol>';
      if (ws.length) {
        html += '<h3>Written section</h3><p>Answer these on paper inside the same time, then open the full worked solution.</p><ol class="mx-written">' +
          ws.map(function (w) { return '<li>' + esc(w.t) + ' <a class="mx-sol" href="' + esc(w.href) + '" hidden>Worked solution</a></li>'; }).join("") + '</ol>';
      }
      html += '<p><button class="md-button md-button--primary mx-submit" type="button">Submit</button> <button class="md-button mx-restart" type="button">New exam</button></p><div class="mx-result" aria-live="polite"></div>';
      root.innerHTML = html;
      var clock = root.querySelector(".mx-clock");
      timer = setInterval(function () {
        left--; clock.textContent = fmt(Math.max(left, 0));
        if (left <= 60) clock.classList.add("mx-low");
        if (left <= 0) finish(true);
      }, 1000);
      root.querySelector(".mx-submit").addEventListener("click", function () { finish(false); });
      root.querySelector(".mx-restart").addEventListener("click", setup);

      function finish(timeout) {
        if (done) return; done = true; clearInterval(timer);
        var score = 0;
        qs.forEach(function (q, i) {
          var li = root.querySelector('.mx-q[data-i="' + i + '"]');
          var pick = li.querySelector("input:checked");
          var p = pick ? +pick.value : -1;
          li.querySelectorAll("input").forEach(function (inp) { inp.disabled = true; });
          var labels = li.querySelectorAll(".mx-opt");
          labels[q.a].classList.add("mx-right");
          if (p === q.a) { score++; li.classList.add("mx-ok"); }
          else { li.classList.add("mx-bad"); if (p >= 0) labels[p].classList.add("mx-wrong"); }
          var why = li.querySelector(".mx-why"); why.hidden = false;
          why.textContent = (p === q.a ? "Correct. " : (p < 0 ? "Not answered. " : "Wrong. ")) + q.w;
        });
        root.querySelectorAll(".mx-sol").forEach(function (a) { a.hidden = false; });
        root.querySelector(".mx-submit").disabled = true;
        var pct = qs.length ? Math.round(100 * score / qs.length) : 0;
        root.querySelector(".mx-result").innerHTML = '<div class="admonition ' + (pct >= 60 ? "success" : "warning") + '"><p class="admonition-title">' +
          (timeout ? "Time is up. " : "") + 'Score ' + score + ' / ' + qs.length + ' (' + pct + '%)</p><p>' +
          (pct >= 80 ? "Excellent. Move on to the written questions and model papers." : pct >= 60 ? "Pass level. Re-read the explanations of the ones you missed." : "Revise the cheat sheet for the weak units, then try again.") + '</p></div>';
        root.querySelector(".mx-result").scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
    setup();
  }
  function init() { document.querySelectorAll(".mock-exam").forEach(mount); }
  if (window.document$ && window.document$.subscribe) window.document$.subscribe(init);
  else document.addEventListener("DOMContentLoaded", init);
})();
