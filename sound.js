/* Sound on/off for automatic speech. Load before the page script.
   Off = nothing is read aloud by itself; pressing a speaker button (▶) still plays.
   Uses <button id="sound-btn" data-default="off"> if the page has one, otherwise adds a floating button. */
(function () {
  "use strict";
  if (!window.speechSynthesis) return;
  var KEY = "elena-sound", on = true, asked = false, b;
  var ASK = '[aria-label^="Послушать"], .big-say, .big-say + .btn, #play-dlg, .nt-ico';
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(ASK)) { asked = true; setTimeout(function () { asked = false; }, 0); }
  }, true);
  var real = speechSynthesis.speak.bind(speechSynthesis);
  speechSynthesis.speak = function (u) {
    if (on || asked) return real(u);
    setTimeout(function () { if (u.onend) u.onend(); }, 0);
  };
  function draw() { b.textContent = on ? "🔊 Звук: вкл" : "🔇 Звук: выкл"; b.setAttribute("aria-pressed", String(on)); b.title = "Озвучивать ответы автоматически. Кнопки ▶ работают всегда"; }
  function init() {
    b = document.getElementById("sound-btn");
    if (!b) {
      b = document.createElement("button"); b.id = "sound-btn"; document.body.append(b);
      b.style.cssText = "position:fixed;left:14px;bottom:14px;z-index:20;font:inherit;font-size:14px;padding:9px 15px;border:1px solid #E4DED3;border-radius:999px;background:#fff;color:#161616;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.12)";
    }
    b.type = "button"; on = b.dataset.default !== "off";
    try { var s = localStorage.getItem(KEY); if (s) on = s === "on"; } catch (e) {}
    b.addEventListener("click", function () { on = !on; if (!on) speechSynthesis.cancel(); try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (e) {} draw(); });
    draw();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
