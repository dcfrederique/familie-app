{
'use strict';
// Springland, eerste level met het speelgoedrobotje. De tekeningen (beelden/) zijn losse stukken;
// dit bestand zet ze op een skelet en berekent alle beweging. Bron van de tekeningen:
// ../springland-sprites/bron, gemaakt met scripts/sprites/maak.mjs.
// ---------- Wereld ----------
// De gegevens van het level staan in level.js; hier staat alleen hoe alles werkt.
const LV = window.SPRINGLAND_LEVEL;
const T = 48, RIJ = LV.rijen, BREED = LV.breed, STAP = 1 / 120;
const veld = [...Array(RIJ)].map(() => Array(BREED).fill(' '));
for (const [a, b, top] of LV.grond) for (let x = a; x <= b; x++) for (let y = top; y < RIJ; y++) veld[y][x] = '#';
for (const [x, y, n] of LV.planken) for (let i = 0; i < n; i++) veld[y][x + i] = '=';
const kratten = LV.kratten.map(([x, y]) => ({ x, y, weg: false }));
for (const k of kratten) veld[k.y][k.x] = '#';
const veren = LV.veren.map(([x, y]) => ({ x: x * T, y: y * T, sq: 0, sqv: 0 }));
const START = { x: LV.start[0] * T, y: LV.start[1] * T };

const cel = (cx, cy) => (cx < 0 || cx >= BREED) ? '#' : (cy < 0 || cy >= RIJ) ? ' ' : veld[cy][cx];
const vast = (cx, cy) => cel(cx, cy) === '#';
const steun = (cx, cy) => { const c = cel(cx, cy); return c === '#' || c === '='; };

// ---------- Natuurkunde: snel en vergevingsgezind ----------
const FYS = {
  max: 340, accGrond: 1700, accTegen: 3600, accLucht: 1300, accLuchtTegen: 2400,
  remGrond: 2600, remLucht: 500, zwOp: 2300, zwNeer: 3200, zweef: 0.55,
  sprong: 900, dubbel: 800, veer: 1350, maxVal: 1150, coyote: 0.1, buffer: 0.12
};

const lerp = (a, b, k) => a + (b - a) * k;
const klem = (v, a, b) => v < a ? a : v > b ? b : v;

const POSE0 = { vx: 2, vy: 0, vt: 0, ax: -2, ay: 0, at: 0, aF: 0, eF: .3, aB: 0, eB: .3, lean: 0, bob: 0, kop: 0, zak: 0, draai: 0 };
const h = {
  x: START.x, y: START.y, vx: 0, vy: 0, w: 30, h: 68, grond: true, facing: 1,
  coyote: 0, buffer: 0, gezicht: 'gewoon', ant: 0, antv: 0, rek: 0, rekv: 0, hoofd: 0, hoofdv: 0, sleutel: 0, vorigeVx: 0, vorigeVy: 0, keer: 1, blij: 0,
  sprongen: 0, gesneden: true, veer: false, druk: false,
  sq: 0, sqv: 0, sx: 1, sy: 1, fase: 0, idle: 0, landT: 0, landDuur: 0.2, landK: 0,
  spin: 0, spint: false, skid: false, muur: 0, knipper: 0, oog: 1, blinkT: 2,
  kuif: 0, kuifv: 0, grondMix: 1, heupY: -24, pose: { ...POSE0 }, veilig: { ...START },
  sjaal: [], golf: 0, plaat: -1, stun: 0, stofT: 0, balans: false, mondT: 0
};
for (let i = 0; i < 13; i++) h.sjaal.push({ x: h.x - 6 - i * 3, y: h.y - 54, a: 2.1, w: 0 });

const inv = { l: false, r: false, sp: false };
let tijd = 0;

function beweegX(o, dx) {
  o.x += dx;
  const hw = o.w / 2, y0 = Math.floor((o.y - o.h) / T), y1 = Math.floor((o.y - 0.5) / T);
  if (dx > 0) { const cx = Math.floor((o.x + hw) / T); for (let cy = y0; cy <= y1; cy++) if (vast(cx, cy)) { o.x = cx * T - hw - 0.01; return true; } }
  else if (dx < 0) { const cx = Math.floor((o.x - hw) / T); for (let cy = y0; cy <= y1; cy++) if (vast(cx, cy)) { o.x = (cx + 1) * T + hw + 0.01; return true; } }
  return false;
}
function beweegY(o, dy) {
  const oud = o.y; o.y += dy;
  const hw = o.w / 2 - 0.5, x0 = Math.floor((o.x - hw) / T), x1 = Math.floor((o.x + hw) / T);
  if (dy > 0) {
    const cy = Math.floor(o.y / T);
    for (let cx = x0; cx <= x1; cx++) { const c = cel(cx, cy); if (c === '#' || (c === '=' && oud <= cy * T + 0.5)) { o.y = cy * T; return 'grond'; } }
  } else if (dy < 0) {
    const cy = Math.floor((o.y - o.h) / T);
    for (let cx = x0; cx <= x1; cx++) if (vast(cx, cy)) { o.y = (cy + 1) * T + o.h; return 'plafond'; }
  }
  return null;
}

// ---------- Deeltjes ----------
const deeltjes = [];
function stof(x, y, n, kracht = 1, richting = 0) {
  for (let i = 0; i < n; i++) {
    const a = Math.PI + Math.random() * Math.PI;
    deeltjes.push({ s: 'stof', x: x + (Math.random() - .5) * 14, y: y - 2, vx: Math.cos(a) * 60 * kracht + richting * 70, vy: Math.sin(a) * 40 * kracht - 10,
      r: 4 + Math.random() * 5 * kracht, leven: 0, duur: .35 + Math.random() * .3 });
  }
}
function ring(x, y) {
  deeltjes.push({ s: 'ring', x, y, vx: 0, vy: 0, r: 8, leven: 0, duur: .35 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; deeltjes.push({ s: 'vonk', x, y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, r: 4, leven: 0, duur: .45 }); }
}
function vonken(x, y) { for (let i = 0; i < 9; i++) { const a = Math.random() * Math.PI * 2; deeltjes.push({ s: 'vonk', x, y, vx: Math.cos(a) * (70 + Math.random() * 190), vy: Math.sin(a) * (70 + Math.random() * 170) - 70, r: 3 + Math.random() * 3, leven: 0, duur: .4 + Math.random() * .25 }); } }
function poef(x, y) {
  for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 120; deeltjes.push({ s: 'stof', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 6 + Math.random() * 7, leven: 0, duur: .5 }); }
  for (let i = 0; i < 6; i++) { const a = Math.random() * Math.PI * 2; deeltjes.push({ s: 'vonk', x, y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, r: 5, leven: 0, duur: .6 }); }
}

// ---------- Geluid (klein en zacht, eigen synth) ----------
let ac = null, stil = false;
function toon(f1, f2, duur, type = 'sine', vol = .12, wacht = 0) {
  if (!ac || stil) return;
  const t0 = ac.currentTime + wacht, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t0); o.frequency.exponentialRampToValueAtTime(f2, t0 + duur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + duur);
  o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + duur + .02);
}
const klank = {
  sprong: () => toon(330, 640, .14, 'triangle', .1),
  dubbel: () => { toon(560, 1250, .18, 'sine', .09); toon(1500, 2200, .12, 'sine', .04, .06); },
  land: k => toon(170, 60, .1 + k * .06, 'sine', .08 + k * .1),
  stap: () => toon(420 + Math.random() * 80, 210, .03, 'triangle', .035),
  veer: () => toon(180, 820, .32, 'sine', .12),
  remmen: () => toon(900, 500, .12, 'sawtooth', .015),
  ster: () => { toon(880, 1320, .1, 'sine', .06); toon(1320, 1760, .12, 'sine', .045, .06); },
  au: () => { toon(420, 130, .28, 'triangle', .13); toon(250, 90, .3, 'sine', .09, .08); },
  plof: () => { toon(260, 90, .13, 'triangle', .13); toon(520, 980, .12, 'sine', .06, .05); },
  kraak: () => toon(190, 150, .12, 'sawtooth', .03),
  knap: () => { toon(1300, 240, .07, 'square', .03); toon(180, 70, .16, 'triangle', .09, .03); },
  tandwiel: () => [660, 880, 1100, 1320].forEach((f, i) => toon(f, f * 1.01, .22, 'triangle', .08, i * .07)),
  vlag: () => [523, 659, 784].forEach((f, i) => toon(f, f, .2, 'triangle', .09, i * .09)),
  feest: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => toon(f, f, .26, 'triangle', .1, i * .12)),
  grom: () => { toon(70, 42, .9, 'sawtooth', .05); toon(300, 620, .16, 'square', .03); toon(300, 620, .16, 'square', .03, .2); },
  dreun: () => toon(95, 34, .3, 'sine', .2),
  poef: () => { toon(500, 900, .1, 'sine', .07); toon(900, 1400, .12, 'sine', .05, .08); }
};

// ---------- Spel: hartjes, vlaggetjes, tandwielen ----------
const MAXHART = 3;
const spel = { harten: MAXHART, sterren: 0, tandwielen: 0, tijd: 0, bezig: false, klaar: false, klaarT: 0, getoond: false, vlag: -1, keren: 0 };
const vlaggen = LV.vlaggen.map(([x, y]) => ({ x: x * T, y: y * T, op: 0, aan: false }));
const doornen = LV.doornen.map(([x, w, y]) => ({ x: (x + w / 2) * T, y: y * T, w: w * T, weg: false }));
const tandwielen = LV.tandwielen.map(([x, y]) => ({ x: x * T, y: y * T, weg: false }));
const sterren = LV.sterren.map(([x, y]) => ({ x: x * T, y: y * T, weg: false }));
const POORT = { x: LV.poort[0] * T, y: LV.poort[1] * T };

