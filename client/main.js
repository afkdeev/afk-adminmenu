// afk-adminmenu istemci: menu penceresi, noclip ucusu, izleme kamerasi, oyuncu isaretleri, bildirim katmani.
// Yetki karari burada verilmez; her istek sunucuda denetlenir.
const KOK = "fw://resources/afk-adminmenu/ui/";
let I = { keys: {}, perms: [], lang: "en" };
const parse = (p) => { if (typeof p === "string") { try { return JSON.parse(p); } catch (_) { return {}; } } return p || {}; };
const dene = (f, d) => { try { return f(); } catch (_) { return d; } };
const tus = (k) => dene(() => Key.isDown(k), false);
const act = (a, v, seq, t) => Events.emitServer("aam:act", JSON.stringify({ seq: seq || 0, a, t, v: v || {} }));

// ---- pencereler ----
function pencere(url, z) {
  const w = { id: -1, hazir: false, kuyruk: [] };
  w.ac = () => {
    if (w.id >= 0) return true;
    w.id = Web.createView(KOK + url, { visible: false, focus: false, zIndex: z }); if (w.id < 0) return false;
    Web.on(w.id, "ready", () => { w.hazir = true; Web.emit(w.id, "init", I); for (const [n, d] of w.kuyruk.splice(0)) Web.emit(w.id, n, d); });
    if (w.kur) w.kur(); return true;
  };
  w.yolla = (n, d) => { if (!w.ac()) return; if (w.hazir) Web.emit(w.id, n, d); else if (w.kuyruk.length < 50) w.kuyruk.push([n, d]); };
  return w;
}
const menu = pencere("index.html", 160), kat = pencere("overlay.html", 170);
const katman = (n, d) => { if (!kat.ac()) return; if (!kat.acik) { kat.acik = true; Web.showView(kat.id); } kat.yolla(n, d); };
let acik = false;
function menuAc() { if (acik || !menu.ac()) return; acik = true; Game.lockControls(true); Web.showView(menu.id); Web.focusView(menu.id, true); menu.yolla("open", {}); }
function menuKapat() { if (!acik) return; acik = false; Web.focusView(menu.id, false); Web.hideView(menu.id); Game.lockControls(false); }
menu.kur = () => {
  Web.on(menu.id, "close", menuKapat);
  Web.on(menu.id, "act", (d) => { d = parse(d); act(String(d.a), d.v, d.seq, d.t); });
  Web.on(menu.id, "lang", (d) => { if (kat.id >= 0) kat.yolla("lang", parse(d)); });
  Web.on(menu.id, "waypoint", (d) => { // haritadaki isaret yalnizca istemcide bilinir
    const w = dene(() => Blips.waypoint(), null); if (!w) return menu.yolla("res", { seq: parse(d).seq, ok: false, k: "e_waypoint" });
    act("tp", { x: w.x, y: w.y, z: w.z + 800, snap: true }, parse(d).seq);
  });
};

let bagli = [];
function tuslar() {
  for (const [k, f] of bagli) dene(() => Key.unbind(k, "down", f)); bagli = [];
  const bag = (k, f) => { if (!k) return; try { Key.bind(k, "down", f); bagli.push([k, f]); } catch (e) { console.warn("[afk-adminmenu] key " + k + ": " + e.message); } };
  if (!I.staff) return;
  bag(I.keys.menu, () => { if (!dene(() => Game.areControlsLocked(), false)) Events.emitServer("aam:menu", "{}"); });
  bag(I.keys.noclip, () => { if (dene(() => Game.areControlsLocked(), false)) return; if (S) act("unspectate"); else act("noclip"); });
  bag("wheelup", () => teker(1)); bag("wheeldown", () => teker(-1));
}
Events.on("aam:init", (p) => { const y = parse(p), eski = JSON.stringify([I.keys, I.staff]); I = y; if (JSON.stringify([I.keys, I.staff]) !== eski) tuslar(); if (menu.hazir) menu.yolla("init", I); if (kat.hazir) kat.yolla("init", I); if (!I.staff) menuKapat(); });
Events.on("aam:open", menuAc);
Events.on("aam:res", (p) => { const d = parse(p); if (d.seq && menu.id >= 0) menu.yolla("res", d); else if (!d.ok) katman("toast", { tone: "bad", k: d.k, text: d.text }); });
Events.on("aam:toast", (p) => katman("toast", parse(p)));
Events.on("aam:big", (p) => katman("big", parse(p)));
Events.on("aam:jail", (p) => katman("jail", parse(p)));
Events.on("aam:spells", (p) => { const d = parse(p); dene(() => Spells.setPolicy(d.on || [], -1, d.off || [])); }); // yalnizca hmp-spells yoksa gelir

