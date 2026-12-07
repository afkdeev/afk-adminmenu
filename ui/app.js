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
    for (var k in a || {}) { if (k === "on") for (var n in a.on) e.addEventListener(n, a.on[n]); else if (k === "cls") { if (a.cls) e.className += " " + a.cls; } else if (k in e && k !== "list") e[k] = a[k]; else e.setAttribute(k, a[k]); }
    for (var i = 2; i < arguments.length; i++) ekle(e, arguments[i]); return e;
  }
  function ekle(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(function (x) { ekle(e, x); }); else e.appendChild(c.nodeType ? c : document.createTextNode(String(c))); }
  var IK = {
    home: "M4 11l8-7 8 7v9H4zM10 20v-6h4v6", players: "M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 4.5a3.5 3.5 0 010 6.5M18 14.5c2 .8 3.5 2.600 3.500 5.500", reports: "M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5",
    self: "M12 3l2.500 6.500L21 12l-6.500 2.500L12 21l-2.500-6.500L3 12l6.500-2.500z", teleport: "M12 21s7-6.500 7-11.500A7 7 0 005 9.500C5 14.500 12 21 12 21zM12 12a2.500 2.500 0 100-5 2.500 2.500 0 000 5z", world: "M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
    spawn: "M12 20c-4 0-6-2-6-4.500S9 11 12 11s6 2 6 4.500-2 4.500-6 4.500zM5 11.500a1.800 2.200 0 100-4.400 1.800 2.200 0 000 4.400zM19 11.500a1.800 2.200 0 100-4.400 1.800 2.200 0 000 4.400zM9.500 8a1.800 2.200 0 100-4.400 1.800 2.200 0 000 4.400zM14.500 8a1.800 2.200 0 100-4.400 1.800 2.200 0 000 4.400z", items: "M4 9h16v11H4zM4 9l2-5h12l2 5M12 4v5M9.500 13h5",
    server: "M4 4h16v6H4zM4 14h16v6H4zM7.500 7h.01M7.500 17h.01M11 7h6M11 17h6", bans: "M12 21a9 9 0 100-18 9 9 0 000 18zM5.700 5.700l12.600 12.600", staff: "M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM9 12l2 2 4-4", logs: "M6 3h9l4 4v14H6zM9 10h7M9 14h7M9 18h4", settings: "M4 7h9M17 7h3M15 9.500v-5M4 17h3M11 17h9M9 19.500v-5", x: "M6 6l12 12M18 6L6 18", find: "M10.500 17a6.500 6.500 0 100-13 6.500 6.500 0 000 13zM15.500 15.500L21 21"
  };
  function ik(n) { var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS(s.namespaceURI, "path"); s.setAttribute("viewBox", "0 0 24 24"); p.setAttribute("d", IK[n]); s.appendChild(p); return s; }

  // ---- sunucu ----
  function ce(n, d) { try { callEvent(n, JSON.stringify(d || {})); } catch (_) {} }
  function bekle(id, sessiz) { return new Promise(function (ok) { var z = setTimeout(function () { if (wait[id]) wait[id]({ ok: false, k: "e_timeout" }); }, 15000); wait[id] = function (r) { clearTimeout(z); delete wait[id]; if (!r.ok) { if (!sessiz) bildir(T(r.k) + (r.text ? " " + r.text : ""), "bad"); ok(null); } else ok(r.data || {}); }; }); }
  function act(a, v, t, sessiz) { var id = seq++, b = bekle(id, sessiz); ce("act", { seq: id, a: a, v: v || {}, t: t }); return b; }
  function yap(a, v, t) { return act(a, v, t).then(function (r) { if (r) { bildir(T("done"), "ok"); tazele(); } return r; }); }
  function tazele() { return act("snap", {}, undefined, true).then(function (r) { if (!r) return; S = r; nav(); if (sel && !oy(sel)) { sel = det = null; } if (!mesgul()) ciz(); }); }
  function mesgul() { var e = document.activeElement; return !!document.querySelector(".modal") || tutulan || (e && $("main").contains(e) && /INPUT|TEXTAREA|SELECT/.test(e.tagName)); }
  var tutulan = false; document.addEventListener("mousedown", function () { tutulan = true; }); document.addEventListener("mouseup", function () { setTimeout(function () { tutulan = false; }, 60); });
  function oy(id) { return S && S.players.filter(function (p) { return p.id === id; })[0]; }
  function ben() { return (S && oy(S.me.id)) || {}; }
  function bildir(m, tone) { var e = h("div.note", { cls: tone }, m); $("notes").appendChild(e); setTimeout(function () { e.remove(); }, 3200); }

  // ---- parcalar ----
  function btn(k, f, o) { o = o || {}; if (o.perm && !can(o.perm)) return null; return h("button.btn", { cls: (o.cls || "") + (o.on ? " on" : ""), disabled: !!o.off, on: { click: f } }, o.raw || T(k)); }
  function kart(k, ic, o) { return h("section.card", { cls: o && o.cls }, k && h("h3", {}, T(k), o && o.ek), ic); }
  function satir(k, d, ic) { return h("div.row", {}, h("div", {}, h("b", {}, k), d && h("small", {}, d)), ic); }
  function anahtar(k, d, v, f, perm) { if (perm && !can(perm)) return null; return h("div.row.tg", { cls: v ? "on" : "", role: "switch", tabIndex: 0, "aria-checked": v ? "true" : "false", on: { click: function () { f(!v); }, keydown: function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); f(!v); } } } }, h("div", {}, h("b", {}, T(k)), d && h("small", {}, T(d))), h("i.sw")); }
  function secenek(l, v, f, ad) { return h("div.seg", {}, l.map(function (x) { return h("button", { cls: x === v ? "on" : "", on: { click: function () { f(x); } } }, ad ? ad(x) : guzel(x)); })); }
  function kaydir(min, max, st, v, yazi, f) { var o = h("output", {}, yazi(v)), r = h("input", { type: "range", min: min, max: max, step: st, on: { input: function () { o.textContent = yazi(+r.value); }, change: function () { f(+r.value); r.blur(); } } }); r.value = v; return h("div.sl", {}, r, o); }
  function acilir(l, v, f, ad) { var s = h("select", { on: { change: function () { f(s.value); s.blur(); } } }, l.map(function (x) { return h("option", { value: x }, x === "" ? T("none") : ad ? ad(x) : guzel(x)); })); s.value = v == null ? "" : v; return s; }
  function bos(k) { return h("div.empty", {}, T(k)); }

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
    ["god", "god", "power", function (p) { yap("god", { on: !p.god }, p.id); }, "god"], ["hide", "invisible", "power", function (p) { yap("hide", { on: !p.hidden }, p.id); }, "hidden"],
    ["slap", "fun", "power"], ["ragdoll", "fun", "power"]
  ];
  function calistir(a, p) { if (a[3]) a[3](p); else { yap(a[0], {}, p.id); if (a[0] === "goto") return; } }
  function detay() { if (!sel) return; var id = sel; act("detail", {}, id, true).then(function (d) { if (sel === id) { det = d; if (!mesgul()) ciz(); } }); }
  function rozet(p) { return ["dead", "noclip", "god", "hidden", "frozen", "muted", "jailed"].filter(function (k) { return p[k]; }).map(function (k) { return h("em.tag", { cls: k }, T("t_" + k)); }); }
  function canBar(p) { return p.max ? h("div.hp", { title: p.hp + " / " + p.max }, h("i", { style: "width:" + Math.max(0, Math.min(100, p.hp / p.max * 100)) + "%" })) : h("div.hp"); }

  var HANE = ["Gryffindor", "Hufflepuff", "Ravenclaw", "Slytherin"];
  var P = {
    home: function () {
      var w = S.world, m = ben(), st = S.players.filter(function (p) { return p.role; });
      return h("div.page", {},
        h("div.stats", {}, [["online", S.players.length, "players"], ["staff_online", st.length, null], ["open_reports", S.reports, "reports"], ["uptime", Math.floor(S.uptime / 3600) + T("u_h") + " " + Math.floor(S.uptime / 60) % 60 + T("u_m"), null], ["time", saat(w.time), "world"]].map(function (x) { return h("div.stat", { cls: x[2] && gor(x[2]) ? "go" : "", on: { click: function () { if (x[2] && gor(x[2])) git(x[2]); } } }, h("b", {}, x[1]), h("span", {}, T(x[0]))); })),
        h("div.cols", {},
          kart("quick", [anahtar("noclip", "noclip_d", m.noclip, function (v) { yap("noclip", { on: v }); }, "noclip"), anahtar("god", "god_d", m.god, function (v) { yap("god", { on: v }, m.id); }, "god"), anahtar("hide", "hide_d", m.hidden, function (v) { yap("hide", { on: v }, m.id); }, "invisible"), anahtar("esp", "esp_d", S.me.esp, function (v) { yap("esp", { on: v }); }, "esp"),
            h("div.btns", {}, btn("heal_self", function () { yap("heal", {}, m.id); }, { perm: "heal" }), btn("back", function () { yap("back"); }, { perm: "teleport" }), btn("announce", duyuru, { perm: "announce" }), S.me.spec != null && btn("unspectate", function () { yap("unspectate"); }, { cls: "pri" }))]),
          kart("nearby", S.players.filter(function (p) { return p.id !== S.me.id; }).sort(function (a, b) { return a.dist - b.dist; }).slice(0, 8).map(function (p) { return h("div.mini", { on: { click: function () { sec(p.id); } } }, h("b", {}, p.name), rozet(p), h("small", {}, p.dist + " m")); }).concat(S.players.length < 2 ? bos("no_players") : []))));
    },
    players: function () {
      var q = (cache.pq || "").toLowerCase(), l = S.players.filter(function (p) { return !q || (p.name + " " + p.nick + " " + p.id).toLowerCase().indexOf(q) >= 0; });
      return h("div.split", {}, h("div.list", {}, arama("pq", "search_player"), h("div.scroll", {}, l.map(function (p) { return h("div.pl", { cls: p.id === sel ? "on" : "", on: { click: function () { sec(p.id); } } }, h("span.no", {}, p.id), h("div", {}, h("b", {}, p.name), h("small", {}, (p.role ? rolAd(p.role) + ", " : "") + p.ping + " ms, " + p.dist + " m"), canBar(p)), h("div.tags", {}, rozet(p))); }), !l.length && bos("no_players"))), oyuncu());
    },
    reports: function () {
      var l = cache.reports; if (!l) { yukle("reports"); return bos("loading"); }
      return h("div.page", {}, l.list.length ? l.list.map(function (x) { return h("section.card.rep", { cls: x.state }, h("div.top", {}, h("b", {}, x.name), h("em.tag", { cls: x.state }, T("r_" + x.state)), h("small", {}, zaman(x.at) + (x.by ? ", " + x.by : ""))), h("p", {}, x.text), x.state !== "closed" && h("div.btns", {}, x.state === "open" && btn("claim", function () { yap("claim", { id: x.id }).then(function () { yukle("reports"); }); }, { cls: "pri" }), x.pid > 0 && btn("goto", function () { yap("goto", {}, x.pid); }, { perm: "goto" }), x.pid > 0 && btn("bring", function () { yap("bring", {}, x.pid); }, { perm: "bring" }), x.pid > 0 && btn("reply", function () { sor(T("reply"), x.name, [["text", "uzun"]], function (v) { v.id = x.id; yap("reply", v); }); }), btn("close_report", function () { yap("close", { id: x.id }).then(function () { yukle("reports"); }); }))); }) : bos("no_reports"));
    },
    self: function () {
      var m = ben(), n = S.nc;
      return h("div.cols", {}, kart("powers", [anahtar("noclip", "noclip_d", m.noclip, function (v) { yap("noclip", { on: v }); }, "noclip"), anahtar("god", "god_d", m.god, function (v) { yap("god", { on: v }, m.id); }, "god"), anahtar("hide", "hide_d", m.hidden, function (v) { yap("hide", { on: v }, m.id); }, "invisible"), anahtar("esp", "esp_d", S.me.esp, function (v) { yap("esp", { on: v }); }, "esp"), h("div.btns", {}, btn("heal_self", function () { yap("heal", {}, m.id); }, { perm: "heal" }), btn("look", function () { yap("look", {}, m.id); }, { perm: "heal" }))]),
        h("div", {}, kart("nc_keys", h("dl.keys", {}, [["W A S D", "k_move"], ["Space / Ctrl", "k_updown"], ["Shift / Alt", "k_fast"], ["k_wheel", "k_speed"], [(I.keys.noclip || "").toUpperCase(), "k_toggle"]].map(function (x) { return [h("dt", {}, T(x[0])), h("dd", {}, T(x[1]))]; }))),
          can("server") && kart("nc_set", [satir(T("nc_effect"), T("nc_effect_d"), acilir(["", "Disillusionment", "InvisibilityPotion", "InvisibilityCharacter", "Outline", "Glow"], n.effect, function (v) { yap("ncset", { effect: v }); })), anahtar("nc_hide", "nc_hide_d", n.hide, function (v) { yap("ncset", { hide: v }); }), anahtar("nc_land", "nc_land_d", n.land, function (v) { yap("ncset", { land: v }); })])),
        ozellik(m));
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
      return h("div.cols", {}, h("div", {}, kart("weather", h("div.grid3", {}, I.lists.weathers.map(function (x) { return btn("", function () { set("weather")(x); }, { raw: T("wt_" + x) === "wt_" + x ? guzel(x) : T("wt_" + x), on: x === w.weather }); }))),
        kart("time", [kaydir(0, 1439, 5, w.time, saat, set("time")), h("div.btns", {}, [["dawn", 360], ["noon", 720], ["dusk", 1140], ["night", 0]].map(function (x) { return btn(x[0], function () { set("time")(x[1]); }); })), satir(T("time_speed"), T("time_speed_d"), kaydir(0, 10, 0.1, Math.min(10, w.timeScale), function (v) { return v === 0 ? T("stopped") : v.toFixed(1) + "x"; }, set("timeScale")))]),
        kart("season", secenek([0, 1, 2, 3], w.season, set("season"), function (x) { return T("s_" + x); }))),
        h("div", {}, kart("castle", [satir(T("decor"), "", acilir(["game", "none", "halloween", "christmas"], w.decor, set("decor"), durum3)), satir(T("meal"), "", acilir(["game", "none", "prep", "breakfast", "lunch", "dinner", "dessert"], w.meal, set("meal"), durum3)), satir(T("banners"), "", acilir(["game", "none"].concat(HANE), w.banners, set("banners"), function (x) { return HANE.indexOf(x) < 0 ? durum3(x) : x; })), satir(T("duel_table"), "", acilir(["game", "long", "short"], w.table, set("table"), durum3)), satir(T("office"), "", acilir(["game", "open", "closed"], w.office, set("office"), durum3)), HANE.map(function (x) { return satir(T("common_room", { house: x }), "", acilir(["game", "open", "closed"], w["room" + x], set("room" + x), durum3)); }), anahtar("collision", "collision_d", w.collision, set("collision"))]),
          kart("points", HANE.map(function (x) { return h("div.row", {}, h("div", {}, h("b", {}, x), h("small", {}, S.points[x] == null ? "-" : S.points[x])), h("div.btns", {}, [-10, -1, 1, 10].map(function (n) { return btn("", function () { yap("points", { house: x, value: n }); }, { raw: (n > 0 ? "+" : "") + n }); }))); }))));
    },
    spawn: function () {
      var c = cache.species, o = cache.sp || (cache.sp = { kind: "beast", count: 1, scale: 1, friendly: false }); if (!c) { yukle("species"); return bos("loading"); }
      return h("div.page", {}, kart("", [h("div.bar", {}, secenek(["beast", "npc"], o.kind, function (v) { o.kind = v; ciz(); }, function (x) { return T("k_" + x); }), satir(T("f_count"), "", kaydir(1, 10, 1, o.count, String, function (v) { o.count = v; })), o.kind === "beast" ? satir(T("scale"), "", kaydir(0.3, 3, 0.1, o.scale, function (v) { return v.toFixed(1) + "x"; }, function (v) { o.scale = v; })) : anahtar("friendly", "", o.friendly, function (v) { o.friendly = v; ciz(); })), h("div.grid4", {}, (o.kind === "beast" ? c.beasts : c.npcs).map(function (x) { return btn("", function () { yap("spawn", { kind: o.kind, id: x, count: o.count, scale: o.scale, friendly: o.friendly }); }, { raw: guzel(x) }); }))]),
        kart("", satir(T("spawned", { n: S.spawned }), T("spawned_d"), btn("clean", function () { yap("clean"); }, { cls: "bad", off: !S.spawned }))));
    },
    items: function () {
      var c = cache.items, o = cache.it || (cache.it = { to: S.me.id, count: 1 }); if (!c) { esya(); return bos("loading"); } if (!oy(o.to)) o.to = S.me.id;
      var n = h("input.num", { type: "number", min: 1, value: o.count, on: { input: function () { o.count = +n.value || 1; } } });
      return h("div.page", {}, h("div.bar", {}, arama("iq", "search_item", esya), h("label.in", {}, T("f_to"), acilir(S.players.map(function (p) { return String(p.id); }), String(o.to), function (v) { o.to = +v; }, function (x) { return oy(+x).name; })), h("label.in", {}, T("f_count"), n)), h("small.cnt", {}, T("found", { n: c.total, m: c.list.length })), h("div.scroll.grid4", {}, c.list.map(function (x) { return h("button.item", { title: x.id, on: { click: function () { yap("give", { id: x.id, count: o.count }, o.to); } } }, x.icon && h("img", { src: x.icon, alt: "", on: { error: function () { this.remove(); } } }), h("span", {}, x.name)); })), !c.list.length && bos("no_items"));
    },
    server: function () {
      return h("div.cols", {}, kart("announce", [h("p.d", {}, T("announce_d")), btn("announce", duyuru, { cls: "pri", perm: "announce" })]), can("server") && kart("everyone", [anahtar("lock", "lock_d", S.locked, function (v) { yap("lock", { on: v }); }), h("div.btns", {}, btn("heal_all", function () { yap("healall"); }), btn("bring_all", function () { sor(T("bring_all"), T("bring_all_d"), [], function () { yap("bringall"); }); }), btn("kick_all", function () { sor(T("kick_all"), T("kick_all_d"), [["reason", "yazi"]], function (v) { yap("kickall", v); }, true); }, { cls: "bad" }))]));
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
      return h("div.cols", {}, kart("language", h("div.grid3", {}, Object.keys(LANG).map(function (l) { return btn("", function () { lang = l; ls("lang", l); document.documentElement.lang = l; ce("lang", { lang: l }); nav(); ciz(); }, { raw: LANG[l]._name, on: l === lang }); }))), kart("appearance", [satir(T("accent"), "", h("div.sw4", {}, ["#c9a65a", "#b9c0c8", "#b5524a", "#5f9e78", "#5d86b8", "#a37fc0"].map(function (c) { return h("button", { title: c, style: "background:" + c, cls: (ls("accent") || "#c9a65a") === c ? "on" : "", on: { click: function () { ls("accent", c); gorunum(); ciz(); } } }); }))), satir(T("size"), "", kaydir(0.8, 1.15, 0.05, +(ls("size") || 1), function (v) { return Math.round(v * 100) + "%"; }, function (v) { ls("size", v); gorunum(); })), satir(T("opacity"), "", kaydir(0.6, 1, 0.05, +(ls("op") || 0.95), function (v) { return Math.round(v * 100) + "%"; }, function (v) { ls("op", v); gorunum(); }))]));
    }
  };
  var SAYFA = [["home"], ["players", "view"], ["reports", "reports"], ["self", "noclip"], ["teleport", "teleport"], ["world", "world"], ["spawn", "spawn"], ["items", "items"], ["server", "announce"], ["bans", "bans"], ["staff", "staff"], ["logs", "logs"], ["settings"]];
  function gor(id) { var s = SAYFA.filter(function (x) { return x[0] === id; })[0]; return !!s && can(s[1]); }

  function ozellik(p) {
    var o = [can("fun") && satir(T("form"), "", acilir([""].concat(I.lists.forms), "", function (v) { yap("form", { value: v }, p.id); })), can("fun") && satir(T("skin"), "", acilir([""].concat(I.lists.skins), "", function (v) { yap("skin", { value: v }, p.id); })), can("fun") && satir(T("scale"), "", kaydir(0.3, 3, 0.1, 1, function (v) { return v.toFixed(1) + "x"; }, function (v) { yap("scale", { value: v }, p.id); })),
      can("stats") && satir(T("house"), "", acilir(["Gryffindor", "Hufflepuff", "Ravenclaw", "Slytherin"], p.house, function (v) { yap("house", { value: v }, p.id); })), can("stats") && satir(T("damage"), "", kaydir(0, 10, 0.5, 1, function (v) { return v.toFixed(1) + "x"; }, function (v) { yap("damage", { value: v }, p.id); })), can("stats") && satir(T("broom"), "", kaydir(0.25, 3, 0.25, 1, function (v) { return v + "x"; }, function (v) { yap("broom", { value: v }, p.id); })), can("stats") && satir(T("maxhp"), T("maxhp_d"), btn("change", function () { sor(T("maxhp"), p.name, [["value", "sayi", p.max || 0]], function (v) { yap("maxhp", v, p.id); }); }))].filter(Boolean);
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
  function duyuru() { sor(T("announce"), T("announce_d"), [["text", "uzun"]], function (v) { yap("announce", v); }); }
  function yukle(k) { if (cache["_" + k]) return; cache["_" + k] = 1; act(k).then(function (r) { cache["_" + k] = 0; cache[k] = r || { list: [], recent: [], roles: [], beasts: [], npcs: [] }; if (!mesgul()) ciz(); }); }
  function esya() { act("items", { q: cache.iq || "" }).then(function (r) { cache.items = r || { list: [], total: 0 }; ciz(); }); }
  function gunluk() { act("logs", { q: cache.gq || "" }).then(function (r) { cache.logs = r || { list: [] }; ciz(); }); }
  var gec = null;
  function arama(k, yer, f) { var e = h("input.q", { id: "q_" + k, placeholder: T(yer), value: cache[k] || "", on: { input: function () { cache[k] = e.value; clearTimeout(gec); gec = setTimeout(f || ciz, f ? 250 : 60); } } }); return h("label.srch", {}, ik("find"), e); }
  function kopya(t) { var e = h("textarea", { value: t }); document.body.appendChild(e); e.select(); try { document.execCommand("copy"); bildir(T("copied"), "ok"); } catch (_) {} e.remove(); }

  // ---- cizim ----
  function nav() {
    var n = $("nav"); n.textContent = ""; $("who").textContent = rolAd(I.role); $("gq").placeholder = T("search_all");
    SAYFA.forEach(function (s) { if (!can(s[1])) return; n.appendChild(h("button", { cls: s[0] === page ? "on" : "", on: { click: function () { git(s[0]); } } }, ik(s[0]), h("span", {}, T("n_" + s[0])), s[0] === "reports" && S && S.reports > 0 && h("em", {}, S.reports))); });
  }
  function git(p) { page = p; ls("page", p); ["reports", "bans", "staff", "logs", "locs"].forEach(function (k) { delete cache[k]; }); nav(); ciz(true); }
  function ciz(bastan) { // kaydirma yeri ve odak korunur
    if (!S) return; var m = $("main"), o = document.activeElement && document.activeElement.id, ss = [].map.call(m.querySelectorAll(".scroll,.page,.cols"), function (e) { return e.scrollTop; }), uc = o && /^q_/.test(o) ? document.activeElement.selectionStart : null;
    $("title").textContent = T("n_" + page); m.textContent = ""; m.appendChild(P[page]());
    if (!bastan) [].forEach.call(m.querySelectorAll(".scroll,.page,.cols"), function (e, i) { if (ss[i]) e.scrollTop = ss[i]; });
    if (uc != null && $(o)) { $(o).focus(); $(o).setSelectionRange(uc, uc); }
  }
  function gorunum() { var s = document.documentElement.style; s.setProperty("--accent", ls("accent") || "#c9a65a"); s.setProperty("--size", ls("size") || 1); s.setProperty("--op", ls("op") || 0.95); }

  // ---- genel arama: oyuncu, sayfa ve islem ----
  function sonuc() {
    var q = $("gq").value.trim().toLowerCase(), k = $("gr"); k.textContent = ""; k.hidden = !q; if (!q || !S) return; var l = [];
    SAYFA.forEach(function (s) { if (can(s[1])) l.push([T("n_" + s[0]), T("page"), function () { git(s[0]); }]); });
    S.players.forEach(function (p) { l.push([p.name + " #" + p.id, T("player"), function () { sec(p.id); }]); });
    if (sel && oy(sel)) PA.forEach(function (a) { if (can(a[1])) l.push([T(a[0]), oy(sel).name, function () { calistir(a, oy(sel)); }]); });
    var m = ben(); [["noclip", "noclip", function () { yap("noclip", {}); }], ["god", "god", function () { yap("god", { on: !m.god }, m.id); }], ["hide", "invisible", function () { yap("hide", { on: !m.hidden }, m.id); }], ["heal_self", "heal", function () { yap("heal", {}, m.id); }], ["announce", "announce", duyuru]].forEach(function (x) { if (can(x[1])) l.push([T(x[0]), T("n_self"), x[2]]); });
    if (can("world")) I.lists.weathers.forEach(function (w) { l.push([T("wt_" + w), T("weather"), function () { yap("world", { key: "weather", value: w }); }]); });
    l.filter(function (x) { return (x[0] + " " + x[1]).toLowerCase().indexOf(q) >= 0; }).sort(function (a, b) { return (b[0].toLowerCase().indexOf(q) === 0) - (a[0].toLowerCase().indexOf(q) === 0); }).slice(0, 8).forEach(function (x, i) { k.appendChild(h("button", { cls: i ? "" : "on", on: { mousedown: function (e) { e.preventDefault(); $("gq").value = ""; k.hidden = true; $("gq").blur(); x[2](); } } }, h("b", {}, x[0]), h("small", {}, x[1]))); });
    if (!k.children.length) k.appendChild(bos("no_result"));
  }
  $("gq").addEventListener("input", sonuc); $("gq").addEventListener("blur", function () { $("gr").hidden = true; });
  $("gq").addEventListener("keydown", function (e) { var k = $("gr"), b = [].slice.call(k.querySelectorAll("button")), i = b.findIndex(function (x) { return x.className === "on"; }); if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!b.length) return; b[i].className = ""; b[(i + (e.key === "ArrowDown" ? 1 : -1) + b.length) % b.length].className = "on"; } else if (e.key === "Enter" && b[i]) b[i].dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })), tutulan = false; });

  function kapat() { if (!acik) return; acik = false; clearInterval(poll); kapatModal(); $("app").classList.remove("on"); if (document.activeElement) document.activeElement.blur(); ce("close"); }
  $("close").appendChild(ik("x")); $("close").onclick = kapat; $("fi").appendChild(ik("find"));
  document.addEventListener("keydown", function (e) {
    if (!acik) return; var yaz = /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName) && document.activeElement.type !== "range";
    if (e.key.toLowerCase() === I.keys.menu) { e.preventDefault(); kapat(); }
    else if (e.key === "Escape") { e.preventDefault(); if (document.querySelector(".modal")) kapatModal(); else if (yaz) document.activeElement.blur(); else kapat(); }
    else if ((e.key === "/" && !yaz) || (e.key.toLowerCase() === "k" && e.ctrlKey)) { e.preventDefault(); $("gq").focus(); }
  });
  window.addEventListener("init", function (e) { I = e.detail; I.lists = I.lists || {}; if (!LANG[lang]) lang = LANG[I.lang] ? I.lang : "en"; document.documentElement.lang = lang; gorunum(); if (!gor(page)) page = "home"; nav(); });
  window.addEventListener("res", function (e) { var r = e.detail; if (wait[r.seq]) wait[r.seq](r); });
  window.addEventListener("open", function () { acik = true; $("app").classList.add("on"); tutulan = false; cache = { sp: cache.sp, it: cache.it }; tazele(); if (sel) detay(); clearInterval(poll); poll = setInterval(function () { if (acik) { tazele(); if (page === "reports") yukle("reports"); } }, 2000); });
  var sp = ls("page"); if (sp && P[sp]) page = sp;
  gorunum(); ce("ready");
})();