// overgang: een ronde opening die op het robotje dichtgaat en weer opent
const wis = { t: 0, fase: 0, daarna: null };
function wissel(daarna) { if (!wis.fase) { wis.fase = 1; wis.t = 0; wis.daarna = daarna; } }
function wisselStap(dt) {
  if (!wis.fase) return false;
  wis.t += dt / (wis.fase === 1 ? .32 : .38);
  if (wis.t < 1) return wis.fase === 1;
  if (wis.fase === 1) { wis.fase = 2; wis.t = 0; wis.daarna(); } else wis.fase = 0;
  return false;
}
function zetNeer(x, y) {
  Object.assign(h, { x, y, vx: 0, vy: 0, knipper: 1.1, spint: false, spin: 0, grond: true, plaat: -1, stun: 0, sprongen: 0, facing: 1, druk: false });
  cam.steun = y; cam.kijk = 0; cam.x = klem(x - zicht.w * .45, 0, BREED * T - zicht.w); cam.y = Math.min(y - zicht.h * .64, RIJ * T - zicht.h);
  for (const p of platen) if (p.soort === 'val') plaatTerug(p);
}
function naarVeilig() { zetNeer(h.veilig.x, h.veilig.y); poef(h.x, h.y - 30); klank.poef(); }
function naarVlag() {
  const v = vlaggen[spel.vlag]; spel.harten = MAXHART; spel.keren++;
  zetNeer(v ? v.x + 10 : START.x, v ? v.y : START.y); h.veilig = { x: h.x, y: h.y };
  for (const b of wolbollen) Object.assign(b, { x: b.x0, y: b.vloer, vy: 0, plat: 0, weg: false });
  for (const b of hommels) b.weg = 0;
  for (const d of doornen) d.weg = false;
  for (const k of kratten) { k.weg = false; veld[k.y][k.x] = '#'; }
  Object.assign(jacht, { aan: false, klaar: false, x: 0, y: 0, vy: 0 });
  poef(h.x, h.y - 30); klank.poef();
}
function raak(vanX) {
  if (h.knipper > 0 || spel.klaar || wis.fase) return;
  spel.harten--; klank.au(); cam.schok = .5; poefKleur(h.x, h.y - 40, ['#e8455a', '#ffd9c2'], 8);
  Object.assign(h, { knipper: 1.5, stun: .28, spint: false, spin: 0, vx: (h.x < vanX ? -1 : 1) * 260, vy: -430, grond: false, gesneden: true, sprongen: 1, coyote: 0, sq: -.2 });
  if (spel.harten <= 0) wissel(naarVlag);
}
function dingenStap(dt) {
  const my = h.y - 40;
  for (const s of sterren) if (!s.weg && Math.abs(h.x - s.x) < 42 && Math.hypot(h.x - s.x, my - s.y) < 42) { s.weg = true; spel.sterren++; vonken(s.x, s.y); klank.ster(); h.blij = .7; }
  for (const s of tandwielen) if (!s.weg && Math.hypot(h.x - s.x, my - s.y) < 52) { s.weg = true; spel.tandwielen++; ring(s.x, s.y); vonken(s.x, s.y); vonken(s.x, s.y); klank.tandwiel(); h.blij = 1.6; }
  vlaggen.forEach((v, i) => {
    if (!v.aan && i > spel.vlag && h.x > v.x - 16 && h.x < v.x + 400 && Math.abs(h.y - v.y) < 190) { v.aan = true; spel.vlag = i; spel.harten = MAXHART; vonken(v.x + 20, v.y - 90); klank.vlag(); h.blij = 1.2; }
    v.op = lerp(v.op, v.aan ? 1 : 0, 1 - Math.exp(-dt * 6));
  });
  for (const d of doornen) if (!d.weg && Math.abs(h.x - d.x) < d.w / 2 - 2 && h.y > d.y - d.w * .29 + 12 && h.y < d.y + 6) raak(h.x + Math.sign(h.vx || h.facing));
  if (!spel.klaar && h.x > POORT.x - 60 && h.grond) { spel.klaar = true; klank.feest(); }
  if (spel.klaar) {
    spel.klaarT += dt; h.blij = 1;
    if (h.x >= POORT.x - 8 && h.x <= POORT.x + 28 && h.grond && spel.klaarT < 2.4) Object.assign(h, { vx: 0, facing: 1, vy: -430, gesneden: true, grond: false, sq: -.2 });
    if (Math.random() < dt * 26) poefKleur(POORT.x + (Math.random() - .5) * 320, POORT.y - 190 - Math.random() * 90, ['#ffd23e', '#e8455a', '#35b5a6', '#8f6bd8', '#ff8a3d'], 1, true);
    if (spel.klaarT > 2.2 && !spel.getoond) { spel.getoond = true; toonEinde(); }
  }
}
function poefKleur(x, y, kleuren, n, regen) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 180;
    deeltjes.push({ s: 'snipper', x, y, vx: regen ? (Math.random() - .5) * 90 : Math.cos(a) * v, vy: regen ? 30 : Math.sin(a) * v - 60, r: 4 + Math.random() * 4, leven: 0, duur: regen ? 1.8 : .7, kl: kleuren[Math.floor(Math.random() * kleuren.length)], h: a });
  }
}

// ---------- Hangplanken ----------
const platen = LV.platen.map(p => ({ soort: p.soort, x0: p.x * T, y0: p.y * T, dx: (p.dx || 0) * T, dy: (p.dy || 0) * T, per: p.per || 1, fase: p.fase || 0, w: p.n * T, x: p.x * T, y: p.y * T, t: 0, vy: 0, valt: false, in: 1 }));
function plaatTerug(p) { Object.assign(p, { x: p.x0, y: p.y0, t: 0, vy: 0, valt: false, in: 0 }); }
function platenStap(dt) {
  platen.forEach((p, i) => {
    const op = h.plaat === i && h.grond; let nx = p.x, ny = p.y;
    if (p.soort === 'heen') { const s = .5 - .5 * Math.cos((tijd / p.per + p.fase) * Math.PI * 2); nx = p.x0 + p.dx * s; ny = p.y0 + p.dy * s; }
    else {
      p.in = Math.min(1, p.in + dt * 3);
      if ((op || p.t > 0) && !p.valt) { if (!p.t) klank.kraak(); p.t += dt; if (p.t > .55) { p.valt = true; klank.knap(); } }
      if (p.valt) { p.t += dt; p.vy = Math.min(p.vy + 1500 * dt, 900); ny = p.y + p.vy * dt; if (p.t > 3) { plaatTerug(p); return; } }
    }
    const ex = nx - p.x, ey = ny - p.y; p.x = nx; p.y = ny;
    if (op) { if (ex) beweegX(h, ex); h.y += ey; }
  });
}
function plaatOnder(oud) {
  for (let i = 0; i < platen.length; i++) { const p = platen[i]; if (oud <= p.y + 5 && h.y >= p.y - .01 && h.x > p.x - 9 && h.x < p.x + p.w + 9) return i; }
  return -1;
}

// ---------- Beestjes ----------
const wolbollen = LV.wolbollen.map(([a, b, y, springt]) => ({ x0: (a + b) / 2 * T, a: a * T, b: b * T, x: (a + b) / 2 * T, vloer: y * T, y: y * T, vy: 0, dir: -1, keer: -1, fase: a, springt: !!springt, wacht: 1, plat: 0, weg: false }));
const hommels = LV.hommels.map(([x, y, ux, uy, per], i) => ({ x0: x * T, y0: y * T, ux: ux * T, uy: uy * T, per, fase: i * .37, x: x * T, y: y * T, weg: 0, val: 0 }));
/** Van boven op een beestje? Dan stuiter je; anders kost het een hartje. */
function bots(b, midY, r) {
  if (Math.abs(h.x - b.x) > r + 13 || h.y < midY - r || h.y - h.h + 8 > midY + r) return false;
  if (h.vy > 0 && h.y < midY + r * .55) {
    Object.assign(h, { y: midY - r, vy: inv.sp ? -860 : -600, sprongen: 1, veer: true, gesneden: true, grond: false, spint: false, spin: 0, sq: -.24, sqv: 0, blij: .6 });
    return true;
  }
  raak(b.x); return false;
}
function beestenStap(dt) {
  for (const b of wolbollen) {
    if (b.weg) continue;
    if (b.plat > 0) { b.plat -= dt; if (b.plat <= 0) b.weg = true; continue; }
    if (Math.abs(b.x - h.x) > 1100) continue;
    b.x += b.dir * 64 * dt; b.fase += dt * 2.2; if (b.x < b.a + 24) b.dir = 1; if (b.x > b.b - 24) b.dir = -1;
    b.keer = klem(b.keer + b.dir * dt * 9, -1, 1);
    if (b.springt && b.y >= b.vloer) { b.wacht -= dt; if (b.wacht <= 0) { b.wacht = 1.05; b.vy = -640; } }
    b.vy += 1900 * dt; b.y = Math.min(b.vloer, b.y + b.vy * dt); if (b.y >= b.vloer && b.vy > 0) b.vy = 0;
    if (bots(b, b.y - 27, 25)) { b.plat = .42; stof(b.x, b.y, 6, 1); poefKleur(b.x, b.y - 20, ['#9a58b0', '#7b3f96'], 7); klank.plof(); }
  }
  for (const b of hommels) {
    if (b.weg > 0) { b.weg -= dt; b.val += dt; if (b.weg <= 0) poef(b.x0, b.y0); continue; }
    const a = (tijd / b.per + b.fase) * Math.PI * 2; b.x = b.x0 + Math.cos(a) * b.ux; b.y = b.y0 + Math.sin(a) * b.uy;
    if (Math.abs(b.x - h.x) < 90 && bots(b, b.y, 22)) { b.weg = 2.6; b.val = 0; poefKleur(b.x, b.y, ['#ffc93e', '#5a2348'], 6); klank.plof(); }
  }
}

// ---------- De achtervolging: een reusachtige wolbol ----------
const jacht = { aan: false, klaar: false, x: 0, y: 0, vy: 0, r: 98, hoek: 0, rust: 0 };
function jachtStap(dt) {
  const J = LV.jacht, b = jacht;
  if (!b.aan) {
    if (!b.klaar && h.x > J.start * T && h.x < J.put * T) { Object.assign(b, { aan: true, x: h.x - J.terug * T, y: -60, vy: 0, rust: .7 }); klank.grom(); }
    return;
  }
  const d = (h.x - b.x) / T, v = d > 7.5 ? 400 : d > 5 ? 330 : d > 3.6 ? 292 : 246;
  if (b.rust > 0 && b.y > 300) b.rust -= dt;                                  // na de plof kijkt hij eerst even boos
  else if (b.y > 0) { b.x += v * dt; b.hoek += v * dt / b.r; }
  // zo groot dat hij over smalle kuilen heen rolt
  let vloer = 1e9;
  for (let cx = Math.floor((b.x - 78) / T); cx <= Math.floor((b.x + 78) / T); cx++) for (let cy = 0; cy < RIJ; cy++) if (vast(cx, cy) && !kratten.some(k => k.x === cx && k.y === cy)) { vloer = Math.min(vloer, cy * T); break; }
  if (b.x > J.put * T) vloer = 1e9;
  b.vy += 2100 * dt; const vy = b.vy; b.y += vy * dt;
  if (b.y + b.r > vloer) {
    b.y = Math.max(vloer - b.r, b.y - (520 + Math.max(0, vy)) * dt);          // een trede klimt hij vlot op
    if (vy > 260) { cam.schok = Math.min(1, vy / 900); klank.dreun(); stof(b.x, vloer, 10, 1.8); } b.vy = 0;
  }
  if (Math.random() < dt * 22) stof(b.x - 40, b.y + b.r, 1, 1.1, -1);
  cam.schok = Math.max(cam.schok, klem(.34 - Math.abs(d) * .035, 0, .3));
  for (const k of kratten) if (!k.weg && Math.abs((k.x + .5) * T - b.x) < b.r + 14 && (k.y + 1) * T > b.y - b.r) { k.weg = true; veld[k.y][k.x] = ' '; poefKleur((k.x + .5) * T, (k.y + .5) * T, ['#d9823b', '#b4602a'], 9); klank.knap(); }
  for (const q of doornen) if (!q.weg && Math.abs(q.x - b.x) < b.r && Math.abs(q.y - b.y) < 200) { q.weg = true; poefKleur(q.x, q.y - 12, ['#7c2038', '#c99a63'], 8); }
  if (b.y > RIJ * T + 400) { b.aan = false; b.klaar = true; cam.schok = 1; klank.dreun(); klank.vlag(); h.blij = 2; return; }
  if (Math.hypot(h.x - b.x, h.y - 40 - b.y) < b.r + 14 && !wis.fase) { h.knipper = 0; raak(b.x); wissel(naarVlag); }
}

