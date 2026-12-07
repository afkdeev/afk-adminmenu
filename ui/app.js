// afk-adminmenu arayuz: sayfalar veriden cizilir, metinler ui/lang/*.js dosyalarindan gelir.
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); };
  var I = { perms: [], lists: {}, lang: "en", level: 0, keys: {} }, S = null, page = "home", sel = null, det = null, seq = 1, wait = {}, acik = false, cache = {}, ara = "", detTab = "actions", poll = null;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem("aam:" + k); localStorage.setItem("aam:" + k, v); } catch (_) { return null; } }
  var lang = ls("lang") || "";

  // ---- dil ----
  function T(k, p) { var s = (LANG[lang] && LANG[lang][k]) || LANG.en[k]; if (s == null) return k; return s.replace(/\{(\w+)\}/g, function (_, x) { return p && p[x] != null ? p[x] : ""; }); }
  function guzel(s) { return String(s).replace(/_01$/, "").replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2"); }
  function zaman(t) { try { return new Date(t).toLocaleString(lang, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }); } catch (_) { return new Date(t).toLocaleString(); } }
  function saat(m) { m = Math.round(m); return ("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + m % 60).slice(-2); }
  function can(p) { return !p || I.perms.indexOf("*") >= 0 || I.perms.indexOf(p) >= 0; }
  function rolAd(r) { return r ? (LANG.en["role_" + r] ? T("role_" + r) : guzel(r)) : ""; }

  // ---- kucuk dom yardimcisi: metin her zaman textContent ile yazilir ----
  function h(tag, a) {
    var m = tag.split("."), e = document.createElement(m[0] || "div"); if (m.length > 1) e.className = m.slice(1).join(" ");
    for (var k in a || {}) { if (k === "on") for (var n in a.on) e.addEventListener(n, a.on[n]); else if (k === "cls") { if (a.cls) e.className += " " + a.cls; } else if (k in e && k !== "list" && !(k === "type" && m[0] === "textarea")) e[k] = a[k]; else e.setAttribute(k, a[k]); }
    for (var i = 2; i < arguments.length; i++) ekle(e, arguments[i]); return e;
  }
  function ekle(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(function (x) { ekle(e, x); }); else e.appendChild(c.nodeType ? c : document.createTextNode(String(c))); }
  var IK = {
    home: "M4 11l8-7 8 7v9H4zM10 20v-6h4v6", players: "M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 4.5a3.5 3.5 0 010 6.5M18 14.5c2 .8 3.5 2.600 3.500 5.500", reports: "M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5",
    self: "M12 3l2.500 6.500L21 12l-6.500 2.500L12 21l-2.500-6.500L3 12l6.500-2.500z", teleport: "M12 21s7-6.500 7-11.500A7 7 0 005 9.500C5 14.500 12 21 12 21zM12 12a2.500 2.500 0 100-5 2.500 2.500 0 000 5z", world: "M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
    spawn: "M12 20c-4 0-6-2-6-4.500S9 11 12 11s6 2 6 4.500-2 4.500-6 4.500zM5 11.500a1.800 2.200 0 100-4.400 1.800 2.200 0 000 4.400zM19 11.500a1.800 2.200 0 100-4.400 1.800 2.200 0 000 4.400zM9.500 8a1.800 2.200 0 100-4.400 1.800 2.200 0 000 4.400zM14.500 8a1.800 2.200 0 100-4.400 1.800 2.200 0 000 4.400z", items: "M4 9h16v11H4zM4 9l2-5h12l2 5M12 4v5M9.500 13h5",
    server: "M4 4h16v6H4zM4 14h16v6H4zM7.500 7h.01M7.500 17h.01M11 7h6M11 17h6", bans: "M12 21a9 9 0 100-18 9 9 0 000 18zM5.700 5.700l12.600 12.600", staff: "M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM9 12l2 2 4-4", logs: "M6 3h9l4 4v14H6zM9 10h7M9 14h7M9 18h4", settings: "M4 7h9M17 7h3M15 9.500v-5M4 17h3M11 17h9M9 19.500v-5", x: "M6 6l12 12M18 6L6 18", down: "M6 9.5l6 6 6-6", check: "M5 12.5l4.500 4.500L19 7.500", spells: "M4 20L15 9M17 3v4M15 5h4M20 10v3M18.500 11.500h3M10 4v2.500M8.750 5.250h2.500",
    item: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8", gear: "M8 4L3 7l2 5 2-1v9h10v-9l2 1 2-5-5-3c-1 2-7 2-8 0z", tool: "M5 19L16 8M14 4l6 6", mount: "M3 20l11-11M13 6l5 5M15 8c3-4 6-4 6-4s0 3-4 6", custom: "M12 4l8 8-8 8-8-8z", find: "M10.500 17a6.500 6.500 0 100-13 6.500 6.500 0 000 13zM15.500 15.500L21 21"
  };
  function ik(n) { var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS(s.namespaceURI, "path"); s.setAttribute("viewBox", "0 0 24 24"); p.setAttribute("d", IK[n]); s.appendChild(p); return s; }

  var HV = { sun: "M12 16.500a4.500 4.500 0 100-9 4.500 4.500 0 000 9zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400", cloud: "M7 18h10a4 4 0 00.500-8 5.500 5.500 0 00-10.600-1.200A4.600 4.600 0 007 18z", wind: "M3 9h11a2.500 2.500 0 10-2.500-2.500M3 13h15a2.500 2.500 0 11-2.500 2.500M3 17h7", mist: "M4 7h13M7 11h13M3 15h12M8 19h11", rain: "M7 14h10a3.800 3.800 0 00.400-7.600A5.300 5.300 0 007.200 5.300 4.400 4.400 0 007 14zM8 17l-1 3M12.500 17l-1 3M17 17l-1 3", storm: "M7 13h10a3.800 3.800 0 00.400-7.600A5.300 5.300 0 007.200 4.300 4.400 4.400 0 007 13zM13 12l-3 5h4l-3 5", snow: "M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500", tree: "M12 3l5 7h-3l4 6H6l4-6H7zM12 16v5" };
  for (var hk in HV) IK["h_" + hk] = HV[hk];
  function havaIk(x) { return "h_" + (/forest/i.test(x) ? "tree" : /snow/i.test(x) ? "snow" : /storm/i.test(x) ? "storm" : /rain/i.test(x) ? "rain" : /mist|fog/i.test(x) ? "mist" : /wind/i.test(x) ? "wind" : /cloud|overcast/i.test(x) ? "cloud" : "sun"); }
  // menu basliklari oyunun esyalariyla gosterilir; yuklenmezse cizgi simge kalir
  var NR = { home: "tools/wy_crystal_ball", players: "household/wy_wizarding_photograph", reports: "writing/wy_sealed_envelope", self: "tools/wy_wand", teleport: "tools/wy_floo_powder", world: "tools/wy_orrery", spawn: "beasts/UI_T_Niffler_M_Default", items: "household/wy_supply_crate", spells: "books/wy_standard_book_of_spells", server: "books/wy_daily_prophet", bans: "tools/UI_T_DungeonKey", staff: "household/wy_trophy_cup", logs: "books/wy_wandering_wizards_journal", settings: "tools/wy_enchanted_compass" };

  // ---- sunucu ----
  function ce(n, d) { try { callEvent(n, JSON.stringify(d || {})); } catch (_) {} }
  function bekle(id, sessiz) { return new Promise(function (ok) { var z = setTimeout(function () { if (wait[id]) wait[id]({ ok: false, k: "e_timeout" }); }, 15000); wait[id] = function (r) { clearTimeout(z); delete wait[id]; if (!r.ok) { if (!sessiz) bildir(T(r.k) + (r.text ? " " + r.text : ""), "bad"); ok(null); } else ok(r.data || {}); }; }); }
  function act(a, v, t, sessiz) { var id = seq++, b = bekle(id, sessiz); ce("act", { seq: id, a: a, v: v || {}, t: t }); return b; }
  function yap(a, v, t) { return act(a, v, t).then(function (r) { if (r) { bildir(T("done"), "ok"); tazele(); } return r; }); }
  function tazele(yokla) { return act("snap", {}, undefined, true).then(function (r) { if (!r) return; var ilk = !S; S = r; nav(); if (sel && !oy(sel)) { sel = det = null; } if (!mesgul() && (ilk || !yokla || !/^(items|spells|spawn|settings)$/.test(page))) ciz(); }); } // gorselli sayfalar her yoklamada bastan cizilmez
  function mesgul() { var e = document.activeElement; return !!document.querySelector(".modal,.pop") || tutulan || (e && $("main").contains(e) && /INPUT|TEXTAREA|SELECT/.test(e.tagName)); }
  var tutulan = false; document.addEventListener("mousedown", function () { tutulan = true; }); document.addEventListener("mouseup", function () { setTimeout(function () { tutulan = false; }, 60); });
  function oy(id) { return S && S.players.filter(function (p) { return p.id === id; })[0]; }
  function ben() { return (S && oy(S.me.id)) || {}; }
  function bildir(m, tone) { var e = h("div.note", { cls: tone }, m); $("notes").appendChild(e); setTimeout(function () { e.remove(); }, 3200); }

  // ---- parcalar ----
  function btn(k, f, o) { o = o || {}; if (o.perm && !can(o.perm)) return null; return h("button.btn", { cls: (o.cls || "") + (o.on ? " on" : ""), disabled: !!o.off, on: { click: f } }, o.raw || T(k)); }
  function kart(k, ic, o) { return h("section.card", { cls: o && o.cls }, k && h("h3", {}, h("span", {}, T(k)), o && o.ek), ic); }
  function satir(k, d, ic) { return h("div.row", {}, h("div", {}, h("b", {}, k), d && h("small", {}, d)), ic); }
  function anahtar(k, d, v, f, perm) { if (perm && !can(perm)) return null; return h("div.row.tg", { cls: v ? "on" : "", role: "switch", tabIndex: 0, "aria-checked": v ? "true" : "false", on: { click: function () { f(!v); }, keydown: function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); f(!v); } } } }, h("div", {}, h("b", {}, T(k)), d && h("small", {}, T(d))), h("i.sw")); }
  function guc(k, d, g, v, f, perm) { if (perm && !can(perm)) return null; return h("button.pw", { cls: v ? "on" : "", "aria-pressed": v ? "true" : "false", on: { click: function () { f(!v); } } }, h("i.dia", {}, h("span", {}, resim(g, function () { return ik("self"); }))), h("b", {}, T(k)), h("small", {}, T(d)), h("em", {}, T(v ? "is_on" : "is_off"))); }
  function gucler() {
    var m = ben(); return h("div.pws", {}, guc("noclip", "noclip_d", "flying/UI_T_Item_BroomMoonTrimmer", m.noclip, function (v) { yap("noclip", { on: v }); }, "noclip"), guc("god", "god_d", "potions/UI_T_FelixFelicis", m.god, function (v) { yap("god", { on: v }, m.id); }, "god"), guc("hide", "hide_d", "potions/UI_T_InvisibilityPotion", m.hidden, function (v) { yap("hide", { on: v }, m.id); }, "invisible"), guc("esp", "esp_d", "tools/wy_omnioculars", S.me.esp, function (v) { yap("esp", { on: v }); }, "esp"));
  }
  function sv(t, a, m) { var e = document.createElementNS("http://www.w3.org/2000/svg", t); for (var k in a) e.setAttribute(k, a[k]); if (m != null) e.textContent = m; return e; }
  function gok(dk, f) { // gunun egrisi: ufkun ustu gunduz, alti gece. Tiklanan yer saati ayarlar
    function y(m) { return 66 - 46 * Math.sin((m - 360) / 1440 * 2 * Math.PI); } function x(m) { return 20 + m / 1440 * 560; }
    function yol(a, b) { var s = ""; for (var m = a; m <= b; m += 20) s += (s ? "L" : "M") + x(m).toFixed(1) + " " + y(m).toFixed(1); return s; }
    var gun = dk > 360 && dk < 1080, s = sv("svg", { viewBox: "0 0 600 148", "class": "gok" + (f ? " set" : "") });
    s.appendChild(sv("path", { d: yol(360, 1080) + "Z", "class": "gg" })); s.appendChild(sv("path", { d: "M20 66H580", "class": "uf" })); s.appendChild(sv("path", { d: yol(0, 1440), "class": "gc" })); s.appendChild(sv("path", { d: yol(360, 1080), "class": "gd" }));
    [0, 360, 720, 1080, 1440].forEach(function (m) { s.appendChild(sv("text", { x: x(m), y: 142, "text-anchor": m ? m === 1440 ? "end" : "middle" : "start" }, saat(m % 1440))); });
    var g = sv("g", { transform: "translate(" + x(dk) + " " + y(dk) + ")", "class": gun ? "gun" : "ay" }); g.appendChild(sv("rect", { x: -13, y: -13, width: 26, height: 26, transform: "rotate(45)" })); g.appendChild(sv("rect", { x: -6, y: -6, width: 12, height: 12, transform: "rotate(45)", "class": "ic" })); s.appendChild(g);
    if (f) s.addEventListener("click", function (e) { var b = s.getBoundingClientRect(), m = ((e.clientX - b.left) / b.width * 600 - 20) / 560 * 1440; f(Math.max(0, Math.min(1435, Math.round(m / 5) * 5))); });
    return s;
  }
  function secenek(l, v, f, ad) { return h("div.seg", {}, l.map(function (x) { return h("button", { cls: x === v ? "on" : "", on: { click: function () { f(x); } } }, ad ? ad(x) : guzel(x)); })); }
  function kaydir(min, max, st, v, yazi, f) { var o = h("output", {}, yazi(v)), r = h("input", { type: "range", min: min, max: max, step: st, on: { input: function () { o.textContent = yazi(+r.value); }, change: function () { f(+r.value); r.blur(); } } }); r.value = v; return h("div.sl", {}, r, o); }
  // Oyunun tarayicisi <select> listesini beyaz ciziyor; liste sayfanin icinde cizilir
  function kapatPop() { var p = document.querySelector(".pop"); if (p) { p.remove(); [].forEach.call(document.querySelectorAll(".sel.on"), function (e) { e.classList.remove("on"); }); } return !!p; }
  function acilir(l, v, f, ad, hepsi) {
    v = v == null ? "" : v; function yazi(x) { return x === "" ? T(hepsi ? "i_all" : "none") : ad ? ad(x) : guzel(x); }
    var et = h("span", {}, yazi(v)), b = h("button.sel", { type: "button", on: { click: function () { if (b.classList.contains("on")) kapatPop(); else ac(); } } }, et, ik("down"));
    function ac() {
      kapatPop(); b.classList.add("on"); var r = b.getBoundingClientRect(), alt = innerHeight - r.bottom, yukari = alt < innerHeight * 0.3 && r.top > alt, liste = h("div.opts"), q = l.length > 10 && h("input.q", { placeholder: T("search") });
      var p = h("div.pop", { on: { mousedown: function (e) { if (e.target !== q) e.preventDefault(); } } }, q && h("label.srch", {}, ik("find"), q), liste);
      p.style.left = r.left + "px"; p.style.width = r.width + "px"; p.style.maxHeight = Math.min(innerHeight * 0.42, (yukari ? r.top : alt) - 12) + "px"; if (yukari) p.style.bottom = innerHeight - r.top + 3 + "px"; else p.style.top = r.bottom + 3 + "px";
      function sec1(x) { kapatPop(); v = x; et.textContent = yazi(x); f(x); }
      function doldur() { var s = q ? q.value.trim().toLowerCase() : ""; liste.textContent = ""; l.filter(function (x) { return !s || (yazi(x) + " " + x).toLowerCase().indexOf(s) >= 0; }).forEach(function (x) { liste.appendChild(h("button", { type: "button", cls: (x === v ? "cur hi" : ""), on: { click: function () { sec1(x); } } }, h("span", {}, yazi(x)), x === v && ik("check"))); }); if (!liste.querySelector(".hi") && liste.firstChild) liste.firstChild.classList.add("hi"); if (!liste.firstChild) liste.appendChild(bos("no_result")); }
      p.tus = function (e) { var o = [].slice.call(liste.querySelectorAll("button")), i = o.findIndex(function (x) { return x.classList.contains("hi"); }); if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!o.length) return true; o[i].classList.remove("hi"); i = (i + (e.key === "ArrowDown" ? 1 : -1) + o.length) % o.length; o[i].classList.add("hi"); o[i].scrollIntoView({ block: "nearest" }); return true; } if (e.key === "Enter" && o[i]) { e.preventDefault(); o[i].click(); return true; } };
      doldur(); $("app").appendChild(p); if (q) { q.addEventListener("input", doldur); q.focus(); } var c = liste.querySelector(".cur"); if (c) c.scrollIntoView({ block: "center" });
    }
    return b;
  }
  document.addEventListener("mousedown", function (e) { if (!e.target.closest(".pop,.sel")) kapatPop(); }, true);
  window.addEventListener("resize", kapatPop);
  document.addEventListener("scroll", function (e) { if (e.target.closest && !e.target.closest(".pop")) kapatPop(); }, true);
  function bos(k) { return h("div.empty", {}, T(k)); }

  // ---- gorsel: once siteden, engellenirse sunucudan (gorunenler, altili gruplar halinde) ----
  var RB = {}, rKuyruk = [], rIs = 0, uzak = null;
  function resim(y, yedek) {
    if (!y || (!I.icons && !/^\w+:/.test(y))) return yedek();
    var e = h("img", { alt: "", loading: "lazy" }), tam = /^\w+:/.test(y);
    function bitti() { e.replaceWith(yedek()); }
    function sunucudan() { if (RB[y] !== undefined) { if (RB[y]) e.src = RB[y]; else setTimeout(bitti); return; } gozle(e, function () { rKuyruk.push([y, function (s) { if (s) e.src = s; else bitti(); }]); clearTimeout(rKuyruk.z); rKuyruk.z = setTimeout(rYolla, 30); }); }
    e.onload = function () { if (/^https?:/.test(e.src)) uzak = true; };
    e.onerror = function () { if (tam || /^data:/.test(e.src)) return bitti(); if (uzak == null) uzak = false; e.removeAttribute("src"); sunucudan(); };
    if (tam) e.src = y; else if (uzak === false) sunucudan(); else e.src = I.icons + y + ".webp"; return e;
  }
  var goz = new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) { goz.unobserve(x.target); var f = x.target.gor; x.target.gor = null; if (f) f(); } }); }, { rootMargin: "150px" });
  function gozle(e, f) { e.gor = f; goz.observe(e); }
  function rYolla() {
    while (rIs < 2 && rKuyruk.length) (function () {
      var y = [], al = []; rKuyruk = (function (k) { var z = k.z, r = k.filter(function (q) { if (RB[q[0]] !== undefined) { q[1](RB[q[0]]); return false; } if (y.indexOf(q[0]) < 0) { if (y.length >= 6) return true; y.push(q[0]); } al.push(q); return false; }); r.z = z; return r; })(rKuyruk);
      if (!y.length) return; rIs++; act("icons", { l: y }, undefined, true).then(function (r) { rIs--; y.forEach(function (k) { if (r) RB[k] = r.o[k] || ""; }); al.forEach(function (q) { q[1](RB[q[0]] || ""); }); rYolla(); });
    })();
  }

  // ---- pencere: alanlar [anahtar, tur, varsayilan] ----
  var SURE = [["m10", 10], ["h1", 60], ["h6", 360], ["d1", 1440], ["d3", 4320], ["d7", 10080], ["d30", 43200], ["permanent", 0]];
  function sor(baslik, alt, alanlar, f, tehlike) {
    kapatModal(); var v = {}, ilk = null;
    var g = alanlar.map(function (a) {
      v[a[0]] = a[2]; var e;
      if (a[1] === "sure") e = h("div.seg", {}, SURE.filter(function (s) { return !a[3] || (s[1] && s[1] <= a[3]); }).map(function (s) { var b = h("button", { type: "button", cls: s[1] === a[2] ? "on" : "", on: { click: function () { v[a[0]] = s[1]; [].forEach.call(b.parentNode.children, function (q) { q.className = q === b ? "on" : ""; }); } } }, T(s[0])); return b; }));
      else { e = h(a[1] === "uzun" ? "textarea" : "input", { maxLength: 300, value: a[2] == null ? "" : a[2], type: a[1] === "sayi" ? "number" : "text", on: { input: function () { v[a[0]] = e.value; } } }); if (!ilk) ilk = e; }
      return h("label.fl", {}, h("span", {}, T("f_" + a[0])), e);
    });
    var form = h("form.dlg", { on: { submit: function (e) { e.preventDefault(); kapatModal(); f(v); } } }, h("h2", {}, baslik), alt && h("p", {}, alt), g, h("div.ft", {}, h("button.btn", { type: "button", on: { click: kapatModal } }, T("cancel")), h("button.btn.pri", { type: "submit", cls: tehlike ? "bad" : "" }, T("confirm"))));
    $("app").appendChild(h("div.modal", { on: { mousedown: function (e) { if (e.target.className === "modal") kapatModal(); } } }, form)); (ilk || form.querySelector("[type=submit]")).focus();
    if (ilk && ilk.tagName === "TEXTAREA") ilk.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  }
  function kapatModal() { var m = document.querySelector(".modal"); if (m) m.remove(); }

  // ---- oyuncu islemleri: hem detay sayfasi hem arama bunlari kullanir ----
  var PA = [
    ["goto", "goto", "move"], ["bring", "bring", "move"], ["sendback", "bring", "move"], ["spectate", "spectate", "move"],
    ["heal", "heal", "care"], ["revive", "heal", "care"], ["look", "heal", "care"], ["message", "message", "care", function (p) { sor(T("message"), p.name, [["text", "uzun"]], function (v) { yap("message", v, p.id); }); }],
    ["freeze", "freeze", "order", function (p) { yap("freeze", { on: !p.frozen }, p.id); }, "frozen"],
    ["mute", "mute", "order", function (p) { if (p.muted) return yap("mute", { on: false }, p.id); sor(T("mute"), p.name, [["reason", "yazi"], ["minutes", "sure", 60]], function (v) { v.on = true; yap("mute", v, p.id); }); }, "muted"],
    ["jail", "jail", "order", function (p) { if (p.jailed) return yap("jail", { on: false }, p.id); sor(T("jail"), p.name, [["reason", "yazi"], ["minutes", "sure", 10, 1440]], function (v) { v.on = true; yap("jail", v, p.id); }); }, "jailed"],
    ["warn", "warn", "order", function (p) { sor(T("warn"), p.name, [["reason", "yazi"]], function (v) { yap("warn", v, p.id).then(detay); }); }],
    ["kill", "kill", "order", function (p) { sor(T("kill"), T("sure_player", { name: p.name }), [], function () { yap("kill", {}, p.id); }, true); }],
    ["kick", "kick", "order", function (p) { sor(T("kick"), p.name, [["reason", "yazi"]], function (v) { yap("kick", v, p.id); }, true); }, null, "bad"],
    ["ban", "ban", "order", function (p) { sor(T("ban"), p.name, [["reason", "yazi"], ["minutes", "sure", 1440]], function (v) { yap("ban", v, p.id); }, true); }, null, "bad"],
    ["give_item", "items", "care", function (p) { cache.it = Object.assign(cache.it || { count: 1, kind: "", type: "" }, { to: p.id }); git("items"); }], ["give_spell", "spells", "care", function (p) { cache.bu = { to: p.id }; git("spells"); }],
    ["god", "god", "power", function (p) { yap("god", { on: !p.god }, p.id); }, "god"], ["hide", "invisible", "power", function (p) { yap("hide", { on: !p.hidden }, p.id); }, "hidden"],
    ["slap", "fun", "power"], ["ragdoll", "fun", "power"]
  ];
  function calistir(a, p) { if (a[3]) a[3](p); else { yap(a[0], {}, p.id); if (a[0] === "goto") return; } }
  function detay() { if (!sel) return; var id = sel; act("detail", {}, id, true).then(function (d) { if (sel === id) { det = d; if (!mesgul()) ciz(); } }); }
  function rozet(p) { return ["dead", "noclip", "god", "hidden", "frozen", "muted", "jailed"].filter(function (k) { return p[k]; }).map(function (k) { return h("em.tag", { cls: k }, T("t_" + k)); }); }
  function canBar(p) { return p.max ? h("div.hp", { title: p.hp + " / " + p.max }, h("i", { style: "width:" + Math.max(0, Math.min(100, p.hp / p.max * 100)) + "%" })) : h("div.hp"); }

  var HANE = ["Gryffindor", "Hufflepuff", "Ravenclaw", "Slytherin"], BT = ["essential", "control", "force", "damage", "utility", "transfiguration", "curse", "custom", "other"];
  function havaAd(x) { return LANG.en["wt_" + x] ? T("wt_" + x) : guzel(x || "-"); }
  function kisi(o, f) { // oyuncu numarasi yazilir ya da listeden secilir; numara gecersizse kimseye verilmez
    function ad(x) { var p = oy(+x); return p ? p.name + " #" + x : T("no_id"); }
    var s = acilir(S.players.map(function (p) { return String(p.id); }), String(o.to), function (v) { o.to = +v; n.value = v; n.classList.remove("yok"); if (f) f(); }, ad);
    var n = h("input.num.pid", { type: "number", min: 0, placeholder: "ID", title: T("player_id"), value: o.to < 0 ? "" : o.to, cls: oy(o.to) ? "" : "yok", on: { focus: function () { n.select(); } } });
    n.addEventListener(f ? "change" : "input", function () { o.to = /^[0-9]+$/.test(n.value) ? +n.value : -1; n.classList.toggle("yok", !oy(o.to)); s.firstChild.textContent = ad(o.to); if (f) f(); });
    return h("div.in", {}, h("span", {}, T("f_to")), n, s);
  }
  var P = {
    home: function () {
      var w = S.world, m = ben(), st = S.players.filter(function (p) { return p.role; }), yak = S.players.filter(function (p) { return p.id !== S.me.id; }).sort(function (a, b) { return a.dist - b.dist; }).slice(0, 7);
      return h("div.page", {}, gucler(),
        h("div.stats", {}, [["online", S.players.length, "players"], ["staff_online", st.length, "staff"], ["open_reports", S.reports, "reports"], ["uptime", Math.floor(S.uptime / 3600) + T("u_h") + " " + Math.floor(S.uptime / 60) % 60 + T("u_m"), null]].map(function (x) { var g = x[2] && gor(x[2]); return h("div.stat", { cls: g ? "go" : "", on: { click: function () { if (g) git(x[2]); } } }, h("b", {}, x[1]), h("span", {}, T(x[0]))); })),
        h("div.cols", {},
          kart("nearby", yak.map(function (p) { return h("div.mini", { on: { click: function () { sec(p.id); } } }, h("i.dia.s", { cls: p.house }, h("span", {}, p.id)), h("b", { lang: "en" }, p.name), rozet(p), h("small", {}, p.dist + " m")); }).concat(yak.length ? [] : bos("no_players"))),
          h("div", {}, kart("n_world", [h("div.now", {}, ik(havaIk(w.weather)), h("div", {}, h("b", {}, saat(w.time)), h("small", {}, havaAd(w.weather) + ", " + T("s_" + w.season)))), gok(w.time, can("world") ? function (v) { yap("world", { key: "time", value: v }); } : null)]),
            h("div.btns", {}, btn("heal_self", function () { yap("heal", {}, m.id); }, { perm: "heal" }), btn("back", function () { yap("back"); }, { perm: "teleport" }), btn("announce", duyuru, { perm: "announce" }), S.me.spec != null && btn("unspectate", function () { yap("unspectate"); }, { cls: "pri" })))));
    },
    players: function () {
      var q = (cache.pq || "").toLowerCase(), l = S.players.filter(function (p) { return !q || (p.name + " " + p.nick + " " + p.id).toLowerCase().indexOf(q) >= 0; });
      return h("div.split", {}, h("div.list", {}, arama("pq", "search_player"), h("div.scroll", {}, l.map(function (p) { return h("div.pl", { cls: p.id === sel ? "on" : "", on: { click: function () { sec(p.id); } } }, h("i.dia.s", { cls: p.house }, h("span", {}, p.id)), h("div", {}, h("b", { lang: "en" }, p.name), h("small", {}, (p.role ? rolAd(p.role) + ", " : "") + p.ping + " ms, " + p.dist + " m"), canBar(p)), h("div.tags", {}, rozet(p))); }), !l.length && bos("no_players"))), oyuncu());
    },
    reports: function () {
      var l = cache.reports; if (!l) { yukle("reports"); return bos("loading"); }
      return h("div.page", {}, l.list.length ? l.list.map(function (x) { return h("section.card.rep", { cls: x.state }, h("div.top", {}, h("b", {}, x.name), h("em.tag", { cls: x.state }, T("r_" + x.state)), h("small", {}, zaman(x.at) + (x.by ? ", " + x.by : ""))), h("p", {}, x.text), x.state !== "closed" && h("div.btns", {}, x.state === "open" && btn("claim", function () { yap("claim", { id: x.id }).then(function () { yukle("reports"); }); }, { cls: "pri" }), x.pid > 0 && btn("goto", function () { yap("goto", {}, x.pid); }, { perm: "goto" }), x.pid > 0 && btn("bring", function () { yap("bring", {}, x.pid); }, { perm: "bring" }), x.pid > 0 && btn("reply", function () { sor(T("reply"), x.name, [["text", "uzun"]], function (v) { v.id = x.id; yap("reply", v); }); }), btn("close_report", function () { yap("close", { id: x.id }).then(function () { yukle("reports"); }); }))); }) : bos("no_reports"));
    },
    self: function () {
      var m = ben(), n = S.nc;
      return h("div.page", {}, gucler(), h("div.cols", {}, h("div", {}, ozellik(m), h("div.btns", {}, btn("heal_self", function () { yap("heal", {}, m.id); }, { perm: "heal" }), btn("look", function () { yap("look", {}, m.id); }, { perm: "heal" }))),
        h("div", {}, can("server") && kart("nc_set", [satir(T("nc_effect"), T("nc_effect_d"), acilir(["", "Disillusionment", "InvisibilityPotion", "InvisibilityCharacter", "Outline", "Glow"], n.effect, function (v) { yap("ncset", { effect: v }); })), anahtar("nc_hide", "nc_hide_d", n.hide, function (v) { yap("ncset", { hide: v }); }), anahtar("nc_land", "nc_land_d", n.land, function (v) { yap("ncset", { land: v }); })]),
          kart("nc_keys", h("dl.keys.kb", {}, [["W A S D", "k_move"], ["Space / Ctrl", "k_updown"], ["Shift / Alt", "k_fast"], ["k_wheel", "k_speed"], [(I.keys.noclip || "").toUpperCase(), "k_toggle"]].map(function (x) { return [h("dt", {}, T(x[0]).split(" / ").map(function (q) { return h("kbd", {}, q); })), h("dd", {}, T(x[1]))]; }))))));
    },
    teleport: function () {
      if (!cache.locs) { yukle("locs"); return bos("loading"); }
      var k = S.me.pos, q = (cache.lq || "").toLowerCase(), c = cache.xyz || (cache.xyz = { x: "", y: "", z: "" });
      return h("div.cols", {}, kart("places", [arama("lq", "search"), h("div.scroll.locs", {}, cache.locs.list.filter(function (x) { return !q || x.name.toLowerCase().indexOf(q) >= 0; }).map(function (x) { return h("div.mini", { on: { click: function () { yap("tploc", { id: x.id }); } } }, h("b", {}, x.name), h("small", {}, Math.round(Math.hypot(x.x - k.x, x.y - k.y, x.z - k.z) / 100) + " m"), can("locations") && h("button.ib", { title: T("delete"), on: { click: function (e) { e.stopPropagation(); sor(T("delete"), x.name, [], function () { yap("delloc", { id: x.id }).then(function (r) { if (r) cache.locs = r; ciz(); }); }, true); } } }, ik("x"))); }), !cache.locs.list.length && bos("no_places"))]),
        h("div", {}, kart("here", [h("code", {}, Math.round(k.x) + ", " + Math.round(k.y) + ", " + Math.round(k.z)), h("div.btns", {}, btn("copy", function () { kopya(Math.round(k.x) + ", " + Math.round(k.y) + ", " + Math.round(k.z)); }), btn("save_place", function () { sor(T("save_place"), "", [["name", "yazi"]], function (v) { yap("addloc", v).then(function (r) { if (r) cache.locs = r; ciz(); }); }); }, { perm: "locations" }), btn("set_jail", function () { yap("setjail"); }, { perm: "locations" }))]),
          kart("go_to", [h("div.btns", {}, btn("to_waypoint", function () { var id = seq++; bekle(id).then(function (r) { if (r) bildir(T("done"), "ok"); }); ce("waypoint", { seq: id }); }, { cls: "pri" }), btn("back", function () { yap("back"); })), h("div.xyz", {}, ["x", "y", "z"].map(function (a) { var e = h("input", { placeholder: a.toUpperCase(), value: c[a], on: { input: function () { var p = e.value.split(/[,;\s]+/).filter(Boolean); if (p.length === 3) { c.x = p[0]; c.y = p[1]; c.z = p[2]; e.blur(); ciz(); } else c[a] = e.value; } } }); return e; }), btn("go", function () { yap("tp", c); }))])));
    },
    world: function () {
      var w = S.world; function set(k) { return function (v) { yap("world", { key: k, value: v }); }; }
      function durum3(x) { return T("w_" + x); }
      return h("div.cols", {}, h("div", {}, kart("weather", h("div.hvs", {}, I.lists.weathers.map(function (x) { return h("button.hv", { cls: x === w.weather ? "on" : "", on: { click: function () { set("weather")(x); } } }, ik(havaIk(x)), h("span", {}, havaAd(x))); }))),
        kart("time", [gok(w.time, set("time")), h("div.btns.cent", {}, h("output.saat", {}, saat(w.time)), [["dawn", 360], ["noon", 720], ["dusk", 1140], ["night", 0]].map(function (x) { return btn(x[0], function () { set("time")(x[1]); }); })), satir(T("time_speed"), T("time_speed_d"), kaydir(0, 10, 0.1, Math.min(10, w.timeScale), function (v) { return v === 0 ? T("stopped") : v.toFixed(1) + "x"; }, set("timeScale")))]),
        kart("season", secenek([0, 1, 2, 3], w.season, set("season"), function (x) { return T("s_" + x); }))),
        h("div", {}, kart("castle", [satir(T("decor"), "", acilir(["game", "none", "halloween", "christmas"], w.decor, set("decor"), durum3)), satir(T("meal"), "", acilir(["game", "none", "prep", "breakfast", "lunch", "dinner", "dessert"], w.meal, set("meal"), durum3)), satir(T("banners"), "", acilir(["game", "none"].concat(HANE), w.banners, set("banners"), function (x) { return HANE.indexOf(x) < 0 ? durum3(x) : x; })), satir(T("duel_table"), "", acilir(["game", "long", "short"], w.table, set("table"), durum3)), satir(T("office"), "", acilir(["game", "open", "closed"], w.office, set("office"), durum3)), HANE.map(function (x) { return satir(T("common_room", { house: x }), "", acilir(["game", "open", "closed"], w["room" + x], set("room" + x), durum3)); }), anahtar("collision", "collision_d", w.collision, set("collision"))]),
          kart("points", HANE.map(function (x) { return h("div.row", {}, h("div", {}, h("b", {}, x), h("small", {}, S.points[x] == null ? "-" : S.points[x])), h("div.btns", {}, [-10, -1, 1, 10].map(function (n) { return btn("", function () { yap("points", { house: x, value: n }); }, { raw: (n > 0 ? "+" : "") + n }); }))); }))));
    },
    spawn: function () {
      var c = cache.species, o = cache.sp || (cache.sp = { kind: "beast", count: 1, scale: 1, friendly: false }); if (!c) { yukle("species"); return bos("loading"); }
      return h("div.page", {}, kart("", [h("div.bar", {}, secenek(["beast", "npc"], o.kind, function (v) { o.kind = v; ciz(); }, function (x) { return T("k_" + x); }), satir(T("f_count"), "", kaydir(1, 10, 1, o.count, String, function (v) { o.count = v; })), o.kind === "beast" ? satir(T("scale"), "", kaydir(0.3, 3, 0.1, o.scale, function (v) { return v.toFixed(1) + "x"; }, function (v) { o.scale = v; })) : anahtar("friendly", "", o.friendly, function (v) { o.friendly = v; ciz(); })), h("div.grid4", {}, (o.kind === "beast" ? c.beasts : c.npcs).map(function (x) { return btn("", function () { yap("spawn", { kind: o.kind, id: x, count: o.count, scale: o.scale, friendly: o.friendly }); }, { cls: "bst", raw: [o.kind === "beast" && resim((I.lists.beastIcons || {})[x], function () { return h("i.ph", {}, ik("spawn")); }), h("span", {}, guzel(x))] }); }))]),
        kart("", satir(T("spawned", { n: S.spawned }), T("spawned_d"), btn("clean", function () { yap("clean"); }, { cls: "bad", off: !S.spawned }))));
    },
    items: function () {
      var c = cache.items, o = cache.it || (cache.it = { to: S.me.id, count: 1, kind: "", type: "" }); if (!c) { esya(); return bos("loading"); }
      var n = h("input.num", { type: "number", min: 1, value: o.count, on: { input: function () { o.count = +n.value || 1; } } });
      return h("div.page", {}, h("div.bar", {}, arama("iq", "search_item", function () { esya(); }), kisi(o), h("label.in", {}, T("f_count"), n)),
        h("div.bar", {}, secenek([""].concat(c.kinds || []), o.kind, function (v) { o.kind = v; o.type = ""; esya(); }, function (x) { return T("i_" + (x || "all")); }), h("label.in", {}, T("f_type"), acilir([""].concat(c.types || []), o.type, function (v) { o.type = v; esya(); }, turAd, true)), h("small.cnt", {}, T("found", { n: c.total }))),
        c.list.length ? h("div.scroll.items", { on: { scroll: function () { if (this.scrollTop + this.clientHeight > this.scrollHeight - 400) esya(true); } } }, c.list.map(esyaKutu)) : bos("no_items"));
    },
    spells: function () {
      var o = cache.bu || (cache.bu = { to: S.me.id }), c = cache.spells; if (!oy(o.to)) { cache.buIs = null; return h("div.page", {}, h("div.bar", {}, kisi(o, ciz)), bos("no_id")); }
      function al() { var id = o.to; act("spells", {}, id).then(function (r) { if (o.to === id) { cache.spells = r || { id: id, list: [] }; ciz(); } }); }
      function ver(id, on) { var t = o.to; yap("spell", { id: id, on: on }, t).then(function (r) { if (r && o.to === t) { cache.spells = r; ciz(); } }); }
      if (!c || c.id !== o.to) { if (cache.buIs !== o.to) { cache.buIs = o.to; al(); } return bos("loading"); } cache.buIs = null;
      var q = (cache.bq || "").toLowerCase(), l = c.list.filter(function (x) { return !q || x.name.toLowerCase().indexOf(q) >= 0; }), ad = oy(o.to).name;
      return h("div.page", {}, h("div.bar", {}, arama("bq", "search_spell"), kisi(o, ciz), btn("give_all", function () { sor(T("give_all"), ad, [], function () { ver("*", true); }); }), btn("take_all", function () { sor(T("take_all"), ad, [], function () { ver("*", false); }, true); }, { cls: "bad" })),
        h("div.scroll", {}, BT.map(function (g) { var b = l.filter(function (x) { return x.cat === g; }); return b.length ? h("section.bg", { cls: "c_" + g }, h("h3", {}, h("span", {}, T("b_" + g)), h("small", {}, b.filter(function (x) { return x.on || x.rule; }).length + " / " + b.length)), h("div.grid4", {}, b.map(function (x) { return h("button.spell", { cls: x.on ? "on" : x.rule ? "on rule" : "", title: x.rule ? T("spell_rule") : "", disabled: x.rule, on: { click: function () { ver(x.id, !x.on); } } }, h("i.dia.s", {}, h("span", {}, resim(x.icon, function () { return ik("spells"); }))), h("span", { lang: "en" }, x.name), (x.on || x.rule) && ik("check")); }))) : null; }), !l.length && bos("no_result")));
    },
    server: function () {
      return h("div.cols", {}, kart("announce", duyuruForm()), can("server") && kart("everyone", [anahtar("lock", "lock_d", S.locked, function (v) { yap("lock", { on: v }); }), h("div.btns", {}, btn("heal_all", function () { yap("healall"); }), btn("bring_all", function () { sor(T("bring_all"), T("bring_all_d"), [], function () { yap("bringall"); }); }), btn("kick_all", function () { sor(T("kick_all"), T("kick_all_d"), [["reason", "yazi"]], function (v) { yap("kickall", v); }, true); }, { cls: "bad" }))]));
    },
    bans: function () {
      var c = cache.bans; if (!c) { yukle("bans"); return bos("loading"); }
      return h("div.cols", {}, kart("active_bans", c.list.map(function (b) { return h("div.row", {}, h("div", {}, h("b", {}, b.name), h("small", {}, b.reason + ". " + b.by + ", " + zaman(b.at) + ". " + (b.until ? T("until", { t: zaman(b.until) }) : T("permanent")))), btn("unban", function () { sor(T("unban"), b.name, [], function () { yap("unban", { id: b.id }).then(function () { yukle("bans"); }); }); }, { perm: "ban" })); }).concat(c.list.length ? [] : bos("no_bans"))),
        can("ban") && kart("recent", c.recent.map(function (x) { return h("div.row", {}, h("div", {}, h("b", {}, x.name), h("small", {}, zaman(x.last))), btn("ban", function () { sor(T("ban"), x.name, [["reason", "yazi"], ["minutes", "sure", 1440]], function (v) { v.acc = x.acc; yap("banoff", v).then(function () { yukle("bans"); }); }, true); }, { cls: "bad" })); }).concat(c.recent.length ? [] : bos("no_recent"))));
    },
    staff: function () {
      var c = cache.staff; if (!c) { yukle("staff"); return bos("loading"); }
      var rl = [""].concat(c.roles.map(function (r) { return r.id; })); function ver(v) { yap("setrole", v).then(function () { yukle("staff"); }); }
      return h("div.cols", {}, h("div", {}, kart("online_roles", S.players.filter(function (p) { return p.id !== S.me.id; }).map(function (p) { return satir(p.name, "#" + p.id, acilir(rl, p.role || "", function (v) { ver({ target: p.id, role: v }); }, rolAd)); }).concat(S.players.length < 2 ? bos("no_players") : [])), kart("team", c.list.map(function (x) { return satir(x.name, x.by + ", " + zaman(x.at), acilir(rl, x.role, function (v) { ver({ acc: x.acc, role: v }); }, rolAd)); }).concat(c.list.length ? [] : bos("no_team")))),
        kart("role_perms", c.roles.map(function (r) { return h("div.role", {}, h("b", {}, rolAd(r.id)), h("p", {}, r.perms[0] === "*" ? T("all_perms") : r.perms.map(function (p) { return T("p_" + p); }).join(", "))); })));
    },
    logs: function () {
      var c = cache.logs; if (!c) { gunluk(); return bos("loading"); }
      return h("div.page", {}, h("div.bar", {}, arama("gq", "search", gunluk)), h("div.scroll.log", {}, c.list.map(function (x) { return h("div", {}, h("time", {}, zaman(x.at)), h("b", {}, x.by), h("span", {}, LANG.en["a_" + x.a] ? T("a_" + x.a) : T(x.a)), h("b", {}, x.to), h("small", {}, x.x)); }), !c.list.length && bos("no_logs")));
    },
    settings: function () {
      return h("div.cols", {}, kart("language", h("div.grid3", {}, Object.keys(LANG).map(function (l) { return btn("", function () { lang = l; ls("lang", l); document.documentElement.lang = l; ce("lang", { lang: l }); nav(); ciz(); }, { raw: LANG[l]._name, on: l === lang }); }))), kart("appearance", [satir(T("accent"), "", h("div.sw4", {}, ["#c9a65a", "#b9c0c8", "#b5524a", "#5f9e78", "#5d86b8", "#a37fc0"].map(function (c) { return h("button", { title: c, style: "background:" + c, cls: (ls("accent") || "#c9a65a") === c ? "on" : "", on: { click: function () { ls("accent", c); gorunum(); ciz(); } } }); }))), satir(T("size"), "", kaydir(0.8, 1.1, 0.05, Math.min(1.1, +(ls("size") || 1)), function (v) { return Math.round(v * 100) + "%"; }, function (v) { ls("size", v); gorunum(); })), satir(T("opacity"), "", kaydir(0.6, 1, 0.05, +(ls("op") || 0.95), function (v) { return Math.round(v * 100) + "%"; }, function (v) { ls("op", v); gorunum(); }))]));
    }
  };
  var SAYFA = [["home"], ["players", "view"], ["reports", "reports"], ["self", "noclip"], ["teleport", "teleport"], ["world", "world"], ["spawn", "spawn"], ["items", "items"], ["spells", "spells"], ["server", "announce"], ["bans", "bans"], ["staff", "staff"], ["logs", "logs"], ["settings"]];
  function gor(id) { var s = SAYFA.filter(function (x) { return x[0] === id; })[0]; return !!s && can(s[1]); }

  function ozellik(p) {
    var o = [can("fun") && satir(T("form"), "", acilir([""].concat(I.lists.forms), p.form, function (v) { yap("form", { value: v }, p.id); })), can("fun") && satir(T("skin"), "", acilir([""].concat(I.lists.skins), p.skin, function (v) { yap("skin", { value: v }, p.id); })), can("fun") && satir(T("scale"), "", kaydir(0.3, 3, 0.1, p.scale || 1, function (v) { return v.toFixed(1) + "x"; }, function (v) { yap("scale", { value: v }, p.id); })),
      can("stats") && satir(T("house"), "", acilir(["Gryffindor", "Hufflepuff", "Ravenclaw", "Slytherin"], p.house, function (v) { yap("house", { value: v }, p.id); })), can("stats") && satir(T("damage"), "", kaydir(0, 10, 0.5, p.damage == null ? 1 : p.damage, function (v) { return v.toFixed(1) + "x"; }, function (v) { yap("damage", { value: v }, p.id); })), can("stats") && satir(T("broom"), "", kaydir(0.25, 3, 0.25, p.broom || 1, function (v) { return v + "x"; }, function (v) { yap("broom", { value: v }, p.id); })), can("stats") && satir(T("maxhp"), T("maxhp_d"), btn("change", function () { sor(T("maxhp"), p.name, [["value", "sayi", p.max || 0]], function (v) { yap("maxhp", v, p.id); }); }))].filter(Boolean);
    return o.length ? kart("attributes", o) : null;
  }
  function kayitlar(k, l, sil) { return l.length ? l.slice().reverse().map(function (x) { return h("div.row", {}, h("div", {}, h("b.tx", {}, x.reason), h("small", {}, x.by + ", " + zaman(x.at))), h("button.ib", { title: T("delete"), on: { click: function () { yap(sil, { id: x.id }, sel).then(detay); } } }, ik("x"))); }) : bos(k); }
  function oyuncu() {
    var p = sel && oy(sel); if (!p) return h("div.detail", {}, bos("pick_player"));
    var tabs = ["actions", "attributes", "record"].filter(function (t) { return t !== "attributes" || can("fun") || can("stats"); }), ic;
    if (detTab === "attributes") ic = [ozellik(p), can("bring") && kart("send_to", cache.locs ? h("div.btns", {}, cache.locs.list.map(function (x) { return btn("", function () { yap("sendloc", { id: x.id }, p.id); }, { raw: x.name }); }), !cache.locs.list.length && bos("no_places")) : (can("teleport") && yukle("locs"), bos("loading")))];
    else if (detTab === "record") ic = det ? [kart("info", h("dl.keys", {}, [["account", det.acc || "-"], ["nick", p.nick], ["area", det.area || "-"], ["first_seen", det.first ? zaman(det.first) : "-"], det.mute && ["t_muted", det.mute.reason + " (" + det.mute.by + (det.mute.until ? ", " + T("until", { t: zaman(det.mute.until) }) : "") + ")"], det.jail && ["t_jailed", det.jail.reason + " (" + det.jail.by + ", " + T("until", { t: zaman(det.jail.until) }) + ")"]].filter(Boolean).map(function (x) { return [h("dt", {}, T(x[0])), h("dd", {}, x[1])]; }))), kart("warnings", kayitlar("no_warnings", det.warns, "unwarn")), can("notes") && kart("notes", [btn("add_note", function () { sor(T("add_note"), p.name, [["text", "uzun"]], function (v) { yap("note", v, p.id).then(detay); }); }), kayitlar("no_notes", det.notes, "unnote")])] : bos("loading");
    else ic = ["move", "care", "order", "power"].map(function (g) { var b = PA.filter(function (a) { return a[2] === g && can(a[1]); }).map(function (a) { var ac = a[4] && p[a[4]]; return btn(ac && LANG.en["un" + a[0]] ? "un" + a[0] : a[0], function () { calistir(a, p); }, { cls: a[5], on: ac, off: p.id === S.me.id && /^(goto|bring|spectate|kick|ban)$/.test(a[0]) }); }); return b.length ? kart("g_" + g, h("div.grid4", {}, b)) : null; });
    return h("div.detail", {}, h("header", {}, p.house && p.house !== "Unaffiliated" && h("i.crest", { cls: p.house }, p.house[0]), h("div", {}, h("h2", { lang: "en" }, p.name), h("small", {}, "#" + p.id + (p.role ? ", " + rolAd(p.role) : "") + (p.level ? ", " + T("level", { n: p.level }) : "") + (p.warns ? ", " + T("n_warns", { n: p.warns }) : "")), canBar(p)), h("div.tags", {}, rozet(p))), h("nav.tabs", {}, tabs.map(function (t) { return h("button", { cls: t === detTab ? "on" : "", on: { click: function () { detTab = t; ciz(); if (t === "record") detay(); } } }, T(t)); })), h("div.scroll", {}, ic));
  }
  function sec(id) { sel = id; det = null; git("players"); detay(); }
  function duyuruForm() {
    var o = cache.du || (cache.du = { text: "", tone: "info", sign: true }), t = h("textarea", { id: "q_du", maxLength: 300, placeholder: T("f_text"), value: o.text, on: { input: function () { o.text = t.value; n.textContent = t.value.length + " / 300"; g.disabled = !t.value.trim(); } } }), n = h("small", {}, o.text.length + " / 300");
    var g = btn("announce", function () { yap("announce", { text: o.text, tone: o.tone, sign: o.sign }).then(function (r) { if (r) { o.text = ""; ciz(); } }); }, { cls: "pri", off: !o.text.trim() });
    return [h("p.d", {}, T("announce_d")), t, secenek(["info", "warn"], o.tone, function (v) { o.tone = v; ciz(); }, function (x) { return T("tone_" + x); }), anahtar("sign", "sign_d", o.sign, function (v) { o.sign = v; ciz(); }), h("div.send", {}, n, g)];
  }
  function duyuru() { sor(T("announce"), T("announce_d"), [["text", "uzun"]], function (v) { v.sign = true; yap("announce", v); }); }
  function yukle(k) { if (cache["_" + k]) return; cache["_" + k] = 1; act(k).then(function (r) { cache["_" + k] = 0; cache[k] = r || { list: [], recent: [], roles: [], beasts: [], npcs: [] }; if (!mesgul()) ciz(); }); }
  var esyaNo = 0, esyaIs = false;
  function esya(devam) { // asagi indikce sonraki 80 esya eklenir
    var o = cache.it || {}, c = cache.items; if (devam && (esyaIs || !c || c.list.length >= c.total)) return; var no = ++esyaNo; esyaIs = true;
    act("items", { q: cache.iq || "", kind: o.kind, type: o.type, from: devam ? c.list.length : 0 }).then(function (r) {
      if (no !== esyaNo) return; esyaIs = false; if (!r) { if (!c) { cache.items = { list: [], total: 0 }; ciz(); } return; }
      if (!devam) { cache.items = r; if (page === "items") { ciz(true); } return; }
      c.list = c.list.concat(r.list); var g = document.querySelector(".items"); if (g) r.list.forEach(function (x) { g.appendChild(esyaKutu(x)); });
    });
  }
  function turAd(x) { return LANG.en["sl_" + x] ? T("sl_" + x) : x; }
  function esyaKutu(x) { var yedek = function () { return h("i.ph", {}, ik(IK[x.kind] ? x.kind : "item")); }; return h("button.item", { title: x.id, cls: x.q ? "q_" + x.q : "", on: { click: function () { var o = cache.it; var k = oy(o.to), n = o.count; act("give", { id: x.id, count: n }, o.to).then(function (r) { if (r) bildir((k ? k.name : "#" + o.to) + ": " + n + "x " + x.name, "ok"); }); } } }, h("i.kut", {}, resim(x.icon, yedek)), h("span", {}, x.q ? turAd(x.type) + " " + x.no : x.name, h("small", {}, x.q ? (LANG.en["q_" + x.q] ? T("q_" + x.q) : guzel(x.q)) : x.type))); }
  function gunluk() { act("logs", { q: cache.gq || "" }).then(function (r) { cache.logs = r || { list: [] }; ciz(); }); }
  var gec = null;
  function arama(k, yer, f) { var e = h("input.q", { id: "q_" + k, placeholder: T(yer), value: cache[k] || "", on: { input: function () { cache[k] = e.value; clearTimeout(gec); gec = setTimeout(f || ciz, f ? 250 : 60); } } }); return h("label.srch", {}, ik("find"), e); }
  function kopya(t) { var e = h("textarea", { value: t }); document.body.appendChild(e); e.select(); try { document.execCommand("copy"); bildir(T("copied"), "ok"); } catch (_) {} e.remove(); }

  // ---- cizim ----
  var navImza = "";
  function nav() {
    var m = ben(), im = JSON.stringify([page, lang, I.perms, I.role, I.icons, S && S.reports, m.name, m.house]); if (im === navImza) return; navImza = im;
    var n = $("nav"), kay = n.scrollTop; n.textContent = ""; $("who").textContent = rolAd(I.role); $("gq").placeholder = T("search_all"); $("ad").textContent = m.name || "Admin"; $("arma").textContent = (m.name || "A")[0]; $("arma").className = m.house || "";
    var bas = { players: "nav_people", self: "nav_tools", server: "nav_manage" }, bek = "";
    SAYFA.forEach(function (s) { if (bas[s[0]]) bek = bas[s[0]]; if (!can(s[1])) return; if (bek) { n.appendChild(h("h4", {}, T(bek))); bek = ""; } n.appendChild(h("button", { cls: s[0] === page ? "on" : "", on: { click: function () { git(s[0]); } } }, resim(NR[s[0]], function () { return ik(s[0]); }), h("span", {}, T("n_" + s[0])), s[0] === "reports" && S && S.reports > 0 && h("em", {}, S.reports))); });
    n.scrollTop = kay;
  }
  function git(p) { kapatPop(); page = p; ls("page", p); ["reports", "bans", "staff", "logs", "locs"].forEach(function (k) { delete cache[k]; }); nav(); ciz(true); }
  function ciz(bastan) { // kaydirma yeri ve odak korunur
    if (!S) return; var m = $("main"), o = document.activeElement && document.activeElement.id, ss = [].map.call(m.querySelectorAll(".scroll,.page,.cols"), function (e) { return e.scrollTop; }), uc = o && /^q_/.test(o) ? document.activeElement.selectionStart : null;
    $("title").textContent = T("n_" + page); m.textContent = ""; m.appendChild(P[page]());
    if (!bastan) [].forEach.call(m.querySelectorAll(".scroll,.page,.cols"), function (e, i) { if (ss[i]) e.scrollTop = ss[i]; });
    if (uc != null && $(o)) { $(o).focus(); $(o).setSelectionRange(uc, uc); }
  }
  function gorunum() { var s = document.documentElement.style; s.setProperty("--accent", ls("accent") || "#c9a65a"); s.setProperty("--size", Math.min(1.1, +(ls("size") || 1))); s.setProperty("--op", ls("op") || 0.95); }

  // ---- genel arama: oyuncu, sayfa ve islem ----
  function sonuc() {
    var q = $("gq").value.trim().toLowerCase(), k = $("gr"); k.textContent = ""; k.hidden = !q; if (!q || !S) return; var l = [];
    SAYFA.forEach(function (s) { if (can(s[1])) l.push([T("n_" + s[0]), T("page"), function () { git(s[0]); }]); });
    S.players.forEach(function (p) { l.push([p.name + " #" + p.id, T("player"), function () { sec(p.id); }]); });
    if (sel && oy(sel)) PA.forEach(function (a) { if (can(a[1])) l.push([T(a[0]), oy(sel).name, function () { calistir(a, oy(sel)); }]); });
    var m = ben(); [["noclip", "noclip", function () { yap("noclip", {}); }], ["god", "god", function () { yap("god", { on: !m.god }, m.id); }], ["hide", "invisible", function () { yap("hide", { on: !m.hidden }, m.id); }], ["heal_self", "heal", function () { yap("heal", {}, m.id); }], ["announce", "announce", duyuru]].forEach(function (x) { if (can(x[1])) l.push([T(x[0]), T("n_self"), x[2]]); });
    if (can("world")) I.lists.weathers.forEach(function (w) { l.push([havaAd(w), T("weather"), function () { yap("world", { key: "weather", value: w }); }]); });
    l.filter(function (x) { return (x[0] + " " + x[1]).toLowerCase().indexOf(q) >= 0; }).sort(function (a, b) { return (b[0].toLowerCase().indexOf(q) === 0) - (a[0].toLowerCase().indexOf(q) === 0); }).slice(0, 8).forEach(function (x, i) { k.appendChild(h("button", { cls: i ? "" : "on", on: { mousedown: function (e) { e.preventDefault(); $("gq").value = ""; k.hidden = true; $("gq").blur(); x[2](); } } }, h("b", {}, x[0]), h("small", {}, x[1]))); });
    if (!k.children.length) k.appendChild(bos("no_result"));
  }
  $("gq").addEventListener("input", sonuc); $("gq").addEventListener("blur", function () { $("gr").hidden = true; });
  $("gq").addEventListener("keydown", function (e) { var k = $("gr"), b = [].slice.call(k.querySelectorAll("button")), i = b.findIndex(function (x) { return x.className === "on"; }); if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!b.length) return; b[i].className = ""; b[(i + (e.key === "ArrowDown" ? 1 : -1) + b.length) % b.length].className = "on"; } else if (e.key === "Enter" && b[i]) b[i].dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })), tutulan = false; });

  function kapat() { if (!acik) return; acik = false; clearInterval(poll); kapatModal(); kapatPop(); $("app").classList.remove("on"); if (document.activeElement) document.activeElement.blur(); ce("close"); }
  $("close").appendChild(ik("x")); $("close").onclick = kapat; $("fi").appendChild(ik("find"));
  document.addEventListener("keydown", function (e) {
    if (!acik) return; var pop = document.querySelector(".pop"); if (pop) { if (e.key === "Escape") { e.preventDefault(); kapatPop(); return; } if (pop.tus(e)) return; }
    var yaz = /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName) && document.activeElement.type !== "range";
    if (e.key.toLowerCase() === I.keys.menu) { e.preventDefault(); kapat(); }
    else if (e.key === "Escape") { e.preventDefault(); if (document.querySelector(".modal")) kapatModal(); else if (yaz) document.activeElement.blur(); else kapat(); }
    else if ((e.key === "/" && !yaz) || (e.key.toLowerCase() === "k" && e.ctrlKey)) { e.preventDefault(); $("gq").focus(); }
  });
  window.addEventListener("init", function (e) { I = e.detail; I.lists = I.lists || {}; if (!LANG[lang]) lang = LANG[I.lang] ? I.lang : "en"; document.documentElement.lang = lang; gorunum(); if (!gor(page)) page = "home"; nav(); });
  window.addEventListener("res", function (e) { var r = e.detail; if (wait[r.seq]) wait[r.seq](r); });
  window.addEventListener("open", function () { acik = true; $("app").classList.add("on"); tutulan = false; cache = { sp: cache.sp, it: cache.it, bu: cache.bu, du: cache.du }; tazele(); if (sel) detay(); clearInterval(poll); poll = setInterval(function () { if (acik) { tazele(true); if (page === "reports") yukle("reports"); } }, 2000); });
  var sp = ls("page"); if (sp && P[sp]) page = sp;
  gorunum(); ce("ready");
})();
