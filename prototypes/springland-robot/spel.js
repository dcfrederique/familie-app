{
'use strict';
// Springland, proef met het speelgoedrobotje. De tekeningen (beelden/) zijn losse stukken;
// dit bestand zet ze op een skelet en berekent alle beweging. Bron van de tekeningen:
// ../springland-sprites/bron, gemaakt met scripts/sprites/maak.mjs.
// ---------- Wereld: een kleine testruimte ----------
const T = 48, RIJ = 12, BREED = 56, STAP = 1 / 120;
const veld = [...Array(RIJ)].map(() => Array(BREED).fill(' '));
const grond = (a, b, top) => { for (let x = a; x <= b; x++) for (let y = top; y < RIJ; y++) veld[y][x] = '#'; };
const plank = (x, y, n) => { for (let i = 0; i < n; i++) veld[y][x + i] = '='; };
grond(0, 15, 10); grond(16, 19, 9); grond(20, 25, 8);            // trapje en een kuil
grond(29, 38, 10); plank(31, 7, 4); plank(35, 3, 5);              // zwevend eilandje, hoog eiland
grond(39, 51, 10); grond(44, 45, 9); grond(52, 55, 5);            // blokje, hoge muur (dubbele sprong)
const veren = [{ x: 37.5 * T, y: 10 * T, sq: 0, sqv: 0 }];        // springpaddenstoel
const START = { x: 4.5 * T, y: 10 * T };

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
  sjaal: [], stofT: 0, balans: false, mondT: 0
};
for (let i = 0; i < 13; i++) h.sjaal.push({ x: h.x - 6 - i * 3, y: h.y - 54, px: h.x - 6 - i * 3, py: h.y - 54 });

const inv = { l: false, r: false, sp: false };
let tijd = 0, traag = false;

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
  poef: () => { toon(500, 900, .1, 'sine', .07); toon(900, 1400, .12, 'sine', .05, .08); }
};

// ---------- Één stap van het spel ----------
function druk() { h.druk = true; inv.sp = true; }
function los() { inv.sp = false; }

function springOp(v) {
  h.vy = -v; h.grond = false; h.coyote = 0; h.sprongen = 1; h.gesneden = false; h.veer = false;
  h.sq = -.24; h.sqv = 0; stof(h.x, h.y, 5, .8); klank.sprong();
}

