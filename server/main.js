// afk-adminmenu sunucu: yetki, tum islemler, ban/uyari/rapor kaydi. Istemciden gelen her istek burada yeniden denetlenir.
const fs = require("fs"), path = require("path");
const VARSAYILAN = require("./config.js");
const DATA = path.resolve(process.cwd(), "data"), F = (n) => path.join(DATA, n);
const AYAR = F("afk-adminmenu.json"), KAYIT = F("afk-adminmenu-state.json"), LOG = F("afk-adminmenu-log.jsonl");
const TAG = "[afk-adminmenu] ";

// ---- dosyalar ----
function oku(f) {
  if (!fs.existsSync(f)) return null;
  try { return JSON.parse(fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "")); }
  catch (e) { // bozuk dosyanin ustune yazip kayitlari kaybetme
    const y = f + ".broken-" + Date.now(); try { fs.copyFileSync(f, y); } catch (_) {}
    console.error(TAG + path.basename(f) + " is not valid JSON, copied to " + path.basename(y) + ": " + e.message); return null;
  }
}
function yaz(f, d) { try { fs.writeFileSync(f + ".tmp", JSON.stringify(d, null, 2)); fs.renameSync(f + ".tmp", f); } catch (e) { console.error(TAG + "write failed: " + e.message); } }
try { fs.mkdirSync(DATA, { recursive: true }); } catch (_) {}
const yeniKurulum = !fs.existsSync(AYAR), C = Object.assign({}, VARSAYILAN, oku(AYAR) || {});
for (const k of ["keys", "commands", "noclip", "jail"]) C[k] = Object.assign({}, VARSAYILAN[k], C[k]);
if (yeniKurulum) yaz(AYAR, C);
const D = Object.assign({ staff: {}, bans: [], warns: {}, notes: {}, recent: {}, mutes: {}, jails: {}, reports: [], seq: 1, locked: false }, oku(KAYIT) || {});
let kirli = null;
function hemenKaydet() { if (kirli) clearTimeout(kirli); kirli = null; yaz(KAYIT, D); }
function kaydet() { if (!kirli) kirli = setTimeout(hemenKaydet, 500); }

// ---- dil: atma/ban metinleri icin. Menu ve bildirimler oyuncunun kendi dilinde cevrilir ----
let DIL = {};
try { const t = fs.readFileSync(path.resolve(process.cwd(), "resources/afk-adminmenu/ui/lang", String(C.language).replace(/[^a-z]/gi, "") + ".js"), "utf8"); DIL = JSON.parse(t.slice(t.indexOf("= {") + 2, t.lastIndexOf("}") + 1)); } catch (e) { console.warn(TAG + "language file: " + e.message); }
const L = (k, p) => String(DIL[k] || k).replace(/\{(\w+)\}/g, (_, x) => (p && p[x] != null ? p[x] : ""));

// ---- istege bagli kopruler (hmp-*), yuklu degilse sessizce gecilir ----
const bagli = {};
function mod(n) { const b = bagli[n]; if (b && (b.m || Date.now() - b.an < 30000)) return b.m; let m = null; try { m = Imports.get(n) || null; } catch (_) {} bagli[n] = { m, an: Date.now() }; return m; }
const hata = (k, p) => Object.assign(new Error(k), { key: k, p });
const metin = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n || 200);
const sayi = (v, a, b, d) => { const n = Number(v); return v !== "" && v != null && Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };
const secim = (v, l) => { if (!l.includes(v)) throw hata("e_value"); return v; };
const dolu = (v, n) => { const m = metin(v, n); if (!m) throw hata("e_empty"); return m; };
const send = (p, n, d) => { try { p.emit("aam:" + n, JSON.stringify(d || {})); } catch (_) {} };
const hepsi = () => PlayerManager.getAll().filter((p) => p && p.connected !== false);
const bul = (id) => hepsi().find((p) => p.id === Number(id)) || null;
const hesap = (acc) => hepsi().find((p) => p.accountId === acc) || null;
const konum = (p) => { const k = p.position; return { x: k.x, y: k.y, z: k.z }; };
function karakter(p) { try { const c = mod("hmp-core").characters.active(p); return c ? c.name || [c.firstName, c.lastName].filter(Boolean).join(" ") : ""; } catch (_) { return ""; } }
const ad = (p) => karakter(p) || p.nickname || "#" + p.id;

// ---- oturum durumu (baglanti boyunca) ----
const O = new Map();
function ot(p) { let s = O.get(p.id); if (!s || (p.accountId && s.acc !== p.accountId)) { s = { acc: p.accountId, god: false, gizli: false, noclip: false, frozen: false, spec: null, geri: null, skin: null }; O.set(p.id, s); } return s; }

// ---- yetki ----
const seviye = (r) => (r && Object.hasOwn(C.roles, r) ? Number(C.roles[r].level) || 0 : 0);
const izinli = (r, k) => seviye(r) > 0 && (C.roles[r].perms.includes("*") || C.roles[r].perms.includes(k));
const UST = Object.keys(C.roles).sort((a, b) => seviye(b) - seviye(a))[0];
const kopru = new Map();
const kayitliRol = (acc) => (C.owners.includes(acc) ? UST : (D.staff[acc] || {}).role || null);
async function rol(p) {
  if (!p || !p.accountId) return null;
  let r = kayitliRol(p.accountId);
  const harita = Object.entries(C.hmpAdminBridge || {}), A = harita.length ? mod("hmp-admin") : null;
  if (A && seviye(r) < seviye(UST)) {
    let k = kopru.get(p.id);
    if (!k || k.acc !== p.accountId || Date.now() - k.an > 10000) {
      k = { acc: p.accountId, an: Date.now(), r: null };
      for (const [cap, hedef] of harita) { try { if (seviye(hedef) > seviye(k.r) && (await A.permissions.has(p, cap))) k.r = hedef; } catch (_) {} }
      kopru.set(p.id, k);
    }
    if (seviye(k.r) > seviye(r)) r = k.r;
  }
  return seviye(r) ? r : null;
}