// ---- boyut: oyunun kamerasi beden buyuklugunu bilmez, uzaklik olceklenir ----
let boy = 1;
Events.on("aam:scale", (p) => { const n = Number(parse(p).v) || 1; if (n === boy) return; boy = n; dene(() => Camera.setDistanceScale(Math.min(4, Math.max(0.5, n)))); });
const yari = () => 95 * Math.max(0.3, dene(() => LocalPlayer.getScale(), 1) || 1); // ayaktan govde ortasina

// ---- govde: noclip ve izleme ayni hazirligi kullanir ----
// suspendGravity bilerek yok: oyun dusus sirasinda 0 yercekimini saklayip sonraki ziplamada geri yukluyor, oyuncu goge cikiyordu.
function govde(serbest) {
  dene(() => LocalPlayer.setJumpEnabled(!serbest)); dene(() => LocalPlayer.setDodgeEnabled(!serbest));
  if (serbest) dene(() => LocalPlayer.setCollision(false));
}
let sonSifir = 0;
function tasi(k) {
  LocalPlayer.clearVelocity();
  if (Date.now() - sonSifir > 800) { sonSifir = Date.now(); LocalPlayer.resetFall(); } // oyun ucusu uzun bir dusus sanmasin
  LocalPlayer.setPosition(k.x, k.y, k.z);
}
const iz = (a, b) => dene(() => World.lineTrace(a, b, { channel: "camera" }), null);
function zemin(k) {
  const alt = iz({ x: k.x, y: k.y, z: k.z + 40 }, { x: k.x, y: k.y, z: k.z - 40000 });
  if (alt && !alt.startPenetrating) return alt.impactPoint.z;
  const ust = iz({ x: k.x, y: k.y, z: k.z + 40000 }, { x: k.x, y: k.y, z: k.z - 500 }); // haritanin altinda kalmis
  return ust && !ust.startPenetrating ? ust.impactPoint.z : null;
}
function birak(k, yereKoy) {
  const z = k ? zemin(k) : null, fark = z == null ? 0 : k.z - z;
  if (z != null && (yereKoy || fark > 800 || fark < yari())) dene(() => LocalPlayer.setPosition(k.x, k.y, z + yari())); // 8 m ustunden dusurmez
  dene(() => LocalPlayer.clearVelocity()); dene(() => LocalPlayer.resetFall()); // carpisma acilmadan once
  dene(() => LocalPlayer.setCollision(true)); govde(false);
}

// Zemin henuz yuklenmemisse govde yuklenene kadar yerinde tutulur, bosluga dusmez
let beklet = null;
function indir(k, yereKoy, enAz) {
  clearInterval(beklet); beklet = null; const bas = Date.now();
  const adim = () => {
    const gecen = Date.now() - bas; if (gecen >= enAz && (zemin(k) != null || gecen > 8000)) { clearInterval(beklet); beklet = null; birak(k, yereKoy); return true; }
    dene(() => tasi(k)); return false;
  };
  if (!adim()) beklet = setInterval(adim, 20);
}

