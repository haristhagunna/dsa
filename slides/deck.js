/* Slide deck controls: arrows, swipe, Home/End, F for full screen, #n deep links. */
(function () {
  "use strict";
  var deck = document.getElementById("deck"), S = deck.querySelectorAll(".slide"), i = 0;
  var count = document.getElementById("count"), bar = document.getElementById("bar");
  function go(n) {
    i = Math.max(0, Math.min(S.length - 1, n));
    for (var k = 0; k < S.length; k++) S[k].classList.toggle("on", k === i);
    count.textContent = (i + 1) + " / " + S.length;
    bar.style.width = (100 * (i + 1) / S.length) + "%";
    if (history.replaceState) history.replaceState(null, "", "#" + (i + 1));
  }
  function full() {
    var d = document.documentElement;
    if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen().catch(function () {});
    else if (document.exitFullscreen) document.exitFullscreen().catch(function () {});
  }
  document.getElementById("prev").addEventListener("click", function () { go(i - 1); });
  document.getElementById("next").addEventListener("click", function () { go(i + 1); });
  document.getElementById("full").addEventListener("click", full);
  document.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") { e.preventDefault(); go(i + 1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(i - 1); }
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(S.length - 1);
    else if (e.key === "f" || e.key === "F") full();
  });
  var x0 = null;
  deck.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  deck.addEventListener("touchend", function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1));
    x0 = null;
  });
  var h = parseInt((location.hash || "").slice(1), 10);
  go(isNaN(h) ? 0 : h - 1);
})();