// ---- kayit defteri ----
function logla(p, a, t, ek) {
  const s = { at: Date.now(), by: p ? ad(p) : "console", acc: p ? p.accountId : "", a, to: t || "", x: metin(ek, 300) };
  fs.appendFile(LOG, JSON.stringify(s) + "\n", () => {});
  if (C.webhook) { try { fetch(C.webhook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ content: `**${s.by}** ${a} ${s.to} ${s.x}`.slice(0, 1800), allowed_mentions: { parse: [] } }) }).catch(() => {}); } catch (_) {} }
}
function loglar(ara) {
  try {
    const st = fs.statSync(LOG), n = Math.min(st.size, 524288), b = Buffer.alloc(n), fd = fs.openSync(LOG, "r"); fs.readSync(fd, b, 0, n, st.size - n); fs.closeSync(fd);
    const q = metin(ara, 60).toLowerCase(), l = [];
    for (const x of b.toString("utf8").split("\n").reverse()) { if (!x || (q && !x.toLowerCase().includes(q))) continue; try { const o = JSON.parse(x); delete o.acc; l.push(o); } catch (_) {} if (l.length >= 150) break; }
    return l;
  } catch (_) { return []; }
}

// ---- etkiler ----
function uygula(p) { // dokunulmazlik ve gorunurluk birkac sebepten acik olabilir, tek yerde toplanir
  const s = ot(p), izle = s.spec != null;
  try { p.setInvulnerable(s.god || s.noclip || izle); } catch (_) {}
  try { p.setVisible(!(s.gizli || izle || (s.noclip && C.noclip.hideFromOthers))); } catch (_) {}
}
function efekt(p, ac) { try { p.setSkinFx((ac && C.noclip.effect) || ot(p).skin || null); } catch (_) {} }
function noclip(p, ac) {
  const s = ot(p); if (s.noclip === ac) return;
  if (ac && (s.frozen || D.jails[p.accountId])) throw hata("e_frozen");
  if (ac && s.spec != null) izleme(p, null);
  s.noclip = ac; efekt(p, ac); send(p, "noclip", Object.assign({}, C.noclip, { on: ac }));
  if (ac) uygula(p); else setTimeout(() => { if (bul(p.id)) uygula(p); }, 3000); // inis bitene kadar koruma surer
}
function izleme(p, t) {
  const s = ot(p);
  if (!t) {
    if (s.spec == null) return; s.spec = null; send(p, "spec", { on: false, back: s.specGeri }); s.specGeri = null;
    setTimeout(() => { if (bul(p.id)) uygula(p); }, 3000); return;
  }
  if (s.noclip) noclip(p, false);
  if (s.spec == null) s.specGeri = konum(p);
  s.spec = t.id; uygula(p); send(p, "spec", { on: true, id: t.id, name: ad(t), pos: konum(t) });
}
function isinla(p, k, o) {
  o = o || {}; const s = ot(p);
  if (s.spec != null) { send(p, "spec", { on: false, back: null }); s.geri = s.specGeri; s.specGeri = null; s.spec = null; uygula(p); } else s.geri = konum(p);
  if (s.frozen) coz(p);
  if (o.world != null && p.virtualWorld !== o.world) { try { p.setVirtualWorld(o.world); } catch (_) {} }
  if (s.noclip) return send(p, "pos", { x: k.x, y: k.y, z: k.z }); // ucusta konumu istemci tasir
  p.teleport(k.x, k.y, k.z, Object.assign(o.yaw != null ? { yaw: o.yaw } : {}, o.ham ? {} : { snapToGround: true, groundSnapDistance: 3000 }));
}
function dondur(p) {
  if (ot(p).noclip) noclip(p, false); const k = konum(p);
  if (p.hold({ owner: "aam-freeze", x: k.x, y: k.y, z: k.z, radius: 30, radiusZ: 100, mode: "clamp" }) === false) throw hata("e_fail");
  ot(p).frozen = true; send(p, "freeze", { on: true });
}
function coz(p) { try { p.release("aam-freeze"); } catch (_) {} ot(p).frozen = false; send(p, "freeze", { on: false }); }
function hapisKur(p) {
  const j = D.jails[p.accountId]; if (!j) return;
  if (j.until <= Date.now()) return hapisBit(p);
  if (ot(p).noclip) noclip(p, false);
  isinla(p, j, {});
  setTimeout(() => { // isinlanma bitince sinir kurulur
    if (D.jails[p.accountId] !== j || !bul(p.id)) return;
    try { p.hold({ owner: "aam-jail", x: j.x, y: j.y, z: j.z, radius: C.jail.radius, radiusZ: 500, mode: "clamp", ttl: Math.max(1, Math.ceil((j.until - Date.now()) / 1000)) }); } catch (e) { console.warn(TAG + "jail hold: " + e.message); }
  }, 1500);
  send(p, "jail", { left: j.until - Date.now(), reason: j.reason });
}
function hapisBit(p) { delete D.jails[p.accountId]; kaydet(); try { p.release("aam-jail"); } catch (_) {} send(p, "jail", { left: 0 }); }
const susuk = (p) => { const m = p && D.mutes[p.accountId]; return !!m && (!m.until || m.until > Date.now()); };
function sesKur(p) { try { Voice.setPlayerMuted(p, susuk(p)); } catch (_) {} }
const bitis = (dk) => { const n = sayi(dk, 0, 5256000, 0); return n ? Date.now() + n * 60000 : 0; };
const sureYaz = (u) => (u ? new Date(u).toISOString().slice(0, 16).replace("T", " ") + " UTC" : L("permanent"));