function stap(dt) {
  tijd += dt;
  const dir = (inv.r ? 1 : 0) - (inv.l ? 1 : 0);

  // horizontaal: snel op gang, snel tot stilstand, extra grip om te keren
  if (dir !== 0) {
    const tegen = h.vx !== 0 && Math.sign(h.vx) !== dir;
    const acc = h.grond ? (tegen ? FYS.accTegen : FYS.accGrond) : (tegen ? FYS.accLuchtTegen : FYS.accLucht);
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
  const vy0 = h.vy, wasGrond = h.grond, r = beweegY(h, h.vy * dt);
  if (r === 'grond') {
    h.grond = true; h.vy = 0;
    if (!wasGrond) landen(vy0);
  } else {
    h.grond = false;
    if (r === 'plafond') h.vy = 0;
  }

  // uit de wereld gevallen: zacht terug naar de laatste veilige plek
  if (h.y > RIJ * T + 260) {
    h.x = h.veilig.x; h.y = h.veilig.y; h.vx = h.vy = 0; h.knipper = 1; h.spint = false;
    for (const p of h.sjaal) { p.x = p.px = h.x; p.y = p.py = h.y - 54; }
    poef(h.x, h.y - 30); klank.poef();
  }
  if (h.grond) {
    const cx = Math.floor(h.x / T), cy = Math.floor(h.y / T);
    if (vast(Math.floor((h.x - 14) / T), cy) && vast(Math.floor((h.x + 14) / T), cy) && vast(cx, cy)) h.veilig = { x: h.x, y: h.y };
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
  h.landT = Math.max(0, h.landT - dt); h.blij = Math.max(0, h.blij - dt);
  h.idle = (h.grond && dir === 0 && Math.abs(h.vx) < 5) ? h.idle + dt : 0;

  // knipperen
  h.blinkT -= dt;
  if (h.blinkT < 0) { h.oog = 0; if (h.blinkT < -.11) { h.oog = 1; h.blinkT = 1.8 + Math.random() * 3.2; if (Math.random() < .2) h.blinkT = .18; } }

  // op het randje? dan balanceren met de armen
  h.balans = false;
  if (h.grond && h.idle > .25) {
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
    p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .93; p.vy = p.vy * .93 + (p.s === 'vonk' ? 300 * dt : -20 * dt);
  }

  // camera met vooruitkijken
  cam.kijk = lerp(cam.kijk, h.facing * zicht.w * .1 + h.vx * .18, 1 - Math.exp(-dt * 2.2));
  const dx = klem(h.x - zicht.w * .5 + cam.kijk, 0, BREED * T - zicht.w);
  const dy = klem(h.y - zicht.h * .6, 0, Math.max(0, RIJ * T - zicht.h));
  cam.x = lerp(cam.x, dx, 1 - Math.exp(-dt * 5));
  cam.y = lerp(cam.y, dy, 1 - Math.exp(-dt * 5));
  cam.y = Math.min(klem(cam.y, h.y - zicht.h + 40, h.y - 128), Math.max(0, RIJ * T - zicht.h));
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

  const a = lijfNaarWereld(-85, -318), S = h.sjaal, L = 3.8, dt2 = dt * dt;
  S[0].x = a.x; S[0].y = a.y;
  for (let i = 1; i < S.length; i++) {
    const p = S[i], k = i / S.length, vx = (p.x - p.px) * .955, vy = (p.y - p.py) * .955;
    p.px = p.x; p.py = p.y;
    p.x += klem(vx, -9, 9) + (-h.facing * (620 + Math.sin(tijd * 1.7) * 160) - h.vx * 4.5) * dt2;
    p.y += klem(vy, -9, 9) + (720 + Math.sin(tijd * (5 + 9 * r) - i * .62) * (220 + 1100 * r) * k) * dt2;
    if (h.grond && p.y > h.y - 3) p.y = h.y - 3;
  }
  for (let n = 0; n < 6; n++) for (let i = 1; i < S.length; i++) {
    const p = S[i], q = S[i - 1], dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1;
    p.x = q.x + dx / d * L; p.y = q.y + dy / d * L;
    if (i > 1) {                                   // wol is een beetje stijf: geen scherpe knikken
      const o = S[i - 2], mx = q.x * 2 - o.x, my = q.y * 2 - o.y; p.x = lerp(p.x, mx, .035); p.y = lerp(p.y, my, .035);
    }
  }
}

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
  let cy = Math.floor(h.y / T); while (cy < RIJ && !steun(Math.floor(h.x / T), cy)) cy++;
  if (cy >= RIJ) return;
  const gy = cy * T, k = klem(1 - (gy - h.y) / 320, .25, 1);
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
const zicht = { w: 0, h: 0 }, cam = { x: 0, y: 0, kijk: 0 };
const VLOER = 10 * T;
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

// versiering op de grond: [soort, x in tegels, rij, breedte]
const VERSIERING = [['struik', 1.4, 10, 62], ['bloem', 2.9, 10, 40], ['gras', 6.2, 10, 34], ['bloemen', 8.6, 10, 48], ['gras', 11.4, 10, 40], ['struik', 13.3, 10, 54],
  ['gras', 17.2, 9, 34], ['bloem', 22.6, 8, 38], ['gras', 24.4, 8, 32], ['bloemen', 30.2, 10, 46], ['struik', 33.6, 10, 66], ['gras', 35.7, 10, 32],
  ['bloem', 41.5, 10, 42], ['gras', 43, 10, 34], ['bloemen', 47.8, 10, 50], ['struik', 50.4, 10, 58], ['bloem', 53.4, 5, 40]];
const VOORAAN = [['gras', 4.1, 10, 30], ['gras', 9.6, 10, 28], ['gras', 20.9, 8, 28], ['gras', 32.1, 10, 30], ['gras', 40.3, 10, 28], ['gras', 49.2, 10, 30]];
const KRATTEN = [[44, 9], [45, 9]];
const sterren = [[7, 8.6], [8, 8], [9, 7.7], [10, 8], [11, 8.6], [17.5, 7.6], [27, 5.6], [28, 5.4], [32, 5.9], [33, 5.9], [34, 5.9], [36, 1.8], [37.5, 1.5], [39, 1.8], [44.5, 6.4], [45.5, 6.4], [53, 3.8], [54.5, 3.8]].map(([x, y]) => ({ x: x * T, y: y * T, weg: 0 }));

// stukken grond met dezelfde hoogte horen bij elkaar
const GRONDEN = (() => {
  const top = x => { for (let y = 0; y < RIJ; y++) if (veld[y][x] === '#' && !KRATTEN.some(k => k[0] === x && k[1] === y)) return y; return -1; };
  const uit = []; let x = 0;
  while (x < BREED) { const t = top(x); let e = x; while (e + 1 < BREED && top(e + 1) === t) e++; if (t >= 0) uit.push({ a: x, b: e + 1, t, l: x > 0 ? top(x - 1) : t, r: e + 1 < BREED ? top(e + 1) : t }); x = e + 1; }
  return uit;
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

function maat() {
  dpr = Math.min(window.devicePixelRatio || 1, 2); cssW = innerWidth; cssH = innerHeight;
  doek.width = Math.round(cssW * dpr); doek.height = Math.round(cssH * dpr);
  S = Math.max(cssH / (7.3 * T), cssW / (14.5 * T)); zicht.w = cssW / S; zicht.h = cssH / S;
  c.imageSmoothingQuality = 'high';
}

function tekenAchtergrond() {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const w = beeld.wereld, k = Math.max(cssW * 1.16 / w.width, cssH * 1.12 / w.height), deelX = cam.x / Math.max(1, BREED * T - zicht.w), deelY = klem(cam.y / Math.max(1, RIJ * T - zicht.h), 0, 1);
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
    const w = e.n * T + 14, X = (e.x + e.n / 2) * T, k = w / 900, [sx, sy, sw, sh] = DING.eiland;
    c.drawImage(beeld.dingen, sx * .5, sy * .5, sw * .5, sh * .5, X - sw * k / 2, e.y * T - (258 - sy) * k, sw * k, sh * k);
  }
  for (const g of [...GRONDEN].sort((a, b) => a.t - b.t)) tekenGrond(g);
  for (const v of VERSIERING) plant(v);
  for (const [x, y] of KRATTEN) ding('krat', (x + .5) * T, (y + 1) * T + 1, T + 3, 0, .97);
}
function tekenVeren() { for (const v of veren) ding('paddenstoel', v.x, v.y + 2, 62 * (1 + klem(v.sq, -.3, .5) * .4), 0, 1 - klem(v.sq, -.3, .5)); }

function tekenSterren(dt) {
  for (const s of sterren) {
    if (s.weg > 0) { s.weg -= dt; continue; }
    if (Math.hypot(h.x - s.x, h.y - 40 - s.y) < 40) { s.weg = 8; vonken(s.x, s.y); toon(880, 1320, .12, 'sine', .07); toon(1320, 1760, .14, 'sine', .05, .07); h.blij = .7; continue; }
    const y = s.y + Math.sin(tijd * 2.6 + s.x * .02) * 4, g = 30 + Math.sin(tijd * 4 + s.x) * 3;
    c.globalAlpha = .55; c.drawImage(gloed, s.x - g, y - g, g * 2, g * 2); c.globalAlpha = 1;
    c.save(); c.translate(s.x, y); c.scale(Math.cos(tijd * 1.8 + s.x * .01) * .2 + .8, 1); ding('ster', 0, 14, 29); c.restore();
  }
}
function tekenDeeltjes() {
  for (const p of deeltjes) {
    const k = p.leven / p.duur;
    if (p.s === 'stof') { const q = p.r * (1.7 + k * 1.6); c.globalAlpha = (1 - k) * .9; c.drawImage(pluis, p.x - q, p.y - q, q * 2, q * 2); }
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
function teken(dt = 0) {
  tekenAchtergrond();
  c.setTransform(S * dpr, 0, 0, S * dpr, -cam.x * S * dpr, -cam.y * S * dpr);
  tekenTerrein(); tekenVeren(); tekenSterren(dt); tekenFiguur(); for (const v of VOORAAN) plant(v); tekenDeeltjes(); tekenVoorgrond();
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
  if (l || r) setTimeout(hulpWeg, 2500);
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

const knopTraag = document.getElementById('traag'), knopGeluid = document.getElementById('geluid');
knopTraag.addEventListener('click', () => { traag = !traag; knopTraag.setAttribute('aria-pressed', traag); });
knopGeluid.addEventListener('click', () => { stil = !stil; knopGeluid.setAttribute('aria-pressed', !stil); geluidAan(); });
setTimeout(hulpWeg, 9000);

// ---------- Lus ----------
addEventListener('resize', maat);
let vorige = performance.now(), opgespaard = 0, gepauzeerd = false;
function lus(nu) {
  let dt = Math.min(.05, (nu - vorige) / 1000); vorige = nu;
  if (!gepauzeerd) {
    if (traag) dt *= .3;
    opgespaard += dt;
    while (opgespaard >= STAP) { stap(STAP); opgespaard -= STAP; }
  }
  teken(gepauzeerd ? 0 : dt);
  requestAnimationFrame(lus);
}
document.addEventListener('visibilitychange', () => { gepauzeerd = document.hidden; vorige = performance.now(); });
Promise.all(['robot', 'dingen', 'bomen', 'grond', 'wereld'].map(laadBeeld)).then(() => {
  klaarzetten(); maat();
  cam.x = klem(h.x - zicht.w * .4, 0, BREED * T - zicht.w); cam.y = Math.max(0, RIJ * T - zicht.h);
  vorige = performance.now(); requestAnimationFrame(lus);
}).catch(e => { hulp.textContent = 'De tekeningen laden niet. Herlaad de pagina.'; hulp.classList.remove('weg'); console.error(e); });

// voor automatische tests
window.__figuur = { h, inv, stap, druk, los, teken, STAP, cam, schaal: () => S, pauze: v => { gepauzeerd = v; } };
}
