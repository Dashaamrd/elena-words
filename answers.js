/* Remembers every answer clicked in a lesson (this browser, localStorage) and puts them back when the page is opened again.
   How: Math.random is seeded, so shuffled options keep their order; clicks are written down and repeated silently on load.
   Usage: load after sound.js and BEFORE the lesson script. Answers.clear() forgets the clicks (typed answers belong to notes.js). */
(function () {
  "use strict";
  var KEY = "elena-answers:" + (location.pathname.split("/").pop().replace(/\.html$/, "") || "index");
  var SKIP = '.say, [aria-label^="Послушать"], .nt, #notes-btn, #sound-btn, #reset, #slow, #play-dlg, #back, #answers-reset, #hw-copy, #hw-send, .part-done';
  /* these buttons deal a new set of questions: the answers to the old set go */
  var NEWSET = { "check-foot": "check", "test-foot": "test" };
  var data = null, state, busy = false;
  function num() { return Math.floor(Date.now() * 7 + performance.now() * 1000) % 2147483647 + 1; }
  try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!data || !data.seed || !Array.isArray(data.log)) data = { seed: num(), log: [] };
  if (!data.done) data.done = {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }
  save();
  state = data.seed;
  Math.random = function () { state = (state + 0x6D2B79F5) | 0; var t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  function mark(e) { return e.dataset.w || e.dataset.p || e.dataset.n || e.textContent; }
  function note(target) {
    if (busy || !target.closest) return;
    var b = target.closest('button, [role="button"]'); if (!b || b.closest(SKIP)) return;
    var root = b.closest("[id]"), path = [], x = b; if (!root) return;
    if (NEWSET[root.id]) { data.log = data.log.filter(function (c) { return c[0] !== NEWSET[root.id]; }); save(); return; }
    while (x !== root) { path.unshift([].indexOf.call(x.parentNode.children, x)); x = x.parentNode; }
    state = num(); data.log.push([root.id, path, mark(b), state]); save();
  }
  document.addEventListener("click", function (e) { note(e.target); }, true);
  /* places on the map are drawn, not real buttons: the keyboard makes no click there */
  document.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.closest && e.target.closest('svg [role="button"]')) note(e.target); }, true);

  function find(c) {
    var x = document.getElementById(c[0]), up = null; if (!x) return null;
    for (var i = 0; i < c[1].length; i++) { up = x; x = x.children[c[1][i]]; if (!x) break; }
    if (x && mark(x) === c[2]) return x;
    return up && i >= c[1].length - 1 ? [].find.call(up.children, function (y) { return mark(y) === c[2]; }) || null : null;
  }
  function repeat() {
    var ss = window.speechSynthesis, speak = ss && ss.speak, scroll = Element.prototype.scrollIntoView, timer = window.setTimeout, missed = 0;
    busy = true; window.setTimeout = function (f) { return timer(f, 0); }; /* no red flashes of old mistakes */ if (ss) ss.speak = function () {}; Element.prototype.scrollIntoView = function () {};
    try {
      data.log.forEach(function (c) { var b = find(c); if (!b) { missed++; return; } state = c[3]; b.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); });
    } finally { busy = false; window.setTimeout = timer; if (ss) ss.speak = speak; Element.prototype.scrollIntoView = scroll; }
    var back = document.getElementById("back"); if (back) back.hidden = true;
    window.Answers.restored = data.log.length - missed; window.Answers.missed = missed;
  }
  function clear() { data = { seed: num(), log: [], done: {} }; save(); }

  /* the lesson plan at the top shows what is finished (green, ✓) and what is started (yellow dot) */
  function plan() {
    var links = [].filter.call(document.querySelectorAll('.topbar a[href^="#"]'), function (a) { return document.getElementById(a.getAttribute("href").slice(1)); }), css = document.createElement("style");
    if (!links.length) return;
    css.textContent = '.topbar a.done{background:var(--garden);border-color:var(--garden);color:#fff}.topbar a.done b{color:#fff}.topbar a.done::after{content:"✓";font-weight:700}' +
      '.topbar a.begun::after{content:"";align-self:center;width:8px;height:8px;border-radius:50%;background:#E2B23B}' +
      '.part-done{display:block;margin:14px 0 0 auto;font:inherit;font-size:16px;font-weight:600;padding:10px 20px;border:2px solid var(--garden);border-radius:999px;background:#fff;color:var(--garden);cursor:pointer}.part-done[aria-pressed="true"]{background:var(--garden);color:#fff}@media print{.part-done{display:none}}';
    document.head.append(css);
    function draw() {
      links.forEach(function (a) {
        var id = a.getAttribute("href").slice(1), sec = document.getElementById(id), done = !!data.done[id], b = sec.querySelector(".part-done");
        var begun = !done && (data.log.some(function (c) { var x = document.getElementById(c[0]); return x && sec.contains(x); }) || [].some.call(sec.querySelectorAll("textarea"), function (t) { return t.value.trim(); }));
        a.classList.toggle("done", done); a.classList.toggle("begun", begun); a.title = done ? "Пройдено" : begun ? "Начали" : "Ещё не проходили";
        b.setAttribute("aria-pressed", String(done)); b.textContent = done ? "✓ Пройдено" : "Отметить: пройдено";
      });
    }
    links.forEach(function (a) {
      var id = a.getAttribute("href").slice(1), b = document.createElement("button"); b.type = "button"; b.className = "part-done";
      b.onclick = function () { if (data.done[id]) delete data.done[id]; else data.done[id] = 1; save(); draw(); };
      document.getElementById(id).append(b);
    });
    draw(); document.addEventListener("click", function () { setTimeout(draw, 0); }); document.addEventListener("input", draw);
  }
  function ready() {
    repeat(); plan();
    if (document.getElementById("reset")) return;
    var d = document.createElement("div"), p = document.createElement("p"), b = document.createElement("button");
    d.style.cssText = "display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:center;margin:36px 16px 90px"; p.style.cssText = "margin:0;color:var(--muted);font-size:15px";
    p.textContent = "Ответы сохраняются сами в этом браузере."; b.type = "button"; b.className = "btn"; b.id = "answers-reset"; b.textContent = "Пройти заново";
    b.onclick = function () { if (confirm("Стереть нажатые ответы и отметки «Пройдено» на этой странице и пройти её заново? Ваши записи и заметки останутся.")) { clear(); location.hash = ""; location.reload(); } };
    d.append(p, b); document.body.append(d);
  }
  window.Answers = { clear: clear, restored: 0, missed: 0 };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
})();