// ---- dunya: hmp-world varsa onun uzerinden ki temel ayarlarla cakismasin ----
const MEVSIM = ["spring", "summer", "autumn", "winter"], HANE = ["Gryffindor", "Hufflepuff", "Ravenclaw", "Slytherin"];
function ortam(f, ...a) { const w = mod("hmp-world"), e = w && w.environment; return e && e[f] ? e[f](...(f === "setSeason" ? [MEVSIM[a[0]]] : a)) : World[f](...a); }
const DUNYA = {
  weather: (v) => ortam("setWeather", dolu(v, 60)),
  time: (v) => { const d = Math.trunc(sayi(v, 0, 1439, 720)); return ortam("setTime", Math.floor(d / 60), d % 60); },
  season: (v) => ortam("setSeason", Math.trunc(sayi(v, 0, 3, 0))),
  timeScale: (v) => ortam("setTimeScale", sayi(v, 0, 60, 1)),
  decor: (v) => World.setDecor(secim(v, ["game", "none", "halloween", "christmas"])),
  meal: (v) => World.setMeal(secim(v, ["game", "none", "prep", "breakfast", "lunch", "dinner", "dessert"])),
  banners: (v) => World.setGreatHallBanners(secim(v, ["game", "none"].concat(HANE))),
  table: (v) => World.setDuelingTable(secim(v, ["game", "long", "short"])),
  office: (v) => World.setHeadmasterOffice(secim(v, ["game", "open", "closed"])),
  collision: (v) => World.setPlayerCollision(v === true)
};
for (const h of HANE) DUNYA["room" + h] = (v) => World.setCommonRoomEntrance(h, secim(v, ["game", "open", "closed"]));

// ---- esyalar ----
let katalog = null;
function esyalar() {
  const I = mod("hmp-inventory");
  if (katalog && Date.now() - katalog.an < 60000) return katalog.l;
  const l = I ? I.items.list().map((d) => ({ id: d.name, name: d.label || d.name, icon: d.icon || "" })) : InventoryCatalog.list({ inventoryable: true }).map((d) => ({ id: d.itemId, name: d.itemId.replace(/_/g, " "), icon: "" }));
  if (l.length) katalog = { an: Date.now(), l };
  return l;
}
function esyaVer(t, id, n) {
  const I = mod("hmp-inventory"); if (I) return I.inventory.add(t, id, n);
  return new Promise((ok, no) => t.inventory.give(id, n, {}, (e) => (e ? no(hata("e_item")) : ok())));
}

// ---- cagrilan canlilar ----
const cagri = [];
function olu(c) { try { return c.tur === "npc" ? c.e.alive === false : c.e.life === "dead"; } catch (_) { return true; } }
function ayikla() { for (let i = cagri.length - 1; i >= 0; i--) if (olu(cagri[i])) { try { cagri[i].e.destroy(); } catch (_) {} cagri.splice(i, 1); } }
const yon = (p) => { try { return Number(p.location().yaw) || 0; } catch (_) { return 0; } };
function onune(p, m, yan) { const k = konum(p), y = yon(p) * Math.PI / 180; return { x: k.x + Math.cos(y) * m - Math.sin(y) * (yan || 0), y: k.y + Math.sin(y) * m + Math.cos(y) * (yan || 0), z: k.z }; }

const dene = (f, d) => { try { const v = f(); return v == null ? d : v; } catch (_) { return d; } };
function durum(p) {
  const s = ot(p), v = dene(() => Pvp.getVitals(p.id), null);
  return { hp: v ? Math.round(v.hp) : null, max: v ? Math.round(v.max) : null, level: v ? v.level : null, dead: dene(() => p.isDead(), false), house: dene(() => p.house, ""), god: s.god, hidden: s.gizli, noclip: s.noclip, frozen: s.frozen, muted: susuk(p), jailed: !!D.jails[p.accountId], warns: (D.warns[p.accountId] || []).length };
}
function yer(id) { const k = C.locations.find((q) => q.id === id); if (!k) throw hata("e_value"); return k; }
function rapor(id) { const x = D.reports.find((q) => q.id === Number(id)); if (!x) throw hata("e_value"); return x; }
function haberRapor(x, k, p) { const t = hesap(x.acc); if (t) send(t, "toast", { tone: "ok", k, p }); }
function banla(p, acc, isim, v) {
  const m = metin(v.reason, 200) || "-", until = bitis(v.minutes);
  D.bans = D.bans.filter((b) => b.acc !== acc); D.bans.push({ id: D.seq++, acc, name: isim, reason: m, by: ad(p), at: Date.now(), until }); hemenKaydet();
  const t = hesap(acc); if (t) t.kick(L("ban_text", { reason: m, until: sureYaz(until) }));
  return { log: m + " / " + sureYaz(until) };
}