// ---------- Één stap van het spel ----------
function druk() { h.druk = true; inv.sp = true; }
function los() { inv.sp = false; }

function springOp(v) {
  h.vy = -v; h.grond = false; h.coyote = 0; h.sprongen = 1; h.gesneden = false; h.veer = false;
  h.sq = -.24; h.sqv = 0; stof(h.x, h.y, 5, .8); klank.sprong();
}

function stap(dt) {
  if (wisselStap(dt)) return;
  tijd += dt; h.stun -= dt;
  if (spel.bezig && !spel.klaar) spel.tijd += dt;
  const dir = spel.klaar ? (h.x < POORT.x - 6 ? 1 : h.x > POORT.x + 26 ? -1 : 0) : h.stun > 0 ? 0 : (inv.r ? 1 : 0) - (inv.l ? 1 : 0);
  if (dir || h.druk) spel.bezig = true;
  if (spel.klaar || h.stun > 0) h.druk = false;
  platenStap(dt);

  // horizontaal: snel op gang, snel tot stilstand, extra grip om te keren
  if (dir !== 0) {
    const tegen = h.vx !== 0 && Math.sign(h.vx) !== dir;
    const acc = h.grond ? (tegen ? FYS.accTegen : FYS.accGrond) : (tegen ? FYS.accLuchtTegen : FYS.accLucht);
    if (spel.klaar) h.vx = klem(h.vx, -170, 170);
    if (Math.abs(h.vx) <= FYS.max || Math.sign(h.vx) !== dir) h.vx = klem(h.vx + dir * acc * dt, -FYS.max, FYS.max);
  } else {
    const s = Math.sign(h.vx), rem = h.grond ? FYS.remGrond : FYS.remLucht;
    h.vx -= s * rem * dt; if (Math.sign(h.vx) !== s) h.vx = 0;
  }
  const wasSkid = h.skid;
  h.skid = h.grond && dir !== 0 && h.vx !== 0 && Math.sign(h.vx) === -dir && Math.abs(h.vx) > 120;
  if (h.skid && !wasSkid) klank.remmen();
  if (dir !== 0 && !h.skid) { if (h.facing !== dir && h.grond) h.sq += .07; h.facing = dir; }

  // springen: coyote-tijd, buffer en een dubbele sprong met salto
  if (h.grond) { h.coyote = FYS.coyote; h.sprongen = 0; } else h.coyote -= dt;
  h.buffer -= dt;
  if (h.druk) {
    h.druk = false;
    if (h.coyote > 0) springOp(FYS.sprong);
    else if (h.sprongen < 2) {
      h.vy = -FYS.dubbel; h.sprongen = 2; h.spint = true; h.spin = 0; h.gesneden = false; h.veer = false;
      h.sq = -.2; ring(h.x, h.y - 34); klank.dubbel();
    } else h.buffer = FYS.buffer;
  }
  if (h.buffer > 0 && h.coyote > 0) { h.buffer = 0; springOp(FYS.sprong); }

  // zwaartekracht: zweven aan de top, sneller vallen, korte sprong bij loslaten
  if (!inv.sp && h.vy < 0 && !h.gesneden && !h.veer) { h.vy *= .5; h.gesneden = true; }
  let zw = h.vy < 0 ? FYS.zwOp : FYS.zwNeer;
  if (inv.sp && Math.abs(h.vy) < 140) zw *= FYS.zweef;
  h.vy = Math.min(h.vy + zw * dt, FYS.maxVal);

  // springpaddenstoel
  for (const v of veren) {
    const top = v.y - 58;
    if (Math.abs(h.x - v.x) < 36 && h.y <= top + 4 && h.y + h.vy * dt >= top && h.vy > 0) {
      h.y = top; h.vy = -FYS.veer; h.veer = true; h.grond = false; h.sprongen = 1; h.spint = false;
      h.sq = -.32; h.sqv = 0; v.sq = .5; v.sqv = 0; stof(v.x, v.y, 6, 1); klank.veer();
    }
    v.sqv += (-340 * v.sq - 14 * v.sqv) * dt; v.sq += v.sqv * dt;
  }

  // bewegen en botsen
  const muurGeraakt = beweegX(h, h.vx * dt);
  if (muurGeraakt) { if (dir !== 0 && Math.sign(h.vx) === dir) h.muur = .12; h.vx = 0; }
  h.muur -= dt;
  const vy0 = h.vy, wasGrond = h.grond, oudY = h.y;
  let r = beweegY(h, h.vy * dt);
  h.plaat = -1;
  if (r !== 'grond' && h.vy >= 0) { const i = plaatOnder(oudY); if (i >= 0) { h.plaat = i; h.y = platen[i].y; r = 'grond'; } }
  if (r === 'grond') {
    h.grond = true; h.vy = 0;
    if (!wasGrond) landen(vy0);
  } else {
    h.grond = false;
    if (r === 'plafond') h.vy = 0;
  }

  // in een kuil gevallen: een hartje kwijt en terug naar de laatste veilige plek
  if (h.y > RIJ * T + 200) { spel.harten--; klank.au(); wissel(spel.harten > 0 && !jacht.aan ? naarVeilig : naarVlag); return; }
  if (h.grond && h.plaat < 0) {
    const cy = Math.floor(h.y / T), rustig = x => vast(Math.floor(x / T), cy) && !kratten.some(k => k.x === Math.floor(x / T) && k.y === cy) && !doornen.some(d => Math.abs(d.x - x) < d.w / 2 + 30);
    if (rustig(h.x - 20) && rustig(h.x + 20)) h.veilig = { x: h.x, y: h.y };
  }
  h.knipper = Math.max(0, h.knipper - dt);

  // salto
  if (h.spint) { h.spin += dt * 17; if (h.spin >= Math.PI * 2) { h.spint = false; h.spin = 0; } }

  // squash en stretch als veer, plus rek bij hoge snelheid
  h.sqv += (-430 * h.sq - 20 * h.sqv) * dt; h.sq += h.sqv * dt;
  const rek = h.grond ? 0 : klem(-Math.abs(h.vy) / 9000, -.1, 0);
  const s = klem(h.sq + rek, -.35, .4);
  h.sy = 1 - s; h.sx = 1 + s * .65;

  // stappen en stof: de fase loopt mee met de weg, zodat een staande voet niet schuift
  const rr = Math.min(1, Math.abs(h.vx) / FYS.max);
  if (h.grond) {
    const oud = h.fase;
    if (h.muur > 0) h.fase += dt * 1.7;
    else if (rr > .02) h.fase += dt * pasTempo(rr);
    if (Math.floor(oud * 2) !== Math.floor(h.fase * 2) && (rr > .2 || h.muur > 0)) { klank.stap(); if (rr > .8) stof(h.x - h.facing * 6, h.y, 1, .45, -h.facing); }
  }
  if (h.skid) { h.stofT -= dt; if (h.stofT <= 0) { h.stofT = .035; stof(h.x + h.facing * 12, h.y, 1, .7, h.facing); } }
  beestenStap(dt); dingenStap(dt); jachtStap(dt);
  h.landT = Math.max(0, h.landT - dt); h.blij = Math.max(0, h.blij - dt);
  h.idle = (h.grond && dir === 0 && Math.abs(h.vx) < 5) ? h.idle + dt : 0;

  // knipperen
  h.blinkT -= dt;
  if (h.blinkT < 0) { h.oog = 0; if (h.blinkT < -.11) { h.oog = 1; h.blinkT = 1.8 + Math.random() * 3.2; if (Math.random() < .2) h.blinkT = .18; } }

  // op het randje? dan balanceren met de armen
  h.balans = false;
  if (h.grond && h.idle > .25 && h.plaat < 0) {
    const cy = Math.floor(h.y / T), onder = steun(Math.floor(h.x / T), cy);
    if (!onder) {
      const linksVast = steun(Math.floor((h.x - 13) / T), cy);
      h.facing = linksVast ? 1 : -1; h.balans = true;
    }
  }

  poseBijwerken(dt, dir, rr);
  naveren(dt, rr);

  // deeltjes
  for (let i = deeltjes.length - 1; i >= 0; i--) {
    const p = deeltjes[i]; p.leven += dt;
    if (p.leven >= p.duur) { deeltjes.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .93; p.vy = p.vy * .93 + (p.s === 'vonk' ? 300 * dt : p.s === 'snipper' ? 420 * dt : -20 * dt);
  }

  cameraStap(dt);
}

/** Camera: kijkt vooruit in de looprichting; bij de achtervolging iets verder weg, zodat je de bol ziet komen. */
function cameraStap(dt) {
  cam.zoom = lerp(cam.zoom, jacht.aan ? .82 : 1, 1 - Math.exp(-dt * 1.6)); schaal();
  cam.kijk = lerp(cam.kijk, jacht.aan ? -zicht.w * .06 : h.facing * zicht.w * .11 + h.vx * .2, 1 - Math.exp(-dt * 2.2));
  const onder = RIJ * T - zicht.h, dx = klem(h.x - zicht.w * .5 + cam.kijk, 0, BREED * T - zicht.w);
  // in de hoogte volgt de camera pas als het robotje ergens staat, hoog springt of valt: dat geeft rust
  if (h.grond || h.y < cam.steun - 150 || h.y > cam.steun) cam.steun = lerp(cam.steun, h.y, 1 - Math.exp(-dt * 7));
  const dy = klem(cam.steun - zicht.h * .64, -6 * T, onder);
  cam.x = lerp(cam.x, dx, 1 - Math.exp(-dt * 5)); cam.y = lerp(cam.y, dy, 1 - Math.exp(-dt * 5));
  cam.y = Math.min(klem(cam.y, h.y - zicht.h + 60, h.y - 128), onder);
  cam.schok = Math.max(0, cam.schok - dt * 1.6);
}

function landen(v) {
  h.spint = false; h.spin = 0;
  if (v < 120) return;
  const k = klem(v / 1300, 0, 1);
  h.sq = Math.max(h.sq, .1 + k * .26); h.sqv = 0;
  h.landK = k; h.landDuur = .12 + k * .16; h.landT = h.landDuur;
  stof(h.x, h.y, 2 + Math.round(k * 7), .6 + k, 0);
  klank.land(k);
}

// ---------- Skelet ----------
// Alle maten in "bladpixels": de pixels van het blad met losse stukken. r = uitsnede, p = draaipunt, s = schaal.
const W = .07;                       // van robotpixels naar wereldpixels
const DEEL = {
  gewoon:  { r: [40, 80, 508, 424],     p: [300, 484],   s: 1.02 },
  blij:    { r: [568, 80, 508, 424],    p: [828, 484],   s: 1.02 },
  slaap:   { r: [1096, 80, 508, 424],   p: [1356, 484],  s: 1.02 },
  romp:    { r: [88, 580, 412, 436],    p: [290, 965],   s: .75 },
  sleutel: { r: [624, 624, 292, 336],   p: [902, 785],   s: .68 },
  bovenarm:{ r: [1096, 584, 192, 384],  p: [1191, 665],  s: .6 },
  onderarm:{ r: [1516, 568, 220, 444],  p: [1625, 620],  s: .68 },
  dij:     { r: [76, 1080, 184, 396],   p: [169, 1157],  s: .66 },
  scheen:  { r: [360, 1096, 184, 297],  p: [456, 1156],  s: .66 },
  schoen:  { r: [592, 1184, 356, 252],  p: [735, 1214],  s: .75 },
  ring:    { r: [992, 1164, 352, 216],  p: [1168, 1272], s: .93 },
  dop:     { r: [1712, 424, 236, 84],   p: [1845, 494],  s: .72 }
};
const DIJ = 175 * W, SCHEEN = 152 * W, ENKEL = 155 * W, HEUP = 470 * W, BOVENARM = 156 * W;
const px = v => v * W;

const beeld = {};
function laadBeeld(naam) {
  return new Promise((ok, mis) => { const i = new Image(); i.onload = () => { beeld[naam] = i; ok(); }; i.onerror = () => mis(new Error('Beeld ontbreekt: ' + naam)); i.src = 'beelden/' + naam + '.webp'; });
}
const BLAD = .5;                     // het blad is op halve grootte bewaard
function maakVer() {                 // ledematen aan de achterkant iets donkerder
  const cv = document.createElement('canvas'); cv.width = beeld.robot.width; cv.height = beeld.robot.height;
  const x = cv.getContext('2d'); x.drawImage(beeld.robot, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(48,30,84,.25)'; x.fillRect(0, 0, cv.width, cv.height);
  beeld.robotVer = cv;
}

/** Tekent een stuk met zijn draaipunt op de oorsprong. */
function stuk(naam, ver) {
  const d = DEEL[naam], [x, y, w, hh] = d.r, k = d.s * W;
  c.drawImage(ver ? beeld.robotVer : beeld.robot, x * BLAD, y * BLAD, w * BLAD, hh * BLAD, (x - d.p[0]) * k, (y - d.p[1]) * k, w * k, hh * k);
}

// ---------- Houdingen ----------
// Voeten zijn doelen (x naar voren, y omhoog, t = kanteling); knieen volgen vanzelf. Armen zijn hoeken, + = naar voren.
const glad = v => v * v * (3 - 2 * v);
const pasTempo = r => 1.5 + 2.7 * r;          // passen (links + rechts) per seconde
const staDeel = r => lerp(.62, .32, r);       // welk deel van de pas een voet op de grond staat

function voetInPas(p, r, uit) {
  p = ((p % 1) + 1) % 1;
  const sta = staDeel(r), L = Math.min(30, FYS.max * r * sta / pasTempo(r));
  if (p < sta) {
    const u = p / sta;                         // staan: de voet blijft exact op zijn plek in de wereld
    uit.x = L * (.5 - u); uit.y = 0;
    uit.t = u < .18 ? lerp(-.3 * r, 0, u / .18) : u > .62 ? glad((u - .62) / .38) * (.35 + .35 * r) : 0;
  } else {
    const u = (p - sta) / (1 - sta);           // zwaaien: hiel eerst omhoog, dan de knie naar voren
    uit.x = lerp(-L * .5, L * .5, glad(u)) - Math.sin(u * Math.PI) * 2 * r;
    uit.y = Math.sin(Math.pow(u, .8) * Math.PI) * (4 + 9 * r);
    uit.t = lerp(.35 + .75 * r, -.3 * r, glad(Math.min(1, u * 1.15)));
  }
  return uit;
}

const vV = {}, vA = {};
function poseBijwerken(dt, dir, r) {
  const t = tijd, d = { ...POSE0 };
  let snel = 24, gezicht = 'gewoon';
  h.voetVast = false;
  if (!h.grond) {
    if (h.spint) {
      Object.assign(d, { vx: 9, vy: 15, vt: -.2, ax: 5, ay: 13, at: .1, aF: 1.1, eF: 1.2, aB: .9, eB: 1.2, lean: .35, kop: .25 }); snel = 34; gezicht = 'blij';
    } else {
      const f = glad(klem((h.vy + 260) / 620, 0, 1)), z = Math.sin(t * 17), z2 = Math.cos(t * 17);
      const op = { vx: 9, vy: 13, vt: .15, ax: -10, ay: 1, at: .95, aF: 2.45, eF: .25, aB: -.9, eB: .35, lean: .1, kop: -.16, bob: 0, zak: 0, draai: 2 };
      const neer = { vx: 6, vy: 5 + z, vt: -.2, ax: -6, ay: 7 - z, at: .5, aF: 1.9 + z * .16, eF: .45, aB: 2.35 + z2 * .16, eB: .35, lean: -.05, kop: .14, bob: 0, zak: 0, draai: 0 };
      for (const k in op) d[k] = lerp(op[k], neer[k], f);
      gezicht = h.vy < 260 ? 'blij' : 'gewoon';
    }
  } else if (h.skid) {
    Object.assign(d, { vx: 17, vy: 0, vt: -.32, ax: -5, ay: 0, at: .15, aF: 1.35, eF: .3, aB: -1.1, eB: .5, lean: -.34, kop: .16, zak: 5 });
  } else if (h.muur > 0) {
    voetInPas(h.fase, .3, vV); voetInPas(h.fase + .5, .3, vA);
    Object.assign(d, { vx: vV.x - 9, vy: vV.y, vt: vV.t + .1, ax: vA.x - 9, ay: vA.y, at: vA.t + .1, aF: 1.5, eF: .25, aB: 1.35, eB: .35, lean: .34, kop: -.1 + Math.sin(h.fase * 12.6) * .05, zak: 3 }); snel = 30;
  } else if (r > .03) {
    voetInPas(h.fase, r, vV); voetInPas(h.fase + .5, r, vA);
    const sta = staDeel(r), q = Math.PI * 2 * (h.fase - sta / 2), zw = Math.cos(q);   // zw = 1 als de voorste voet onder het lijf staat
    const arm = -Math.cos(q - Math.PI / 2 + 1.2);
    Object.assign(d, { vx: vV.x + 3, vy: vV.y, vt: vV.t, ax: vA.x, ay: vA.y, at: vA.t,
      aF: arm * (.45 + .75 * r) + .1, eF: .25 + .95 * r + arm * .25 * r, aB: -arm * (.45 + .75 * r) + .1, eB: .25 + .95 * r - arm * .25 * r,
      lean: .03 + .2 * r + Math.cos(q * 2) * .025, bob: -Math.cos(q * 2) * lerp(-1.1, 2.6, r), zak: .8 + 1.6 * r, kop: -.1 * r - Math.cos(q * 2 - .7) * .04, draai: arm * (1 + 1.6 * r) });
    void zw; snel = 60; h.voetVast = true;
  } else if (h.balans) {
    const z = Math.sin(t * 12);
    Object.assign(d, { vx: 8, vy: 5 + z * 2, vt: .2, ax: -1, ay: 0, at: 0, aF: 1.75 + z * .7, eF: .15, aB: 2.1 - z * .8, eB: .15, lean: .12 + Math.sin(t * 6) * .13, kop: -.1 - Math.sin(t * 6) * .1, zak: 1 });
  } else {
    // stilstaan: gewicht verplaatsen, rondkijken, af en toe een sprongetje van plezier met de armen
    const adem = Math.sin(t * 2.5), cyc = h.idle % 9;
    Object.assign(d, { vx: 5, ax: -5, aF: .1 + adem * .05, eF: .22, aB: -.02 - adem * .04, eB: .22, lean: .01 + adem * .012, zak: 1.2 + adem * .7, kop: Math.sin(t * 1.25) * .035 });
    if (cyc > 3 && cyc < 4.3) { d.kop = -.2; d.lean -= .05; }                       // omhoog kijken
    else if (cyc > 5 && cyc < 6.6) { d.vy = Math.max(0, Math.sin(t * 15)) * 0; d.vt = -Math.max(0, Math.sin(t * 13)) * .4; d.kop = .08; } // voet tikken
    else if (cyc > 7.4 && cyc < 8.6) { d.aF = 2.5 + Math.sin(t * 13) * .35; d.eF = .3; d.kop = .1; gezicht = 'blij'; }            // zwaaien
    snel = 15;
  }
  if (h.landT > 0) {                                                                // landen: diep door de knieen
    const k = Math.sin(h.landT / h.landDuur * Math.PI * .5) * (.35 + .65 * h.landK);
    d.zak += 11 * k; d.lean += .22 * k; d.aF = lerp(d.aF, -.7, k); d.aB = lerp(d.aB, -1, k); d.kop += .18 * k;
    if (h.landK > .55 && r < .3) { d.vx = lerp(d.vx, 9, k); d.ax = lerp(d.ax, -9, k); gezicht = 'slaap'; }
    snel = Math.max(snel, 30);
  }
  const P = h.pose, z = 1 - Math.exp(-dt * snel), zl = 1 - Math.exp(-dt * Math.min(snel, 20));
  for (const k in d) P[k] = lerp(P[k], d[k], (k === 'lean' || k === 'kop' || k[1] === 'F' || k[1] === 'B') ? zl : z);
  if (h.blij > 0) gezicht = 'blij';
  if (h.oog < .5) gezicht = 'slaap';
  h.gezicht = gezicht;

  // heup: zo hoog dat een voet op de grond er altijd aan kan
  h.grondMix = lerp(h.grondMix, h.grond ? 1 : 0, 1 - Math.exp(-dt * 22));
  let hoog = HEUP - P.zak + P.bob;
  if (h.grond) for (const [x, y, tt] of [[P.vx + 1, P.vy, P.vt], [P.ax - 2.5, P.ay, P.at]]) {
    if (y > 1.5) continue;
    const m = DIJ + SCHEEN - .15, kan = enkelHoogte(tt) + Math.sqrt(Math.max(1, m * m - x * x));
    hoog = Math.min(hoog, kan);
  }
  h.heupY = lerp(h.heupY, -hoog, 1 - Math.exp(-dt * 45));
}

/** Punt in het lijf (bladpixels vanaf de heup) naar de wereld. */
function lijfNaarWereld(lx, ly) {
  const P = h.pose, cs = Math.cos(P.lean), sn = Math.sin(P.lean);
  let x = lx * W * cs - ly * W * sn, y = lx * W * sn + ly * W * cs + h.heupY;
  if (h.spin) { const c2 = Math.cos(h.spin), s2 = Math.sin(h.spin), y0 = y + 42; const nx = x * c2 - y0 * s2; y = x * s2 + y0 * c2 - 42; x = nx; }
  return { x: h.x + x * h.keer * h.sx, y: h.y + y * h.sy };
}

/** Alles wat naveert: omdraaien, hoofd, antenne, opwindsleutel en sjaal. */
function naveren(dt, r) {
  const naar = h.facing;
  h.keer = klem(h.keer + Math.sign(naar - h.keer) * dt * 22, -1, 1);
  const ax = klem((h.vx - h.vorigeVx) / dt, -9000, 9000) * h.facing, ay = klem((h.vy - h.vorigeVy) / dt, -30000, 30000);
  h.vorigeVx = h.vx; h.vorigeVy = h.vy;
  h.antv += (-210 * h.ant - 7 * h.antv - ax * .012 + Math.sin(tijd * 2.1) * 1.5) * dt - (h.pose.lean - (h.leanOud || 0)) * 9; h.leanOud = h.pose.lean;
  h.ant = klem(h.ant + h.antv * dt, -1.1, 1.1);
  h.rekv += (-300 * h.rek - 9 * h.rekv) * dt + klem(ay * dt, -900, 900) * -.006; h.rek = klem(h.rek + h.rekv * dt, -.35, .4);
  h.hoofdv += (-420 * h.hoofd - 19 * h.hoofdv) * dt + klem(ay * dt, -900, 900) * -.12; h.hoofd = klem(h.hoofd + h.hoofdv * dt, -5, 4);
  h.sleutel += dt * (1.6 + 13 * r + (h.grond ? 0 : 7));

  // sjaal: elk stukje draait rustig mee met het stukje ervoor en met de wind, zodat hij traag en vloeiend golft
  const a = lijfNaarWereld(-85, -318), S = h.sjaal, L = 3.8;
  h.golf += dt * (1.7 + 3.1 * r);                    // de golf telt zelf door, dus geen schok als het tempo verandert
  const wind = Math.atan2(125 - h.vy * .45, -h.facing * 75 - h.vx * .72);
  S[0].x = a.x; S[0].y = a.y; S[0].a = wind;
  for (let i = 1; i < S.length; i++) {
    const p = S[i], q = S[i - 1], k = i / S.length;
    const naarHoek = wind + Math.sin(h.golf - i * .42) * (.1 + .3 * r) * (.4 + .6 * k);
    p.w += (hoekVerschil(naarHoek, p.a) * 34 + hoekVerschil(q.a, p.a) * (i > 1 ? 46 : 0) - p.w * 12) * dt; p.a += p.w * dt;
    p.x = q.x + Math.cos(p.a) * L; p.y = q.y + Math.sin(p.a) * L;
    if (h.grond && p.y > h.y - 3) p.y = h.y - 3;
  }
}
const hoekVerschil = (a, b) => { const d = (a - b) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; };

/** Hoogte van de enkel als de schoen gekanteld op zijn teen (t > 0) of hiel (t < 0) staat. */
const enkelHoogte = t => ENKEL * Math.cos(t) + (t > 0 ? 10.5 * Math.sin(t) : -6 * Math.sin(t));

// ---------- Tekenen: robotje ----------
function been(hx, x, y, t, ver) {
  const hy = h.heupY, ey = -(enkelHoogte(t) + y);
  let dx = x - hx, dy = ey - hy, d = Math.hypot(dx, dy); const m = DIJ + SCHEEN - .05;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; } if (d < 4) d = 4;
  const basis = Math.atan2(-dx, dy), kn = Math.acos(klem((DIJ * DIJ + d * d - SCHEEN * SCHEEN) / (2 * DIJ * d), -1, 1));
  const a1 = basis - kn, kx = hx - Math.sin(a1) * DIJ, ky = hy + Math.cos(a1) * DIJ, a2 = Math.atan2(-(hx + dx - kx), hy + dy - ky);
  c.save(); c.translate(hx + dx, hy + dy); c.rotate(t); stuk('schoen', ver); c.restore();
  c.save(); c.translate(kx, ky); c.rotate(a2); stuk('scheen', ver); c.restore();
  c.save(); c.translate(hx, hy); c.rotate(a1); stuk('dij', ver); c.restore();
}
function arm(x, y, a, e, ver) {
  c.save(); c.translate(x, y); c.rotate(-a);
  c.save(); c.translate(0, BOVENARM); c.rotate(-e); stuk('onderarm', ver); c.restore();
  stuk('bovenarm', ver); c.restore();
}
function antenne() {
  const k = .72 * W, y0 = 430, y1 = 256, n = 14, buig = q => Math.pow(q, 1.6) * h.ant * 150, st = 1 + h.rek;
  for (let i = 0; i < n; i++) {                    // de veer in dunne plakjes, die elk een beetje verder opschuiven
    const q = i / n, y = lerp(y0, y1, q), hh = (y0 - y1) / n;
    c.drawImage(beeld.robot, 1760 * BLAD, (y - hh) * BLAD, 150 * BLAD, (hh + 3) * BLAD, (1760 - 1845 + buig(q)) * k, ((y - hh - y0) * st - 64) * k, 150 * k, (hh * st + 5) * k);
  }
  c.save(); c.translate(buig(1) * k, ((y1 - y0) * st - 64) * k); c.rotate(h.ant * .75);
  c.drawImage(beeld.robot, 1712 * BLAD, 64 * BLAD, 224 * BLAD, 200 * BLAD, (1712 - 1845) * k, (64 - 256) * k, 224 * k, 200 * k);
  const g = 34 * k * (5.5 + Math.sin(tijd * 3) * .5);
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = .34 + .1 * Math.sin(tijd * 3); c.drawImage(gloed, -22 * k - g, -95 * k - g, g * 2, g * 2);
  c.restore(); stuk('dop');
}
function sjaalStaart() {
  // het gebreide lint in smalle plakjes langs de ketting
  const S = h.sjaal, n = 40, x0 = 2000, x1 = 1396, bw = (x0 - x1) / n, k = .78 * W, len = (S.length - 1);
  const punt = u => { const f = klem(u, 0, .9999) * len, i = Math.floor(f), t = f - i, a = S[Math.max(0, i - 1)], b = S[i], d = S[i + 1], e = S[Math.min(len, i + 2)], t2 = t * t, t3 = t2 * t;
    const cr = q => .5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t2 + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t3); return [cr('x'), cr('y')]; };
  let v = punt(0);
  for (let i = 0; i < n; i++) {
    const w = punt((i + 1) / n), dx = w[0] - v[0], dy = w[1] - v[1], l = Math.hypot(dx, dy) || .1;
    c.save(); c.translate(v[0], v[1]); c.rotate(Math.atan2(dy, dx)); c.scale(-1, h.facing);
    c.drawImage(beeld.robot, (x0 - (i + 1) * bw - 1) * BLAD, 1168 * BLAD, (bw + 2) * BLAD, 248 * BLAD, -l - .35, (1168 - 1262) * k, l + .7, 248 * k);
    c.restore(); v = w;
  }
}
function schaduw() {
  let cy = Math.max(0, Math.floor(h.y / T)); while (cy < RIJ && !steun(Math.floor(h.x / T), cy)) cy++;
  let gy = cy * T; for (const p of platen) if (h.x > p.x - 4 && h.x < p.x + p.w + 4 && p.y >= h.y - 2) gy = Math.min(gy, p.y);
  if (gy >= RIJ * T) return;
  const k = klem(1 - (gy - h.y) / 320, .25, 1);
  c.save(); c.translate(h.x, gy + 1); c.scale(1, .2); const g = c.createRadialGradient(0, 0, 2, 0, 0, 30 * k);
  g.addColorStop(0, `rgba(24,40,30,${.6 * k})`); g.addColorStop(1, 'rgba(24,40,30,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 30 * k, 0, 7); c.fill(); c.restore();
}
function tekenFiguur() {
  const P = h.pose; schaduw(); sjaalStaart();
  c.save(); if (h.knipper > 0 && Math.floor(h.knipper * 14) % 2 === 0) c.globalAlpha = .45;
  c.translate(h.x, h.y);
  const kr = Math.abs(h.keer) < .42 ? .42 * (Math.sign(h.keer) || 1) : h.keer;
  c.scale(kr * h.sx, h.sy);
  if (h.spin) { c.translate(0, -42); c.rotate(h.spin); c.translate(0, 42); }
  const lijf = f => { c.save(); c.translate(0, h.heupY); c.rotate(P.lean); f(); c.restore(); };
  lijf(() => {
    c.save(); c.translate(px(-140), px(-150)); c.scale(1, .2 + .8 * Math.abs(Math.cos(h.sleutel))); stuk('sleutel'); c.restore();
    arm(px(78) - P.draai, px(-222), P.aB, P.eB, true);
  });
  been(px(46), P.ax, P.ay, P.at, true);
  lijf(() => stuk('romp'));
  been(px(-22), P.vx, P.vy, P.vt, false);
  lijf(() => {
    arm(px(-66) + P.draai, px(-228), P.aF, P.eF, false);
    c.save(); c.translate(px(4), px(-300) + h.hoofd * .3); stuk('ring'); c.restore();
    c.save(); c.translate(px(12), px(-374) + h.hoofd); c.rotate(P.kop - P.lean * .45);
    c.save(); c.translate(px(-26), px(-388)); antenne(); c.restore();
    stuk(h.gezicht); c.restore();
  });
  c.restore();
}

// ---------- Tekenen: wereld ----------
const doek = document.getElementById('doek'), c = doek.getContext('2d');
let dpr = 1, S = 1, cssW = 0, cssH = 0, gloed = null, pluis = null, struikWaas = null;
const zicht = { w: 0, h: 0 }, cam = { x: 0, y: 0, kijk: 0, zoom: 1, steun: START.y, schok: 0 };
const VLOER = LV.vloer * T;
function hash(x, y) { let n = x * 374761393 + y * 668265263; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }

// uitsnedes op het blad met dingen (volle maat; het bestand staat op halve grootte)
const DING = {
  eiland: [48, 156, 908, 584], paddenstoel: [1004, 164, 508, 544], krat: [1572, 228, 416, 432], struik: [48, 1040, 396, 348],
  bloem: [2060, 0, 356, 576], bloemen: [2060, 600, 420, 408], gras: [1240, 1128, 316, 260], ster: [1620, 1036, 340, 328]
};
function ding(naam, x, y, w, scheef = 0, hoog = 1, bron = beeld.dingen) {   // x = midden, y = onderkant
  const [sx, sy, sw, sh] = DING[naam], H = w * sh / sw * hoog;
  c.save(); c.translate(x, y); if (scheef) c.transform(1, 0, scheef, 1, 0, 0);
  c.drawImage(bron, sx * .5, sy * .5, sw * .5, sh * .5, -w / 2, -H, w, H); c.restore();
}

// versiering: planten op elk stuk grond, op vaste willekeurige plekken en niet waar er iets staat
const VERSIERING = [], VOORAAN = [];
{
  const bezet = [...doornen.map(d => [d.x / T, d.w / T / 2 + .7]), ...veren.map(v => [v.x / T, 1.4]), ...vlaggen.map(v => [v.x / T, 1.3]), ...kratten.map(k => [k.x + .5, 1.2]), [LV.poort[0], 4]];
  const soorten = [['struik', 60, .75], ['bloem', 40, .5], ['gras', 34, .5], ['bloemen', 48, .6], ['gras', 40, .5]];
  for (const [a, b, rij] of LV.grond) for (let x = a + .9, n = 0; x < b + .2; n++) {
    const [naam, w, half] = soorten[Math.floor(hash(Math.round(x * 10), rij + n) * soorten.length)];
    const vrij = (q, m) => q - m > a - .1 && q + m < b + 1.1 && !bezet.some(([p, z]) => Math.abs(p - q) < z + m - .5);
    if (vrij(x, half)) VERSIERING.push([naam, x, rij, w * (.88 + hash(n, a) * .25)]);
    const v = x + 1.1; if (hash(a + n, 7) < .4 && vrij(v, .4)) VOORAAN.push(['gras', v, rij, 28]);
    x += 1.7 + hash(n + 3, a + 5) * 1.6;
  }
}

// stukken grond met dezelfde hoogte horen bij elkaar
const GRONDEN = (() => {
  const top = x => { for (let y = 0; y < RIJ; y++) if (veld[y][x] === '#' && !kratten.some(k => k.x === x && k.y === y)) return y; return -1; };
  const uit = []; let x = 0;
  while (x < BREED) { const t = top(x); let e = x; while (e + 1 < BREED && top(e + 1) === t) e++; if (t >= 0) uit.push({ a: x, b: e + 1, t, l: x > 0 ? top(x - 1) : t, r: e + 1 < BREED ? top(e + 1) : t }); x = e + 1; }
  return uit.sort((a, b) => a.t - b.t);
})();
const EILANDEN = []; for (let y = 0; y < RIJ; y++) for (let x = 0; x < BREED; x++) if (veld[y][x] === '=' && (x === 0 || veld[y][x - 1] !== '=')) { let n = 1; while (veld[y][x + n] === '=') n++; EILANDEN.push({ x, y, n }); }

function klaarzetten() {             // een keer na het laden: gloed, donkere kopie, wazige struiken en bomen in de verte
  const nieuw = (w, hh, f) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = hh; f(cv.getContext('2d')); return cv; };
  gloed = nieuw(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,170,1)'); g.addColorStop(.3, 'rgba(255,220,120,.45)'); g.addColorStop(1, 'rgba(255,210,100,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  pluis = nieuw(64, 64, x => { const g = x.createRadialGradient(32, 28, 4, 32, 32, 31); g.addColorStop(0, 'rgba(255,252,240,1)'); g.addColorStop(.55, 'rgba(250,236,212,.75)'); g.addColorStop(1, 'rgba(240,215,185,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  maakVer();
  const b = beeld.bomen;
  beeld.bomenVer = nieuw(b.width, b.height, x => { x.drawImage(b, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(176,214,214,.34)'; x.fillRect(0, 0, b.width, b.height); });
  const [sx, sy, sw, sh] = DING.struik;
  struikWaas = nieuw(260, 230, x => { x.filter = 'blur(5px)'; x.drawImage(beeld.dingen, sx * .5, sy * .5, sw * .5, sh * .5, 20, 20, 220, 194); x.filter = 'none'; x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(16,44,56,.55)'; x.fillRect(0, 0, 260, 230); });
}

let scherp = 2, traagT = 0;           // op een trage tablet tekent het spel iets minder scherp, zodat het vlot blijft
function tempoBewaken(dt) {
  traagT = klem(traagT + (dt > .024 ? dt : -dt * .5), 0, 2);
  if (traagT > 1.2 && dpr > 1) { scherp = Math.max(1, dpr - .34); traagT = 0; maat(); }
}
function maat() {
  dpr = Math.min(window.devicePixelRatio || 1, scherp); cssW = innerWidth; cssH = innerHeight;
  doek.width = Math.round(cssW * dpr); doek.height = Math.round(cssH * dpr);
  schaal(); c.imageSmoothingQuality = 'high';
}
function schaal() { S = Math.max(cssH / (8.3 * T), cssW / (15.5 * T)) * cam.zoom; zicht.w = cssW / S; zicht.h = cssH / S; }

function tekenAchtergrond() {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const w = beeld.wereld, k = Math.max(cssW * 1.16 / w.width, cssH * 1.12 / w.height), deelX = cam.x / Math.max(1, BREED * T - zicht.w), deelY = klem((cam.y + 6 * T) / Math.max(1, RIJ * T + 6 * T - zicht.h), 0, 1);
  c.drawImage(w, -deelX * (w.width * k - cssW), -deelY * (w.height * k - cssH), w.width * k, w.height * k);
  // bomenrij op een vilten heuvel
  const b = beeld.bomenVer, ks = S * .4, bw = b.width * ks, bh = b.height * ks, f = .42, off = ((cam.x * S * f) % bw + bw) % bw;
  const voet = (VLOER + 26 - cam.y) * S * .82 + cssH * .1;
  for (let x = -off; x < cssW; x += bw) c.drawImage(b, x, voet - bh * .9, bw, bh);
  c.fillStyle = '#5f9d8f'; c.beginPath(); c.moveTo(0, cssH);
  for (let x = 0; x <= cssW + 20; x += 20) c.lineTo(x, voet - 7 * S + Math.sin((x + cam.x * S * f) / (70 * S)) * 5 * S);
  c.lineTo(cssW + 20, cssH); c.fill();
  c.strokeStyle = 'rgba(255,244,214,.6)'; c.lineWidth = 1.6 * S; c.setLineDash([7 * S, 5 * S]); c.lineDashOffset = cam.x * S * f; c.beginPath();
  for (let x = 0; x <= cssW + 20; x += 20) c.lineTo(x, voet + Math.sin((x + cam.x * S * f) / (70 * S)) * 5 * S);
  c.stroke(); c.setLineDash([]);
}

function tekenGrond(g) {
  const X0 = g.a * T, X1 = g.b * T, Y = g.t * T, k = .24, im = beeld.grond, iw = im.width, onder = RIJ * T + 60;   // im staat op 75%
  if (X1 < cam.x - 20 || X0 > cam.x + zicht.w + 20) return;
  const openL = g.a > 0 && (g.l < 0 || g.l > g.t), openR = g.b < BREED && (g.r < 0 || g.r > g.t), P = iw * k, van = Math.floor(X0 / P) * P;
  const gt = 292, kap = 134, hout0 = 432, houtH = 144;                       // grasrand en houtlaag in het beeld
  // hout en lapjes, laag onder laag
  c.save(); c.beginPath(); c.rect(X0, Y, X1 - X0, onder - Y); c.clip();
  for (let y = Y - 5 + (hout0 - gt + 4) * k, n = 0; y < onder; y += houtH * k, n++) {
    const sch = n * 137 * k % P;
    for (let x = van - sch; x < X1; x += P) c.drawImage(im, 0, hout0, iw, houtH, x, y, P + .5, houtH * k + .5);
    c.fillStyle = 'rgba(50,20,30,.45)'; c.fillRect(X0, y + houtH * k - 1.6, X1 - X0, 2);
  }
  const d = c.createLinearGradient(0, Y, 0, Y + 5 * T); d.addColorStop(0, 'rgba(52,20,44,0)'); d.addColorStop(.25, 'rgba(52,20,44,.12)'); d.addColorStop(1, 'rgba(52,20,44,.62)');
  c.fillStyle = d; c.fillRect(X0, Y, X1 - X0, onder - Y);
  if (openL) { c.fillStyle = 'rgba(52,20,44,.32)'; c.fillRect(X0, Y, 5, onder - Y); }
  if (openR) { c.fillStyle = 'rgba(52,20,44,.32)'; c.fillRect(X1 - 5, Y, 5, onder - Y); }
  c.restore();
  c.strokeStyle = '#3a1428'; c.lineWidth = 2.4; c.beginPath();
  if (openL) { c.moveTo(X0, Y + 10); c.lineTo(X0, onder); } if (openR) { c.moveTo(X1, Y + 10); c.lineTo(X1, onder); } c.stroke();
  // grasrand
  const G0 = X0 - (openL ? 7 : 0), G1 = X1 + (openR ? 7 : 0), Yk = Y - 5, Hk = (kap + 10) * k;
  c.save(); c.beginPath(); c.roundRect(G0, Yk - 1, G1 - G0, Hk + 3, [openL ? 11 : 0, openR ? 11 : 0, openR ? 13 : 0, openL ? 13 : 0]); c.clip();
  for (let x = van - P; x < G1; x += P) if (x + P > G0) c.drawImage(im, 0, gt - 4, iw, kap + 14, x, Yk, P + .5, (kap + 14) * k);
  c.restore();
  c.strokeStyle = '#26401c'; c.lineWidth = 2.2; c.beginPath();
  if (openL) { c.moveTo(G0 + 11, Yk); c.quadraticCurveTo(G0, Yk, G0, Yk + 11); c.lineTo(G0, Yk + Hk - 8); c.quadraticCurveTo(G0, Yk + Hk + 1, G0 + 7, Yk + Hk + 1); }
  if (openR) { c.moveTo(G1 - 11, Yk); c.quadraticCurveTo(G1, Yk, G1, Yk + 11); c.lineTo(G1, Yk + Hk - 8); c.quadraticCurveTo(G1, Yk + Hk + 1, G1 - 7, Yk + Hk + 1); }
  c.stroke();
}
function plant([naam, x, rij, w]) {
  const X = x * T; if (X < cam.x - 60 || X > cam.x + zicht.w + 60) return;
  const dx = X - h.x, bij = Math.abs(h.y - rij * T) < 40 ? Math.max(0, 1 - Math.abs(dx) / 34) * klem(h.vx / FYS.max, -1, 1) : 0;   // buigt mee als je erlangs loopt
  ding(naam, X, rij * T + 2, w, -(Math.sin(tijd * 1.5 + x * 1.7) * .035 + bij * .28));
}
function tekenTerrein() {
  for (const e of EILANDEN) {
    if ((e.x + e.n + 1) * T < cam.x || (e.x - 1) * T > cam.x + zicht.w) continue;
    const w = e.n * T + 14, X = (e.x + e.n / 2) * T, k = w / 900, [sx, sy, sw, sh] = DING.eiland;
    c.drawImage(beeld.dingen, sx * .5, sy * .5, sw * .5, sh * .5, X - sw * k / 2, e.y * T - (258 - sy) * k, sw * k, sh * k);
  }
  for (const g of GRONDEN) tekenGrond(g);
  for (const v of VERSIERING) plant(v);
  for (const k of kratten) if (!k.weg) ding('krat', (k.x + .5) * T, (k.y + 1) * T + 1, T + 3, 0, .97);
}
function tekenVeren() { for (const v of veren) ding('paddenstoel', v.x, v.y + 2, 62 * (1 + klem(v.sq, -.3, .5) * .4), 0, 1 - klem(v.sq, -.3, .5)); }

const inBeeld = (x, m = 80) => x > cam.x - m && x < cam.x + zicht.w + m;
function tekenSterren() {
  for (const s of sterren) {
    if (s.weg || !inBeeld(s.x)) continue;
    const y = s.y + Math.sin(tijd * 2.6 + s.x * .02) * 4, g = 30 + Math.sin(tijd * 4 + s.x) * 3;
    c.globalAlpha = .55; c.drawImage(gloed, s.x - g, y - g, g * 2, g * 2); c.globalAlpha = 1;
    c.save(); c.translate(s.x, y); c.scale(Math.cos(tijd * 1.8 + s.x * .01) * .2 + .8, 1); ding('ster', 0, 14, 29); c.restore();
  }
  for (const s of tandwielen) {
    if (s.weg || !inBeeld(s.x)) continue;
    const y = s.y + Math.sin(tijd * 2) * 5, g = 64 + Math.sin(tijd * 3) * 6;
    c.globalAlpha = .8; c.drawImage(gloed, s.x - g, y - g, g * 2, g * 2); c.globalAlpha = 1;
    c.save(); c.translate(s.x, y); c.rotate(tijd * .8); los2('tandwiel', 0, 0, 52); c.restore();
  }
}

// uitsnedes op het blad van het level (volle maat; bewaard op halve grootte)
const LOS = {
  wolbol: [97, 62, 411, 396], voet: [590, 108, 401, 314], hommel: [1138, 12, 408, 443], vleugel: [1652, 84, 335, 341], doorn: [17, 591, 701, 205],
  plank: [749, 584, 582, 210], tandwiel: [1375, 504, 330, 324], hart: [1733, 550, 296, 261], paal: [104, 888, 296, 619], vaan: [526, 1024, 378, 254], poort: [994, 855, 907, 648]
};
/** Tekent een los ding van breedte w, met het punt (ax, ay) van het beeld (0 tot 1) op x, y. */
function los2(naam, x, y, w, ax = .5, ay = .5) { const [sx, sy, sw, sh] = LOS[naam], H = w * sh / sw; c.drawImage(beeld.level, sx * .5, sy * .5, sw * .5, sh * .5, x - w * ax, y - H * ay, w, H); }

function tekenPlaten() {
  for (const p of platen) {
    if (!inBeeld(p.x + p.w / 2, p.w)) continue;
    const w = p.w + 12, k = w / 582, dun = p.soort === 'val', tril = dun && p.t > 0 && !p.valt ? Math.sin(tijd * 70) * 1.6 : 0;
    c.save(); c.globalAlpha = p.in; c.translate(p.x + p.w / 2 + tril, p.y); if (p.valt) c.rotate(p.t * .25);
    if (!p.valt) for (const z of [-1, 1]) {                    // touwen naar boven, uit beeld
      const tx = z * (w / 2 - 48 * k);
      c.beginPath(); c.moveTo(tx, -62 * k); c.lineTo(tx + z * 6, cam.y - p.y - 20);
      c.strokeStyle = '#4a2418'; c.lineWidth = dun ? 3 : 5; c.stroke(); c.strokeStyle = dun ? '#e8dcc4' : '#d2a56b'; c.lineWidth = dun ? 1.4 : 3; c.stroke();
      if (!dun) { c.strokeStyle = 'rgba(110,60,30,.55)'; c.setLineDash([1.5, 4]); c.stroke(); c.setLineDash([]); }
    }
    const [sx, sy, sw, sh] = LOS.plank; c.drawImage(beeld.level, sx * .5, sy * .5, sw * .5, sh * .5, -w / 2, -88 * k, w, sh * k); c.restore();
  }
}
function tekenDoornen() { for (const d of doornen) if (!d.weg && inBeeld(d.x, 120)) los2('doorn', d.x, d.y + 4, d.w + 14, .5, 1); }
function tekenVlaggen() {
  for (const v of vlaggen) {
    if (!inBeeld(v.x, 120)) continue;
    const Y = lerp(v.y - 40, v.y - 88, v.op), n = 14, [sx, sy, sw, sh] = LOS.vaan, w = 62, H = w * sh / sw, br = lerp(.7, 1, v.op);
    los2('paal', v.x, v.y + 3, 54, .5, 1);
    for (let i = 0; i < n; i++) {                              // de vaan wappert in smalle plakjes
      const q = i / n, g = Math.sin(tijd * 4 - q * 4) * q * 5 * (.3 + .7 * v.op) + (1 - v.op) * q * q * 26;
      c.drawImage(beeld.level, (sx + q * sw) * .5, sy * .5, sw / n * .5 + 1, sh * .5, v.x + 6 + q * w * br, Y - H / 2 + g, w / n * br + .8, H);
    }
  }
}
function tekenPoort() {
  if (!inBeeld(POORT.x, 260)) return;
  los2('poort', POORT.x, POORT.y + 8, 330, .5, 1);
  const g = 60 + Math.sin(tijd * 3) * 6; c.globalAlpha = .5; for (const [x, y] of [[-119, 122], [6, 108], [130, 122]]) c.drawImage(gloed, POORT.x + x - g, POORT.y - y - g, g * 2, g * 2); c.globalAlpha = 1;
}
const minKeer = k => Math.abs(k) < .3 ? .3 * (Math.sign(k) || 1) : k;
function tekenBeesten() {
  for (const b of wolbollen) {
    if (b.weg || !inBeeld(b.x)) continue;
    const pl = b.plat > 0 ? klem((.42 - b.plat) * 12, 0, 1) : 0, lucht = b.y < b.vloer - 2;
    c.save(); c.globalAlpha = b.plat > 0 ? klem(b.plat * 6, 0, 1) : 1; c.translate(b.x, b.y); c.scale(-minKeer(b.keer), 1);
    for (const z of [.5, 0]) {                                 // eerst de achterste voet
      const f = (b.fase + z) * Math.PI * 2, vx = lucht ? (z ? 9 : -7) : Math.cos(f) * 11 + (z ? 5 : -3), vy = lucht ? 5 : Math.max(0, Math.sin(f)) * 7;
      los2('voet', vx, 2 - vy, 27, .5, 1);
    }
    const wip = lucht ? 0 : Math.abs(Math.cos(b.fase * Math.PI * 2)) * 3;
    c.translate(0, -8 - wip); c.rotate(Math.sin(b.fase * Math.PI * 2) * .07); c.scale(1 + pl * .35, lucht ? 1.06 : 1 - pl * .62); los2('wolbol', 0, 0, 58, .5, .97); c.restore();
  }
  for (const b of hommels) {
    if (!inBeeld(b.x)) continue;
    if (b.weg > 0) { if (b.val < .7) { c.save(); c.globalAlpha = 1 - b.val / .7; c.translate(b.x, b.y + b.val * b.val * 500); c.rotate(b.val * 6); los2('hommel', 0, 0, 52); c.restore(); } continue; }
    c.save(); c.translate(b.x, b.y); c.scale(h.x < b.x ? 1 : -1, 1); c.rotate(Math.sin(tijd * 3 + b.fase) * .08);
    const sl = Math.sin(tijd * 46 + b.fase * 9);
    for (const z of [1, 0]) { c.save(); c.translate(z ? 9 : 3, -14); c.rotate(-.25 + z * .5 + sl * .42); c.globalAlpha = z ? .6 : .85; los2('vleugel', 0, 0, 34, .02, .97); c.restore(); }
    los2('hommel', 0, -3, 54, .5, .55); c.restore();
  }
}
function tekenBal() {
  if (!jacht.aan) return; const b = jacht, w = b.r * 2.06;
  c.save(); c.translate(b.x, b.y); c.rotate(b.hoek); c.scale(-1, 1); c.drawImage(beeld.bal, -w / 2, -w / 2 * .963, w, w * .963); c.restore();
}
function tekenDeeltjes() {
  for (const p of deeltjes) {
    const k = p.leven / p.duur;
    if (p.s === 'stof') { const q = p.r * (1.7 + k * 1.6); c.globalAlpha = (1 - k) * .9; c.drawImage(pluis, p.x - q, p.y - q, q * 2, q * 2); }
    else if (p.s === 'snipper') { c.globalAlpha = Math.min(1, (1 - k) * 2); c.fillStyle = p.kl; c.save(); c.translate(p.x, p.y); c.rotate(p.h + p.leven * 7); c.scale(1, Math.cos(p.leven * 9 + p.h)); c.fillRect(-p.r, -p.r * .6, p.r * 2, p.r * 1.2); c.restore(); }
    else if (p.s === 'ring') { c.globalAlpha = 1 - k; c.strokeStyle = '#fff4b8'; c.lineWidth = 4 * (1 - k) + 1; c.beginPath(); c.arc(p.x, p.y, p.r + k * 46, 0, 7); c.stroke(); }
    else { c.globalAlpha = 1 - k; c.fillStyle = '#ffd23e'; ster(p.x, p.y, p.r * 1.3 * (1 - k * .5)); }
  }
  c.globalAlpha = 1;
}
function ster(x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }
function tekenVoorgrond() {          // wazige struiken vlak voor de camera geven diepte
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const P = 1150 * S, off = ((cam.x * S * 1.3) % P + P) % P, y = (RIJ * T - cam.y) * S;
  for (let x = -off - 200 * S; x < cssW; x += P) for (const [ox, w] of [[330, 150], [430, 110], [900, 130]]) c.drawImage(struikWaas, x + ox * S, y - w * S * .42, w * S, w * S * .88);
}
/** Het laatste stuk van het level speelt in de schemering; dat kleurt alleen de achtergrond. */
function tekenAvond() {
  const a = klem((h.x / (BREED * T) - .4) / .25, 0, 1) * .42; if (a <= 0) return;
  const g = c.createLinearGradient(0, 0, 0, cssH); g.addColorStop(0, `rgba(58,32,104,${a})`); g.addColorStop(1, `rgba(214,96,92,${a * .5})`);
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = g; c.fillRect(0, 0, cssW, cssH);
}
function tekenStand() {                // hartjes, tandwielen en sterren links boven
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const m = klem(cssH * .062, 28, 44), x0 = klem(cssW * .024, 14, 28), y = klem(cssH * .024, 10, 22) + m / 2;
  for (let i = 0; i < MAXHART; i++) { const vol = i < spel.harten, k = vol && spel.harten === 1 ? 1 + Math.sin(tijd * 9) * .08 : 1; c.globalAlpha = vol ? 1 : .28; los2('hart', x0 + m * (.5 + i * 1.12), y, m * k); }
  for (let i = 0; i < tandwielen.length; i++) { c.globalAlpha = i < spel.tandwielen ? 1 : .42; los2('tandwiel', x0 + m * (.5 + i * 1.12), y + m * 1.14, m * .94); }
  c.globalAlpha = 1; const xs = x0 + m * 3.75, [sx, sy, sw, sh] = DING.ster; c.drawImage(beeld.dingen, sx * .5, sy * .5, sw * .5, sh * .5, xs, y - m * .52, m * 1.06, m * 1.02);
  c.font = `700 ${Math.round(m * .78)}px Fredoka, sans-serif`; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = m * .16; c.strokeStyle = 'rgba(42,24,80,.75)'; c.fillStyle = '#fff';
  c.strokeText(spel.sterren, xs + m * 1.24, y + 1); c.fillText(spel.sterren, xs + m * 1.24, y + 1);
}
function tekenWissel() {
  if (!wis.fase) return; const k = glad(klem(wis.t, 0, 1)), open = wis.fase === 1 ? 1 - k : k;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); const x = klem((h.x - cam.x) * S, 0, cssW), y = klem((h.y - 40 - cam.y) * S, 0, cssH);
  c.fillStyle = '#2A1850'; c.beginPath(); c.rect(0, 0, cssW, cssH); c.arc(x, y, Math.max(0, open * Math.hypot(cssW, cssH)), 0, Math.PI * 2, true); c.fill();
}
function teken() {
  tekenAchtergrond(); tekenAvond();
  const s = cam.schok * cam.schok * 9, sx = Math.sin(tijd * 61) * s, sy = Math.cos(tijd * 53) * s;
  c.setTransform(S * dpr, 0, 0, S * dpr, (-cam.x + sx) * S * dpr, (-cam.y + sy) * S * dpr);
  tekenPoort(); tekenPlaten(); tekenTerrein(); tekenVlaggen(); tekenVeren(); tekenDoornen(); tekenSterren(); tekenBeesten(); tekenBal(); tekenFiguur();
  for (const v of VOORAAN) plant(v); tekenDeeltjes(); tekenVoorgrond(); tekenWissel(); tekenStand();
}

// ---------- Muziek: een klein marimbadeuntje, sneller tijdens de achtervolging ----------
const DEUN = [[0, 4, 7, 12, 7, 4, 9, 7], [5, 9, 12, 17, 12, 9, 7, 5], [9, 12, 16, 21, 16, 12, 14, 12], [7, 11, 14, 19, 14, 11, 7, 2]], BAS = [0, 5, -3, -5];
let deunT = 0, deunNr = 0;
function muziek() {
  if (!ac || stil || gepauzeerd || spel.klaar) { deunT = 0; return; }
  if (!deunT || deunT < ac.currentTime) deunT = ac.currentTime + .05;
  while (deunT < ac.currentTime + .2) {
    const maatNr = Math.floor(deunNr / 8) % 4, n = deunNr % 8, w = deunT - ac.currentTime, f = q => 261.6 * Math.pow(2, (q + (jacht.aan ? -3 : 0)) / 12);
    if (n % 2 === 0 || hash(deunNr % 64, 3) > .45) toon(f(DEUN[maatNr][n]), f(DEUN[maatNr][n]) * .998, .2, 'triangle', .022, w);
    if (n % 4 === 0) toon(f(BAS[maatNr] - 12), f(BAS[maatNr] - 12) * .995, .3, 'sine', .05, w);
    if (jacht.aan) toon(110, 50, .06, 'sine', .05, w);
    deunNr++; deunT += jacht.aan ? .135 : .19;
  }
}

// ---------- Bediening ----------
const knopL = document.getElementById('knopL'), knopR = document.getElementById('knopR'), knopS = document.getElementById('knopS');
const pad = document.getElementById('pad'), zone = document.getElementById('zone'), hulp = document.getElementById('hulp');
const padVingers = new Map(), springVingers = new Set();
function geluidAan() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } } if (ac && ac.state === 'suspended') ac.resume(); }
function hulpWeg() { hulp.classList.add('weg'); }
function padStand() {
  let l = false, r = false;
  const mid = knopR.getBoundingClientRect().left - 9;
  for (const x of padVingers.values()) { if (x < mid) l = true; else r = true; }
  inv.l = l; inv.r = r; knopL.classList.toggle('aan', l); knopR.classList.toggle('aan', r);
  if (l || r) setTimeout(hulpWeg, 1200);
}
pad.addEventListener('pointerdown', e => { e.preventDefault(); geluidAan(); pad.setPointerCapture(e.pointerId); padVingers.set(e.pointerId, e.clientX); padStand(); });
pad.addEventListener('pointermove', e => { if (padVingers.has(e.pointerId)) { padVingers.set(e.pointerId, e.clientX); padStand(); } });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, e => { padVingers.delete(e.pointerId); padStand(); });
zone.addEventListener('pointerdown', e => { e.preventDefault(); geluidAan(); zone.setPointerCapture(e.pointerId); springVingers.add(e.pointerId); druk(); knopS.classList.add('aan'); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(ev, e => { if (!springVingers.delete(e.pointerId)) return; if (!springVingers.size) { los(); knopS.classList.remove('aan'); } });
addEventListener('contextmenu', e => e.preventDefault());

const toetsen = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
addEventListener('keydown', e => {
  geluidAan();
  if (toetsen[e.code]) { inv[toetsen[e.code]] = true; e.preventDefault(); }
  else if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && !e.repeat) { druk(); e.preventDefault(); }
});
addEventListener('keyup', e => {
  if (toetsen[e.code]) inv[toetsen[e.code]] = false;
  else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') los();
});
addEventListener('blur', () => { inv.l = inv.r = false; los(); padVingers.clear(); springVingers.clear(); });

const knopGeluid = document.getElementById('geluid'), einde = document.getElementById('einde');
knopGeluid.addEventListener('click', () => { stil = !stil; knopGeluid.setAttribute('aria-pressed', !stil); geluidAan(); });
const klok = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function toonEinde() {
  document.getElementById('eSterren').textContent = spel.sterren + ' van ' + sterren.length;
  document.getElementById('eTandwielen').textContent = spel.tandwielen + ' van ' + tandwielen.length;
  document.getElementById('eTijd').textContent = klok(spel.tijd);
  einde.hidden = false; hulpWeg();
}
function opnieuw() {
  einde.hidden = true; wis.fase = 0; Object.assign(spel, { sterren: 0, tandwielen: 0, tijd: 0, bezig: false, klaar: false, klaarT: 0, getoond: false, vlag: -1 });
  for (const s of [...sterren, ...tandwielen]) s.weg = false;
  for (const v of vlaggen) { v.aan = false; v.op = 0; }
  naarVlag(); spel.keren = 0;
}
for (const id of ['nogEens', 'opnieuw']) document.getElementById(id).addEventListener('click', e => { e.currentTarget.blur(); opnieuw(); });
setTimeout(hulpWeg, 9000);

// ---------- Lus ----------
addEventListener('resize', maat);
let vorige = performance.now(), opgespaard = 0, gepauzeerd = false;
function lus(nu) {
  let dt = Math.min(.05, (nu - vorige) / 1000); vorige = nu;
  if (!gepauzeerd) {
    tempoBewaken(dt);
    opgespaard += dt;
    while (opgespaard >= STAP) { stap(STAP); opgespaard -= STAP; }
  }
  teken(); muziek();
  requestAnimationFrame(lus);
}
document.addEventListener('visibilitychange', () => { gepauzeerd = document.hidden; vorige = performance.now(); });
Promise.all(['robot', 'dingen', 'bomen', 'grond', 'wereld', 'level', 'bal'].map(laadBeeld)).then(() => {
  klaarzetten(); maat();
  cam.x = klem(h.x - zicht.w * .4, 0, BREED * T - zicht.w); cam.y = RIJ * T - zicht.h;
  vorige = performance.now(); requestAnimationFrame(lus);
}).catch(e => { hulp.textContent = 'De tekeningen laden niet. Herlaad de pagina.'; hulp.classList.remove('weg'); console.error(e); });

// voor automatische tests: de testrobot probeert zetten uit op een kopie van de toestand
const STAND = { h, spel, cam, wis, jacht, platen, wolbollen, hommels, vlaggen, doornen, kratten, veren, sterren, tandwielen };
const bewaar = () => { const { daarna, ...w } = wis; return { ...structuredClone({ ...STAND, wis: w }), daarna, tijd, veld: veld.map(r => r.slice()) }; };
function zet(b) {
  for (const k in STAND) if (Array.isArray(STAND[k])) STAND[k].forEach((o, i) => Object.assign(o, b[k][i])); else Object.assign(STAND[k], structuredClone(b[k]));
  wis.daarna = b.daarna; tijd = b.tijd; b.veld.forEach((r, y) => { veld[y] = r.slice(); }); deeltjes.length = 0;
}
window.__spel = { ...STAND, inv, stap, druk, los, teken, bewaar, zet, naarVlag, STAP, T, schaal: () => S, pauze: v => { gepauzeerd = v; } };
}
