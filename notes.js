/* Lesson notes: a side panel (new words, corrections, free notes) and answer lines inside a lesson.
   Everything is kept in this browser (localStorage), one set per lesson page.
   Usage: load before the lesson script; add <button id="notes-btn"> (without one, a floating button appears); Notes.field(key, label, hint) returns an answer line. */
(function () {
  "use strict";
  var KEY = "elena-notes:" + (location.pathname.split("/").pop().replace(/\.html$/, "") || "index");
  var data = { words: [], fixes: [], free: "", fields: {} }, fields = [], broken = false, saveTimer, status;
  try { var old = JSON.parse(localStorage.getItem(KEY) || "null"); if (old) for (var k in data) if (old[k]) data[k] = old[k]; } catch (e) { broken = true; }
  /* the scenes moved from plan_b.html into the city lesson: bring the answers written there */
  if (/:city$/.test(KEY)) try { var pb = JSON.parse(localStorage.getItem("elena-notes:plan_b") || "{}").fields || {}; for (var f in pb) if (!data.fields[f]) data.fields[f] = pb[f]; } catch (e) {}

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function btn(c, x, f) { var b = el("button", c, x); b.type = "button"; b.onclick = f; return b; }
  function write() {
    clearTimeout(saveTimer); saveTimer = null;
    try { localStorage.setItem(KEY, JSON.stringify(data)); broken = false; } catch (e) { broken = true; }
    if (status) status.textContent = broken ? "Браузер не даёт сохранить. Скопируйте записи в конце урока!" : "Сохранено в этом браузере ✓";
    count();
  }
  function save() { if (status) status.textContent = "Сохраняю…"; clearTimeout(saveTimer); saveTimer = setTimeout(write, 250); }
  window.addEventListener("pagehide", function () { if (saveTimer) write(); });
  function filled(a) { return a.filter(function (p) { return (p[0] + p[1]).trim(); }); }
  function count() { var b = document.getElementById("notes-btn"), n = filled(data.words).length; if (b) b.textContent = "✎ Заметки" + (n ? " · " + n : ""); }

  function grow(t) { t.style.height = "auto"; if (t.scrollHeight) t.style.height = t.scrollHeight + 2 + "px"; }
  function area(hint, value, onInput) {
    var t = el("textarea"); t.rows = 1; t.placeholder = hint; t.setAttribute("aria-label", hint); t.value = value;
    t.oninput = function () { grow(t); onInput(t.value); }; t.onfocus = function () { grow(t); };
    return t;
  }
  function field(key, label, hint) {
    var box = el("div", "nt-field");
    var t = area(hint || "Записать ответ…", (data.fields[key] || {}).t || "", function (v) {
      if (v.trim()) data.fields[key] = { l: label, t: v }; else delete data.fields[key];
      save();
    });
    box.append(t); fields.push(t); requestAnimationFrame(function () { grow(t); }); return box;
  }

  /* rows with two inputs; there is always an empty one at the end */
  function pairs(list, name, hintA, hintB, canSay) {
    function row(p) {
      var r = el("div", "nt-row"), ins = [hintA, hintB].map(function (h, i) {
        var x = el("input"); x.type = "text"; x.placeholder = h; x.setAttribute("aria-label", h); x.value = p[i]; x.autocomplete = "off";
        x.oninput = function () { p[i] = x.value; if (data[name].indexOf(p) < 0) data[name].push(p); if (r === list.lastChild) row(["", ""]); save(); };
        x.onkeydown = function (e) { if (e.key !== "Enter" || e.isComposing) return; e.preventDefault(); if (i === 0) ins[1].focus(); else if (r.nextSibling) r.nextSibling.querySelector("input").focus(); };
        return x;
      });
      r.append(ins[0], ins[1]);
      if (canSay) { var s = btn("nt-ico", "▶", function () { if (!window.speechSynthesis || !p[0].trim()) return; speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(p[0]); u.lang = "en-GB"; u.rate = .9; speechSynthesis.speak(u); }); s.setAttribute("aria-label", "Послушать слово"); r.append(s); }
      var d = btn("nt-ico", "×", function () { if (r === list.lastChild) return; data[name] = data[name].filter(function (q) { return q !== p; }); r.remove(); save(); });
      d.setAttribute("aria-label", "Удалить строку"); r.append(d); list.append(r);
    }
    list.replaceChildren(); data[name] = filled(data[name]); data[name].forEach(row); row(["", ""]);
  }

  /* notes of every page of the site kept in this browser, this page first */
  var PAGES = { index: "Word Bank", city: "In the city", city_words: "Слова: в городе", homework_city: "Домашняя работа: в городе", plan_b: "Всё не по плану", grammar: "Be, have or do?", souvenirs: "Souvenirs", training: "Домашка: игры", airport: "Аэропорт" };
  function allText() {
    var o = [new Date().toLocaleDateString("ru-RU")];
    Object.keys(PAGES).forEach(function (k) {
      var d = null; try { d = KEY === "elena-notes:" + k ? data : JSON.parse(localStorage.getItem("elena-notes:" + k) || "null"); } catch (e) {}
      if (!d) return; var t = asText(d, PAGES[k]); if (t.indexOf("\n") > 0) o.push("", "===== " + t);
    });
    return o.length > 1 ? o.join("\n") : "";
  }
  function asText(data, title) {
    var o = title ? [title] : [document.title, new Date().toLocaleDateString("ru-RU")], w = filled(data.words), f = filled(data.fixes), a = Object.keys(data.fields || {});
    data = { free: data.free || "", fields: data.fields || {} };
    if (w.length) o.push("", "НОВЫЕ СЛОВА", w.map(function (p) { return p[0].trim() + " — " + p[1].trim(); }).join("\n"));
    if (f.length) o.push("", "ПРАВКИ", f.map(function (p) { return p[0].trim() + " → " + p[1].trim(); }).join("\n"));
    if (data.free.trim()) o.push("", "ЗАМЕТКИ", data.free.trim());
    if (a.length) o.push("", "ОТВЕТЫ", a.map(function (k) { return data.fields[k].l + "\n   " + data.fields[k].t.trim(); }).join("\n"));
    return o.join("\n");
  }

  var css = ".nt,.nt *,.nt-field *{box-sizing:border-box}.nt-field{flex-basis:100%;width:100%;margin-top:6px}" +
    ".nt-field textarea,.nt textarea,.nt input{font:inherit;font-size:16px;color:var(--ink);background:var(--nt-bg,#FFFDF8);border:1px solid var(--line);border-radius:10px;padding:7px 11px;width:100%;min-width:0}" +
    ".nt-field textarea{display:block;resize:none;overflow:hidden;line-height:1.45;border-style:dashed}" +
    ".nt-field textarea:focus,.nt textarea:focus,.nt input:focus{outline:2px solid var(--garden);outline-offset:0;border-color:transparent}" +
    ".nt-field textarea::placeholder,.nt ::placeholder{color:#74776F}" +
    ".nt{position:fixed;top:0;right:0;bottom:0;width:min(400px,100vw);background:var(--card);border-left:1px solid var(--line);z-index:30;padding:16px 18px 28px;overflow-y:auto;box-shadow:-8px 0 30px rgba(0,0,0,.08)}" +
    ".nt[hidden]{display:none}.nt h2{font-family:var(--f-display);font-weight:400;font-size:34px;line-height:1;margin:0;flex:1}.nt h3{font-size:16px;margin:20px 0 8px}" +
    ".nt-top{display:flex;align-items:center;gap:8px}.nt-row{display:flex;gap:6px;margin-bottom:6px;align-items:center}" +
    ".nt-ico{flex:none;width:30px;height:34px;border:0;border-radius:8px;background:var(--garden-soft);color:var(--garden);font-size:14px;cursor:pointer;padding:0}" +
    ".nt-free{min-height:150px;resize:vertical;line-height:1.5}.nt-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}.nt-status{font-size:14px;color:var(--muted);margin:10px 0 0}" +
    "@media(min-width:1000px){body.nt-open{padding-right:400px}}" +
    "@media(max-width:600px){#notes-btn{position:fixed;right:14px;bottom:14px;z-index:20;padding:12px 18px;box-shadow:0 4px 16px rgba(0,0,0,.2)}}" +
    ".nt .btn{font:inherit;font-size:15px;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:8px 15px;cursor:pointer;min-height:0}.nt .btn.green{background:var(--garden);color:var(--on-garden,#fff);border-color:var(--garden)}.nt{color:var(--ink)}" +
    "#notes-btn.nt-float{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:20;font:inherit;font-size:15px;font-weight:600;border:0;border-radius:999px;padding:12px 18px;background:var(--garden);color:var(--on-garden,#fff);cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.2)}body.nt-floats .totop{bottom:calc(76px + env(safe-area-inset-bottom,0px))}" +
    "@media print{.nt,#notes-btn{display:none}}";
  document.head.append(el("style", null, css));

  function ready() {
    var open = document.getElementById("notes-btn");
    if (!open) { open = btn("nt-float", "✎ Заметки"); open.id = "notes-btn"; document.body.append(open); document.body.classList.add("nt-floats"); document.documentElement.style.setProperty("--nt-bg", "var(--paper)"); }
    var p = el("aside", "nt"), wl = el("div"), fl = el("div");
    p.hidden = true; p.setAttribute("aria-label", "Заметки урока");
    function toggle(on) { p.hidden = !on; document.body.classList.toggle("nt-open", on); open.setAttribute("aria-expanded", on); fields.forEach(grow); if (on) wl.lastChild.querySelector("input").focus(); else open.focus(); }
    var free = el("textarea", "nt-free"); free.placeholder = "Всё, что хочется записать по ходу урока"; free.setAttribute("aria-label", "Заметки");
    free.oninput = function () { data.free = free.value; save(); };
    function fill() { pairs(wl, "words", "слово", "перевод", true); pairs(fl, "fixes", "как сказали", "как правильно", false); free.value = data.free; }
    var top = el("div", "nt-top"); top.append(el("h2", null, "Заметки"), btn("btn", "Закрыть", function () { toggle(false); }));
    status = el("p", "nt-status", broken ? "Браузер не даёт сохранить. Скопируйте записи в конце урока!" : "Всё сохраняется само в этом браузере."); status.setAttribute("role", "status");
    var acts = el("div", "nt-acts");
    function copy(t) {
      function manual() { var x = el("textarea"); x.value = t; document.body.append(x); x.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} x.remove(); status.textContent = ok ? "Скопировано ✓" : "Не получилось скопировать. Нажмите «Скачать»."; }
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { status.textContent = "Скопировано ✓ Можно вставить в Google Doc или в чат."; }, manual); else manual();
    }
    acts.append(btn("btn green", "Скопировать всё", function () { copy(asText(data)); }), btn("btn", "Скопировать со всех страниц", function () { write(); var t = allText(); if (t) copy(t); else status.textContent = "Заметок пока нет ни на одной странице."; }), btn("btn", "Скачать", function () {
      var a = el("a"), u = URL.createObjectURL(new Blob(["\ufeff" + asText(data)], { type: "text/plain;charset=utf-8" }));
      a.href = u; a.download = KEY.split(":")[1] + "-notes.txt"; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
    }), btn("btn", "Очистить", function () {
      if (!confirm("Удалить все слова, правки, заметки и ответы этого урока? Вернуть их будет нельзя.")) return;
      data = { words: [], fixes: [], free: "", fields: {} }; fields.forEach(function (t) { t.value = ""; grow(t); }); fill(); write();
    }));
    p.append(top, el("h3", null, "Новые слова"), wl, el("h3", null, "Правки"), fl, el("h3", null, "Свободные заметки"), free, acts, status);
    document.body.append(p); fill(); count();
    open.setAttribute("aria-expanded", "false"); open.onclick = function () { toggle(p.hidden); };
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !p.hidden) toggle(false); });
    window.addEventListener("resize", function () { fields.forEach(grow); });
  }
  window.Notes = { field: field };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
})();