// ---- islemler: [izin, hedef kurali, is]. Hedef: 0 yok, 1 oyuncu, 2 oyuncu ve ondan ustun rutbe ----
const ISLEM = {
  snap: ["view", 0, async ({ p, r }) => {
    const me = konum(p), l = [], s = ot(p), w = World, oda = {};
    for (const t of hepsi()) { const k = konum(t); l.push(Object.assign({ id: t.id, nick: t.nickname, name: ad(t), ping: t.ping, role: await rol(t), dist: Math.round(Math.hypot(k.x - me.x, k.y - me.y, k.z - me.z) / 100) }, durum(t))); }
    for (const h of HANE) oda["room" + h] = dene(() => w.commonRoomEntrances[h], "game");
    ayikla();
    return { players: l, me: { id: p.id, spec: s.spec, esp: !!s.esp, pos: me, role: r }, reports: izinli(r, "reports") ? D.reports.filter((x) => x.state !== "closed").length : 0, uptime: Math.round(process.uptime()), locked: D.locked, spawned: cagri.length, nc: { hide: C.noclip.hideFromOthers, effect: C.noclip.effect, land: C.noclip.landOnGround }, points: dene(() => HousePoints.all(), {}),
      world: Object.assign({ weather: w.weather, time: w.hour * 60 + w.minute, season: w.season, timeScale: w.timeScale, decor: w.decor, meal: w.meal, banners: w.greatHallBanners, table: w.duelingTable, office: w.headmasterOffice, collision: w.playerCollision }, oda) };
  }],
  // oyuncu
  detail: ["view", 1, ({ t, r }) => ({ acc: izinli(r, "ban") ? t.accountId : "", pos: konum(t), area: dene(() => t.location().areaId, ""), warns: D.warns[t.accountId] || [], notes: izinli(r, "notes") ? D.notes[t.accountId] || [] : [], mute: D.mutes[t.accountId] || null, jail: D.jails[t.accountId] || null, first: (D.recent[t.accountId] || {}).first || 0 })],
  goto: ["goto", 1, ({ p, t }) => { if (p.id === t.id) throw hata("e_self"); isinla(p, onune(t, -150), { world: t.virtualWorld, yaw: yon(t) }); }],
  bring: ["bring", 2, ({ p, t }) => { if (p.id === t.id) throw hata("e_self"); isinla(t, onune(p, 150), { world: p.virtualWorld }); }],
  sendback: ["bring", 2, ({ t }) => { const g = ot(t).geri; if (!g) throw hata("e_noback"); isinla(t, g, { ham: true }); }],
  spectate: ["spectate", 1, ({ p, t }) => { if (p.id === t.id) throw hata("e_self"); izleme(p, t); }],
  unspectate: ["spectate", 0, ({ p }) => izleme(p, null)],
  freeze: ["freeze", 2, ({ t, v }) => (v.on ? dondur(t) : coz(t))],
  heal: ["heal", 1, ({ t }) => t.setHealth("max")],
  revive: ["heal", 1, ({ t }) => { if (!t.isDead() || !t.revive()) throw hata("e_notdead"); }],
  kill: ["kill", 2, ({ t }) => { const s = ot(t); s.god = false; if (s.noclip) noclip(t, false); else uygula(t); setTimeout(() => { try { uygula(t); t.setHealth(0); } catch (_) {} }, 400); }],
  god: ["god", 2, ({ t, v }) => { ot(t).god = v.on === true; uygula(t); }],
  hide: ["invisible", 2, ({ t, v }) => { ot(t).gizli = v.on === true; uygula(t); }],
  message: ["message", 1, ({ p, t, v }) => { const m = dolu(v.text, 300); send(t, "toast", { tone: "msg", title: ad(p), text: m, ms: 12000 }); return { log: m }; }],
  warn: ["warn", 2, ({ p, t, v }) => {
    const m = dolu(v.reason, 200); (D.warns[t.accountId] = D.warns[t.accountId] || []).push({ id: D.seq++, at: Date.now(), by: ad(p), reason: m }); kaydet();
    send(t, "big", { k: "warned", text: m, by: ad(p), tone: "warn" }); return { log: m };
  }],
  unwarn: ["warn", 2, ({ t, v }) => { D.warns[t.accountId] = (D.warns[t.accountId] || []).filter((x) => x.id !== Number(v.id)); kaydet(); }],
  note: ["notes", 1, ({ p, t, v }) => { const m = dolu(v.text, 300); (D.notes[t.accountId] = D.notes[t.accountId] || []).push({ id: D.seq++, at: Date.now(), by: ad(p), reason: m }); kaydet(); return { log: m }; }],
  unnote: ["notes", 1, ({ t, v }) => { D.notes[t.accountId] = (D.notes[t.accountId] || []).filter((x) => x.id !== Number(v.id)); kaydet(); }],
  kick: ["kick", 2, ({ p, t, v }) => { if (p.id === t.id) throw hata("e_self"); const m = metin(v.reason, 200) || "-"; t.kick(L("kick_text", { reason: m, by: ad(p) })); return { log: m }; }],
  ban: ["ban", 2, ({ p, t, v }) => { if (p.id === t.id) throw hata("e_self"); return banla(p, t.accountId, ad(t), v); }],
  mute: ["mute", 2, ({ p, t, v }) => {
    const m = metin(v.reason, 200); if (v.on) D.mutes[t.accountId] = { until: bitis(v.minutes), by: ad(p), reason: m }; else delete D.mutes[t.accountId];
    kaydet(); sesKur(t); send(t, "toast", { tone: v.on ? "warn" : "ok", k: v.on ? "you_muted" : "you_unmuted", text: m }); return { log: v.on ? m + " / " + sureYaz(D.mutes[t.accountId].until) : "off" };
  }],
  jail: ["jail", 2, ({ p, t, v }) => {
    if (!v.on) { hapisBit(t); return { log: "off" }; }
    const k = C.jail.x != null && C.jail.x !== "" ? C.jail : konum(t), dk = sayi(v.minutes, 1, 1440, 5), m = metin(v.reason, 200);
    D.jails[t.accountId] = { until: Date.now() + dk * 60000, reason: m, by: ad(p), x: Number(k.x), y: Number(k.y), z: Number(k.z) }; kaydet(); hapisKur(t); return { log: dk + " min " + m };
  }],
  ragdoll: ["fun", 2, ({ t }) => { t.setRagdoll(true); setTimeout(() => { try { t.setRagdoll(false); } catch (_) {} }, 3000); }],
  slap: ["fun", 2, ({ t }) => { const a = Math.random() * 6.28; t.launch(Math.cos(a) * 450, Math.sin(a) * 450, 500, { overrideXY: true, overrideZ: true }); }],
  scale: ["fun", 2, ({ t, v }) => t.setScale(sayi(v.value, 0.3, 3, 1), "visual")],
  form: ["fun", 2, ({ t, v }) => t.setAnimalForm(v.value ? { species: secim(v.value, C.forms) } : null)],
  skin: ["fun", 2, ({ t, v }) => { ot(t).skin = v.value ? secim(v.value, C.skinEffects) : null; efekt(t, ot(t).noclip); }],
  look: ["heal", 2, ({ t }) => { ot(t).skin = null; efekt(t, ot(t).noclip); t.setAnimalForm(null); const g = t.getLook(); if (g) setTimeout(() => { try { t.setLook(g, () => {}); } catch (_) {} }, 500); }],
  house: ["stats", 2, async ({ p, t, v }) => { const h = secim(v.value, HANE), H = mod("hmp-houses"); if (H && H.membership) await H.membership.set(t, h.toLowerCase(), { resource: "afk-adminmenu", actor: p, reason: "Admin menu" }); else t.house = h; }],
  maxhp: ["stats", 2, ({ t, v }) => t.setMaxHealth(Number(v.value) ? sayi(v.value, 10, 100000, 100) : null)],
  damage: ["stats", 2, ({ t, v }) => t.setDamageGivenMultiplier(sayi(v.value, 0, 20, 1))],
  broom: ["stats", 2, ({ t, v }) => t.setBroomSpeedMultiplier(sayi(v.value, 0.25, 3, 1))],
  // kendin
  noclip: ["noclip", 0, ({ p, v }) => { noclip(p, v.on === undefined ? !ot(p).noclip : v.on === true); return { on: ot(p).noclip, log: ot(p).noclip ? "on" : "off" }; }],
  esp: ["esp", 0, ({ p, v }) => { ot(p).esp = v.on === true; if (!ot(p).esp) send(p, "esp", { on: false }); }],
  ncset: ["server", 0, ({ v }) => {
    if (v.hide !== undefined) C.noclip.hideFromOthers = v.hide === true;
    if (v.land !== undefined) C.noclip.landOnGround = v.land === true;
    if (v.effect !== undefined) C.noclip.effect = secim(v.effect, ["", "Disillusionment", "InvisibilityPotion", "InvisibilityCharacter", "Outline", "Glow"]);
    yaz(AYAR, C); for (const q of hepsi()) if (ot(q).noclip) { uygula(q); efekt(q, true); send(q, "ncset", { landOnGround: C.noclip.landOnGround }); }
  }],
  // isinlanma
  tp: ["teleport", 0, ({ p, v }) => { const k = { x: sayi(v.x, -5e6, 5e6, NaN), y: sayi(v.y, -5e6, 5e6, NaN), z: sayi(v.z, -5e6, 5e6, NaN) }; if (Object.values(k).some(Number.isNaN)) throw hata("e_value"); isinla(p, k, { ham: !v.snap }); }],
  back: ["teleport", 0, ({ p }) => { const g = ot(p).geri; if (!g) throw hata("e_noback"); isinla(p, g, { ham: true }); }],
  locs: ["teleport", 0, () => ({ list: C.locations })],
  tploc: ["teleport", 0, ({ p, v }) => { const k = yer(v.id); isinla(p, k, { yaw: k.yaw }); return { log: k.name }; }],
  sendloc: ["bring", 2, ({ t, v }) => { const k = yer(v.id); isinla(t, k, { yaw: k.yaw }); return { log: k.name }; }],
  addloc: ["locations", 0, ({ p, v }) => { const n = dolu(v.name, 40), k = konum(p); if (C.locations.length >= 200) throw hata("e_limit"); C.locations.push({ id: "l" + Date.now().toString(36), name: n, x: Math.round(k.x), y: Math.round(k.y), z: Math.round(k.z), yaw: Math.round(yon(p)) }); yaz(AYAR, C); return { list: C.locations, log: n }; }],
  delloc: ["locations", 0, ({ v }) => { const k = yer(v.id); C.locations = C.locations.filter((q) => q !== k); yaz(AYAR, C); return { list: C.locations, log: k.name }; }],
  setjail: ["locations", 0, ({ p }) => { Object.assign(C.jail, konum(p)); yaz(AYAR, C); }],
  // dunya
  world: ["world", 0, ({ v }) => { if (!Object.hasOwn(DUNYA, v.key) || DUNYA[v.key](v.value) === false) throw hata("e_value"); return { log: v.key + " = " + v.value }; }],
  points: ["world", 0, ({ v }) => { const n = Math.trunc(sayi(v.value, -1000, 1000, 0)); HousePoints.add(secim(v.house, HANE), n); return { log: v.house + " " + n }; }],
  // cagirma
  species: ["spawn", 0, () => ({ beasts: Beast.catalog().map((b) => b.id), npcs: C.npcs })],
  spawn: ["spawn", 0, ({ p, v }) => {
    const n = Math.trunc(sayi(v.count, 1, 10, 1)), npc = v.kind === "npc"; ayikla(); if (cagri.length + n > C.maxSpawn) throw hata("e_limit");
    secim(v.id, npc ? C.npcs : Beast.catalog().map((b) => b.id));
    for (let i = 0; i < n; i++) {
      const k = Object.assign(onune(p, 400 + 180 * Math.floor(i / 3), [0, 180, -180][i % 3]), { yaw: yon(p) + 180, preferredOwnerId: p.id }); k.z += 30;
      const e = npc ? NPC.create(v.id, Object.assign(k, { disposition: v.friendly ? "friendly" : "hostile" })) : Beast.create(v.id, Object.assign(k, { scale: sayi(v.scale, 0.3, 3, 1) }));
      if (!e) throw hata("e_spawn"); cagri.push({ tur: npc ? "npc" : "beast", e });
    }
    return { log: n + "x " + v.id };
  }],
  clean: ["spawn", 0, () => { const l = cagri.splice(0); for (const c of l) { try { c.e.destroy(); } catch (_) {} } return { log: String(l.length) }; }],
  // esya
  items: ["items", 0, ({ v }) => { const q = metin(v.q, 60).toLowerCase(), l = esyalar().filter((x) => !q || x.id.toLowerCase().includes(q) || String(x.name).toLowerCase().includes(q)); return { total: l.length, list: l.slice(0, 60) }; }],
  give: ["items", 1, async ({ t, v }) => { const e = esyalar().find((x) => x.id === v.id); if (!e) throw hata("e_item"); const n = Math.trunc(sayi(v.count, 1, 9999, 1)); await esyaVer(t, e.id, n); return { log: n + "x " + e.id }; }],
  // sunucu
  announce: ["announce", 0, ({ p, v }) => { const m = dolu(v.text, 300); for (const q of hepsi()) send(q, "big", { k: "announcement", text: m, by: v.sign ? ad(p) : "", tone: "info" }); return { log: m }; }],
  healall: ["server", 0, () => { for (const q of hepsi()) { try { if (!q.isDead()) q.setHealth("max"); } catch (_) {} } }],
  bringall: ["server", 0, async ({ p, r }) => { let i = 0; for (const q of hepsi()) if (q.id !== p.id && seviye(await rol(q)) < seviye(r)) { isinla(q, onune(p, 200 + 120 * Math.floor(i / 5), (i % 5 - 2) * 120), { world: p.virtualWorld }); i++; } return { log: String(i) }; }],
  lock: ["server", 0, ({ v }) => { D.locked = v.on === true; hemenKaydet(); return { log: D.locked ? "on" : "off" }; }],
  kickall: ["server", 0, async ({ p, v }) => { let n = 0; const m = metin(v.reason, 200) || "-"; for (const q of hepsi()) if (q.id !== p.id && !(await rol(q))) { q.kick(L("kick_text", { reason: m, by: ad(p) })); n++; } return { log: n + " / " + m }; }],
  // raporlar
  reports: ["reports", 0, () => ({ list: D.reports.slice(-60).reverse().map((x) => ({ id: x.id, at: x.at, name: x.name, text: x.text, state: x.state, by: x.by || "", pid: (hesap(x.acc) || {}).id || 0 })) })],
  claim: ["reports", 0, ({ p, v }) => { const x = rapor(v.id); if (x.state !== "open") throw hata("e_claimed"); x.state = "claimed"; x.by = ad(p); kaydet(); haberRapor(x, "report_claimed", { by: ad(p) }); }],
  reply: ["reports", 0, ({ p, v }) => { const t = hesap(rapor(v.id).acc), m = dolu(v.text, 300); if (!t) throw hata("e_offline"); send(t, "toast", { tone: "msg", title: ad(p), text: m, ms: 12000 }); return { log: m }; }],
  close: ["reports", 0, ({ p, v }) => { const x = rapor(v.id); x.state = "closed"; x.by = x.by || ad(p); kaydet(); haberRapor(x, "report_closed", {}); }],
  // banlar
  bans: ["bans", 0, () => ({ list: D.bans.filter((b) => !b.until || b.until > Date.now()).slice(-200).reverse().map((b) => ({ id: b.id, name: b.name, reason: b.reason, by: b.by, at: b.at, until: b.until })), recent: Object.entries(D.recent).filter(([a]) => !hesap(a)).map(([acc, x]) => ({ acc, name: x.name, last: x.last })).sort((a, b) => b.last - a.last).slice(0, 40) })],
  unban: ["ban", 0, ({ v }) => { const b = D.bans.find((x) => x.id === Number(v.id)); if (!b) throw hata("e_value"); D.bans = D.bans.filter((x) => x !== b); hemenKaydet(); return { log: b.name }; }],
  banoff: ["ban", 0, ({ p, r, v }) => { if (!Object.hasOwn(D.recent, String(v.acc))) throw hata("e_value"); const x = D.recent[v.acc]; if (Math.max(seviye(kayitliRol(v.acc)), seviye(x.role)) >= seviye(r)) throw hata("e_rank"); const s = banla(p, v.acc, x.name, v); s.log = x.name + ": " + s.log; return s; }],
  // ekip
  staff: ["staff", 0, () => ({ list: Object.entries(D.staff).map(([acc, x]) => Object.assign({ acc }, x)), roles: Object.entries(C.roles).map(([id, x]) => ({ id, level: x.level, perms: x.perms })).sort((a, b) => a.level - b.level) })],
  setrole: ["staff", 0, async ({ p, r, v }) => {
    const acc = metin(v.acc, 64) || (bul(v.target) || {}).accountId; if (!/^[0-9a-f]{8,64}$/i.test(acc || "")) throw hata("e_value");
    if (acc === p.accountId) throw hata("e_self");
    const yeni = v.role ? secim(v.role, Object.keys(C.roles)) : null, t = hesap(acc), eski = t ? await rol(t) : kayitliRol(acc);
    if (C.owners.includes(acc) || (!C.owners.includes(p.accountId) && (seviye(eski) >= seviye(r) || seviye(yeni) >= seviye(r)))) throw hata("e_rank");
    const n = t ? ad(t) : (D.recent[acc] || D.staff[acc] || {}).name || acc.slice(0, 8);
    if (yeni) D.staff[acc] = { role: yeni, name: n, at: Date.now(), by: ad(p) }; else delete D.staff[acc];
    if (D.recent[acc]) D.recent[acc].role = yeni;
    hemenKaydet(); if (t) { await dusur(t); await init(t); } return { log: n + " -> " + (yeni || "none") };
  }],
  logs: ["logs", 0, ({ v }) => ({ list: loglar(v.q) })]
};
const SESSIZ = new Set(["snap", "detail", "locs", "species", "items", "reports", "bans", "staff", "logs", "esp", "unspectate"]); // kayda gecmez