// ---- noclip ----
let N = null;
function noclipAc(a) {
  const k = dene(() => LocalPlayer.getPosition(), null);
  if (!k) return act("noclip", { on: false });
  noclipKapat(true); clearInterval(beklet); beklet = null;
  N = { a, hiz: Number(a.speed) || 2500, pos: { x: k.x, y: k.y, z: k.z + 20 }, v: { x: 0, y: 0, z: 0 }, son: Date.now(), hud: 0 };
  govde(true); N.zaman = setInterval(ucus, 10); menuKapat();
}
function noclipKapat(sessiz) {
  if (!N) return; const n = N; N = null; clearInterval(n.zaman);
  if (sessiz) birak(n.pos, true); else indir(n.pos, n.a.landOnGround, 0); if (!sessiz) katman("noclip", { on: false });
}
function ucus() {
  if (!N) return;
  try {
    const now = Date.now(), dt = Math.min(0.05, (now - N.son) / 1000); N.son = now;
    const r = LocalPlayer.getControlRotation() || { yaw: 0, pitch: 0 }, y = r.yaw * Math.PI / 180, p = r.pitch * Math.PI / 180, h = { x: 0, y: 0, z: 0 };
    if (!Game.areControlsLocked()) {
      const i = (tus("w") ? 1 : 0) - (tus("s") ? 1 : 0), s = (tus("d") ? 1 : 0) - (tus("a") ? 1 : 0), u = (tus("space") ? 1 : 0) - (tus("ctrl") ? 1 : 0);
      h.x = Math.cos(y) * Math.cos(p) * i - Math.sin(y) * s; h.y = Math.sin(y) * Math.cos(p) * i + Math.cos(y) * s; h.z = Math.sin(p) * i + u;
    }
    const b = Math.hypot(h.x, h.y, h.z) || 1, hiz = N.hiz * (tus("alt") ? N.a.slow : tus("shift") ? N.a.boost : 1), k = Math.min(1, dt * 14); // yumusak kalkis ve durus
    for (const e of ["x", "y", "z"]) { N.v[e] += (h[e] / b * hiz - N.v[e]) * k; N.pos[e] += N.v[e] * dt; }
    tasi(N.pos); dene(() => LocalPlayer.setRotation(r.yaw));
    if (now - N.hud > 150) { N.hud = now; katman("noclip", { on: true, speed: Math.round(N.hiz / 100), x: Math.round(N.pos.x), y: Math.round(N.pos.y), z: Math.round(N.pos.z), key: I.keys.noclip }); }
  } catch (e) { console.warn("[afk-adminmenu] noclip: " + (e && e.message)); noclipKapat(); act("noclip", { on: false }); }
}
function teker(y) {
  if (dene(() => Game.areControlsLocked(), false)) return;
  if (N) N.hiz = Math.round(Math.min(N.a.max, Math.max(N.a.min, N.hiz * (y > 0 ? 1.25 : 0.8))));
  else if (S) S.uzak = Math.min(1200, Math.max(120, S.uzak * (y > 0 ? 0.85 : 1.18)));
}
Events.on("aam:noclip", (p) => { const d = parse(p); if (d.on) noclipAc(d); else noclipKapat(); });
Events.on("aam:ncset", (p) => { if (N) Object.assign(N.a, parse(p)); });
Events.on("aam:pos", (p) => { const d = parse(p); if (N) { N.pos = { x: Number(d.x), y: Number(d.y), z: Number(d.z) + 60 }; N.v = { x: 0, y: 0, z: 0 }; } });