// yetkisi dusen oyuncunun acik kalan ayricaliklari kapanir
async function dusur(p) {
  const r = await rol(p), s = ot(p);
  if (s.noclip && !izinli(r, "noclip")) noclip(p, false);
  if (s.spec != null && !izinli(r, "spectate")) izleme(p, null);
  if (s.esp && !izinli(r, "esp")) { s.esp = false; send(p, "esp", { on: false }); }
  if (!izinli(r, "god")) s.god = false; if (!izinli(r, "invisible")) s.gizli = false; uygula(p);
}
async function init(p) {
  const r = await rol(p);
  send(p, "init", { staff: !!r, role: r, level: seviye(r), perms: r ? C.roles[r].perms : [], keys: C.keys, lang: C.language, lists: r ? { weathers: C.weathers, skins: C.skinEffects, forms: C.forms } : {} });
  return r;
}
async function menuAc(p) { const r = await init(p); if (!izinli(r, "view")) return send(p, "toast", { tone: "bad", k: "e_perm" }); send(p, "open", {}); }
const uyar = (e) => console.warn(TAG + (e && e.message));

const hiz = new Map();
Events.onClient("aam:hello", (p) => { sesKur(p); init(p).catch(uyar); });
Events.onClient("aam:menu", (p) => { menuAc(p).catch(uyar); });
Events.onClient("aam:act", async (p, raw) => {
  let d = raw; try { if (typeof raw === "string") d = JSON.parse(raw); } catch (_) { return; }
  if (!d || typeof d !== "object") return;
  const now = Date.now(); let h = hiz.get(p.id); if (!h || now - h.an > 1000) hiz.set(p.id, (h = { an: now, n: 0 })); if (++h.n > 30) return;
  const a = String(d.a || ""), cevap = (o) => send(p, "res", Object.assign({ seq: d.seq, a }, o));
  try {
    if (!Object.hasOwn(ISLEM, a)) throw hata("e_value");
    const [izin, kural, is] = ISLEM[a], r = await rol(p), v = d.v && typeof d.v === "object" ? d.v : {};
    if (!izinli(r, izin)) throw hata("e_perm");
    let t = null;
    if (kural) { t = bul(d.t); if (!t) throw hata("e_offline"); if (kural === 2 && t.id !== p.id && seviye(await rol(t)) >= seviye(r)) throw hata("e_rank"); }
    const hedefAd = t ? ad(t) : "", s = await is({ p, t, v, r });
    if (!SESSIZ.has(a)) logla(p, a, hedefAd, s && s.log ? s.log : Object.keys(v).map((k) => k + ": " + (v[k] && typeof v[k] === "object" ? JSON.stringify(v[k]) : v[k])).join(", "));
    cevap({ ok: true, data: s && typeof s === "object" ? s : {} });
  } catch (e) {
    if (!e.key) console.warn(TAG + a + ": " + (e && e.message));
    cevap({ ok: false, k: e.key || "e_fail", text: e.key ? "" : metin(e && e.message, 160) });
  }
});

// ---- komutlar ----
async function raporla(p, m) {
  const s = ot(p); if (!m) return send(p, "toast", { tone: "warn", k: "report_usage", p: { cmd: C.commands.report } });
  if (Date.now() - (s.rapor || 0) < C.reportCooldownSec * 1000) return send(p, "toast", { tone: "warn", k: "report_wait" });
  s.rapor = Date.now(); const x = { id: D.seq++, at: Date.now(), acc: p.accountId, name: ad(p), text: m, state: "open" };
  D.reports.push(x); D.reports = D.reports.slice(-200); kaydet(); send(p, "toast", { tone: "ok", k: "report_sent" });
  for (const q of hepsi()) if (izinli(await rol(q), "reports")) send(q, "toast", { tone: "msg", k: "report_new", p: { name: x.name, id: p.id }, text: m, ms: 10000 });
}
Events.on("chatCommand", (p, message, command, args) => {
  const c = String(command || "").replace(/^\//, "").toLowerCase();
  if (c === C.commands.menu) menuAc(p).catch(uyar);
  else if (c === C.commands.report) raporla(p, metin((args || []).join(" "), 300)).catch(uyar);
});
// Ilk kurucu yalnizca sunucu konsolundan atanir: aam owner <oyuncu id | accountId>
Events.on("consoleCommand", (command, args) => {
  if (String(command).toLowerCase() !== "aam") return;
  const [alt, kim] = args || [], t = /^\d{1,9}$/.test(kim || "") ? bul(kim) : null, acc = t ? t.accountId : /^[0-9a-f]{32}$/i.test(kim || "") ? kim.toLowerCase() : null;
  if (!["owner", "unowner"].includes(alt) || !acc) return console.info(TAG + "usage: aam owner|unowner <player id | accountId>");
  C.owners = C.owners.filter((x) => x !== acc); if (alt === "owner") C.owners.push(acc);
  yaz(AYAR, C); logla(null, alt, acc, ""); console.info(TAG + alt + ": " + acc); if (t) dusur(t).then(() => init(t)).catch(uyar);
});

// ---- baglanti ----
Events.on("playerConnecting", (c) => {
  const b = D.bans.find((x) => x.acc === c.accountId && (!x.until || x.until > Date.now()));
  if (b) return c.reject(L("ban_text", { reason: b.reason, until: sureYaz(b.until) }));
  if (D.locked && !kayitliRol(c.accountId) && !(D.recent[c.accountId] || {}).role) c.reject(L("locked_text"));
});
async function tani(p) {
  if (!p || !p.accountId) return;
  const acc = p.accountId, r = await rol(p), o = D.recent[acc] || { first: Date.now() };
  D.recent[acc] = Object.assign(o, { name: ad(p), last: Date.now(), role: r });
  const k = Object.keys(D.recent); if (k.length > 1000) for (const x of k.sort((a, b) => D.recent[a].last - D.recent[b].last).slice(0, k.length - 900)) delete D.recent[x];
  kaydet();
}
Events.on("playerConnected", (p) => { tani(p).catch(uyar); });
Events.on("loadingFinished", (p) => { hapisKur(p); sesKur(p); });
Events.on("playerDisconnected", (p) => {
  for (const q of hepsi()) if (q.id !== p.id && ot(q).spec === p.id) { izleme(q, null); send(q, "toast", { tone: "warn", k: "e_offline" }); }
  O.delete(p.id); kopru.delete(p.id); hiz.delete(p.id);
});
Events.on("playerDied", (p) => { const s = ot(p); if (s.noclip) noclip(p, false); if (s.spec != null) izleme(p, null); });

// ---- zamanlayici: izleme konumu, oyuncu isaretleri, suresi dolan cezalar ----
let tur = 0;
const zaman = setInterval(() => {
  tur++; const l = hepsi();
  for (const p of l) {
    const s = ot(p);
    if (s.spec != null) { const t = bul(s.spec); if (t) send(p, "specpos", konum(t)); else izleme(p, null); }
    if (s.esp && tur % 2 === 0) send(p, "esp", { on: true, l: l.filter((q) => q.id !== p.id && q.virtualWorld === p.virtualWorld && ot(q).spec == null).map((q) => { const v = dene(() => Pvp.getVitals(q.id), null); return Object.assign({ id: q.id, n: ad(q), h: v && v.max ? v.hp / v.max : null }, konum(q)); }) });
    if (tur % 20 === 0) {
      const m = D.mutes[p.accountId]; if (m && m.until && m.until < Date.now()) { delete D.mutes[p.accountId]; kaydet(); sesKur(p); }
      const j = D.jails[p.accountId]; if (j && j.until < Date.now()) hapisBit(p);
    }
    if (tur % 240 === 0) { tani(p).catch(uyar); dusurGerek(p); } // karakter adi ve rutbe sonradan degisebilir
  }
}, 250);
function dusurGerek(p) { const s = ot(p); if (s.noclip || s.esp || s.spec != null) dusurYetkisiz(p).catch(uyar); }
async function dusurYetkisiz(p) { if (!(await rol(p))) await dusur(p); }
for (const p of hepsi()) tani(p).catch(uyar);
Events.on("resourceStop", (n) => {
  if (n && n !== "afk-adminmenu") return; clearInterval(zaman);
  for (const p of hepsi()) { const s = ot(p); try { if (s.noclip) efekt(p, false); p.release("aam-freeze"); p.release("aam-jail"); s.noclip = s.god = s.gizli = false; s.spec = null; uygula(p); } catch (_) {} }
  for (const c of cagri.splice(0)) { try { c.e.destroy(); } catch (_) {} }
  hemenKaydet();
});
// Diger scriptler: Imports.get("afk-adminmenu").admin.isMuted(player)
Exports.register("admin", Object.freeze({ isMuted: susuk, role: rol, can: async (p, izin) => izinli(await rol(p), izin), isNoclip: (p) => ot(p).noclip }));
console.info(TAG + "ready, language " + C.language + ", owners " + C.owners.length);