// ---- izleme: hedefin etrafinda serbest donen kamera ----
let S = null;
function izleAc(d) {
  clearInterval(beklet); beklet = null;
  if (S) { S.id = d.id; S.pos = d.pos; S.goz = null; return katman("spec", { on: true, name: d.name, key: I.keys.noclip }); }
  const r = dene(() => LocalPlayer.getControlRotation(), null) || { yaw: 0 };
  S = { id: d.id, pos: d.pos, goz: null, yaw: r.yaw, pitch: -10, uzak: 350, govdeAn: 0 };
  govde(true); dene(() => LocalPlayer.setVisible(false)); dene(() => LocalPlayer.stopPlayerInput());
  S.zaman = setInterval(izle, 12); menuKapat(); katman("spec", { on: true, name: d.name, key: I.keys.noclip });
}
function izle() {
  if (!S) return;
  try {
    const now = Date.now(), b = dene(() => LocalPlayer.getBonePosition("head", S.id), null), ham = b || { x: S.pos.x, y: S.pos.y, z: S.pos.z + 70 };
    if (!S.goz || Math.hypot(ham.x - S.goz.x, ham.y - S.goz.y, ham.z - S.goz.z) > 2000) S.goz = { x: ham.x, y: ham.y, z: ham.z };
    for (const e of ["x", "y", "z"]) S.goz[e] += (ham[e] - S.goz[e]) * (b ? 0.35 : 0.08);
    if (!dene(() => Camera.active, true) || !S.kamera) S.kamera = Camera.activate(poz(), { duration: 0 });
    const g = Camera.getLookInput(); S.yaw += g.yaw; S.pitch = Math.max(-80, Math.min(80, S.pitch + g.pitch));
    Camera.setPose(poz());
    if (now - S.govdeAn > 60) { S.govdeAn = now; tasi({ x: S.pos.x, y: S.pos.y, z: S.pos.z + 250 }); } // cevre yuklensin diye govde hedefin ustunde tasinir
  } catch (e) { console.warn("[afk-adminmenu] spectate: " + (e && e.message)); const s = S; izleKapat(null); if (s) act("unspectate"); }
}
function poz() {
  const y = S.yaw * Math.PI / 180, p = S.pitch * Math.PI / 180, u = { x: -Math.cos(y) * Math.cos(p), y: -Math.sin(y) * Math.cos(p), z: -Math.sin(p) };
  const son = (m) => ({ x: S.goz.x + u.x * m, y: S.goz.y + u.y * m, z: S.goz.z + u.z * m }), h = iz(S.goz, son(S.uzak));
  return { position: son(h && !h.startPenetrating ? Math.max(40, h.distance - 15) : S.uzak), rotation: { pitch: S.pitch, yaw: S.yaw, roll: 0 } };
}
function izleKapat(geri) {
  if (!S) return; clearInterval(S.zaman); S = null;
  dene(() => Camera.restore({ duration: 0 })); dene(() => LocalPlayer.restorePlayerInput()); dene(() => LocalPlayer.setVisible(true)); katman("spec", { on: false });
  if (!geri) return birak(null);
  indir(geri, false, 600);
}
Events.on("aam:spec", (p) => { const d = parse(p); if (d.on) izleAc(d); else izleKapat(d.back); });
Events.on("aam:specpos", (p) => { if (S) S.pos = parse(p); });

// ---- oyuncu isaretleri ----
let E = null, espZaman = null;
Events.on("aam:esp", (p) => {
  const d = parse(p);
  if (!d.on) { E = null; clearInterval(espZaman); espZaman = null; return katman("esp", { l: [] }); }
  E = d.l; if (!espZaman) espZaman = setInterval(espCiz, 33);
});
function espCiz() {
  if (!E) return; if (acik) return katman("esp", { l: [] }); const ben = S ? S.pos : N ? N.pos : dene(() => LocalPlayer.getPosition(), null); if (!ben) return;
  const l = [];
  for (const q of E) {
    const b = dene(() => LocalPlayer.getBonePosition("head", q.id), null), k = b ? { x: b.x, y: b.y, z: b.z + 35 } : { x: q.x, y: q.y, z: q.z + 110 }, s = dene(() => Camera.worldToScreen(k), null);
    if (s) l.push({ id: q.id, n: q.n, h: q.h, x: s.x, y: s.y, d: Math.round(Math.hypot(k.x - ben.x, k.y - ben.y, k.z - ben.z) / 100) });
  }
  katman("esp", { l });
}

// ---- dondurma ----
let donuk = false;
Events.on("aam:freeze", (p) => { const d = parse(p); if (donuk === !!d.on) return; donuk = !!d.on; dene(() => (donuk ? LocalPlayer.stopPlayerInput() : LocalPlayer.restorePlayerInput())); katman("freeze", { on: donuk }); });

Events.on("resourceStop", (n) => {
  if (n && n !== "afk-adminmenu") return;
  menuKapat(); noclipKapat(true); izleKapat(null); clearInterval(espZaman); if (beklet) { clearInterval(beklet); birak(null); }
  if (donuk) dene(() => LocalPlayer.restorePlayerInput());
  if (boy !== 1) dene(() => Camera.setDistanceScale(1));
});
Events.emitServer("aam:hello", "{}");
// rutbe koprusu (hmp-admin) hesap acildiktan sonra belli olur
let yokla = 0; const yz = setInterval(() => { if (I.staff || ++yokla > 20) return clearInterval(yz); Events.emitServer("aam:hello", "{}"); }, 15000);
