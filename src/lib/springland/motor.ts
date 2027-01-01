// Springland: de spelmotor. Alleen regels en beweging, geen tekenwerk en geen DOM, zodat de testrobot elk level kan
// uitspelen (springland.test.ts). Tekenen: tekenen.ts. Het level zelf: src/data/springland.ts. Uitleg: docs/springland.md.
import type { SpringlandLevel } from '../../data/springland.ts'

/** Tegelmaat in wereldpunten, en de vaste tijdstap. */
export const T = 48, STAP = 1 / 120
/** Hoe lang de zweefsjaal per sprong draait, in seconden. */
const ZWEEF = 1.15

export type KlankNaam = 'sprong' | 'dubbel' | 'land' | 'stap' | 'veer' | 'remmen' | 'poef' | 'ster' | 'au' | 'plof' | 'kraak' | 'knap' | 'tandwiel'
  | 'vlag' | 'feest' | 'grom' | 'dreun' | 'zweef' | 'niet' | 'klem' | 'stamp' | 'zuig' | 'hik'
/** Wat het scherm moet weten (voorlezen voor wie niet leest). */
export type Gebeurtenis = 'au' | 'weer' | 'baas' | 'klem' | 'verslagen'

export interface MotorOpties {
  /** Vanzelf lopen: het robotje loopt en stopt zelf, een tik is springen; vallen kost niets. */
  vanzelf?: boolean
  /** Heeft het robotje de zweefsjaal al? */
  zweven?: boolean
  /** Heeft het figuurtje de dinosloffen om te stampen al? */
  stampen?: boolean
  klank?: (naam: KlankNaam, kracht?: number) => void
  opGebeurtenis?: (g: Gebeurtenis) => void
  opKlaar?: () => void
  /** Geen deeltjes (voor de testrobot). */
  stil?: boolean
  /** Wind van voren, ook bij stilstaan (Treinrennen): de sjaal waait altijd naar achteren. */
  tegenwind?: number
}
interface Lijf { x: number; y: number; w: number; h: number }
interface Plaat { soort: 'heen' | 'val'; x0: number; y0: number; dx: number; dy: number; per: number; fase: number; w: number; x: number; y: number; t: number; vy: number; valt: boolean; in: number }
export interface Deeltje { s: 'stof' | 'ring' | 'vonk' | 'snipper'; x: number; y: number; vx: number; vy: number; r: number; leven: number; duur: number; kl?: string; h?: number }

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
export const klem = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v

// ---------- Natuurkunde: snel en vergevingsgezind ----------
export const FYS = {
  max: 340, accGrond: 1700, accTegen: 3600, accLucht: 1300, accLuchtTegen: 2400,
  remGrond: 2600, remLucht: 500, zwOp: 2300, zwNeer: 3200, zweef: 0.55,
  sprong: 900, dubbel: 800, veer: 1350, maxVal: 1150, coyote: 0.1, buffer: 0.12
}

// ---------- Skelet: de maten in "bladpixels", de pixels van het blad met losse stukken ----------
export const W = .07                       // van bladpixels naar wereldpunten
export const DIJ = 175 * W, SCHEEN = 152 * W, ENKEL = 155 * W, HEUP = 470 * W, BOVENARM = 156 * W
const POSE0 = { vx: 2, vy: 0, vt: 0, ax: -2, ay: 0, at: 0, aF: 0, eF: .3, aB: 0, eB: .3, lean: 0, bob: 0, kop: 0, zak: 0, draai: 0 }
export function maakMotor(LV: SpringlandLevel, opt: MotorOpties = {}) {
  const AUTO = !!opt.vanzelf, kracht = !!opt.zweven, stampt = !!opt.stampen
  const klank = (naam: KlankNaam, k?: number) => opt.klank?.(naam, k)
  const gebeurt = (g: Gebeurtenis) => opt.opGebeurtenis?.(g)
  const klok = { t: 0 }
  // eigen toeval, zodat een level met dezelfde zetten altijd hetzelfde verloopt
  let zaad = 20261225
  const kans = () => (zaad = (zaad * 48271) % 2147483647) / 2147483647

  // het scherm: hoeveel wereldpunten er in beeld passen
  const scherm = { w: 1194, h: 834, S: 1 }, zicht = { w: 0, h: 0 }
  const cam = { x: 0, y: 0, kijk: 0, zoom: 1, steun: LV.start[1] * T, schok: 0 }
  function schaal() {
    const { w, h: hh } = scherm
    scherm.S = Math.min(Math.max(hh / (8.3 * T), w / (15.5 * T)), w / (11 * T)) * cam.zoom
    zicht.w = w / scherm.S; zicht.h = hh / scherm.S
  }
  schaal()

  const RIJ = LV.rijen, BREED = LV.breed
  const veld = [...Array(RIJ)].map(() => Array(BREED).fill(' '))
  for (const [a, b, top] of LV.grond) for (let x = a; x <= b; x++) for (let y = top; y < RIJ; y++) veld[y][x] = '#'
  for (const [x, y, n] of LV.planken) for (let i = 0; i < n; i++) veld[y][x + i] = '='
  const kratten = LV.kratten.map(([x, y]) => ({ x, y, weg: false }))
  for (const k of kratten) veld[k.y][k.x] = '#'
  // zwevende rotsblokken (plafonds en muren van een gang) en gebarsten stenen, die een stamp laat breken
  for (const [a, b, op, onder] of LV.blokken ?? []) for (let y = op; y <= onder; y++) for (let x = a; x <= b; x++) veld[y][x] = '#'
  const barsten = (LV.barsten ?? []).map(([x, y, n]) => ({ x, y, n, weg: false }))
  const zetBarst = (b: typeof barsten[number], weg: boolean) => { b.weg = weg; for (let i = 0; i < b.n; i++) veld[b.y][b.x + i] = weg ? ' ' : '#' }
  for (const b of barsten) zetBarst(b, false)
  const veren = LV.veren.map(([x, y]) => ({ x: x * T, y: y * T, sq: 0, sqv: 0 }))
  const START = { x: LV.start[0] * T, y: LV.start[1] * T }

  const cel = (cx: number, cy: number) => (cx < 0 || cx >= BREED) ? '#' : (cy < 0 || cy >= RIJ) ? ' ' : veld[cy][cx]
  const vast = (cx: number, cy: number) => cel(cx, cy) === '#'
  const steun = (cx: number, cy: number) => { const c = cel(cx, cy); return c === '#' || c === '='; }

  const h = {
    x: START.x, y: START.y, vx: 0, vy: 0, w: 30, h: 68, grond: true, facing: 1,
    coyote: 0, buffer: 0, gezicht: 'gewoon', ant: 0, antv: 0, rek: 0, rekv: 0, hoofd: 0, hoofdv: 0, sleutel: 0, vorigeVx: 0, vorigeVy: 0, keer: 1, blij: 0,
    sprongen: 0, gesneden: true, veer: false, druk: false,
    sq: 0, sqv: 0, sx: 1, sy: 1, fase: 0, idle: 0, landT: 0, landDuur: 0.2, landK: 0,
    spin: 0, spint: false, skid: false, muur: 0, knipper: 0, oog: 1, blinkT: 2,
    kuif: 0, kuifv: 0, grondMix: 1, heupY: -24, pose: { ...POSE0 }, veilig: { ...START },
    sjaal: [] as { x: number; y: number; a: number; w: number }[], golf: 0, plaat: -1, stun: 0, stamp: 0, stampT: 0, stampWil: 0, stampNa: 0, slof: 0, zweeft: false, zweefT: 0, wacht: false, wachtT: 0, stofT: 0, balans: false, mondT: 0, voetVast: false, leanOud: 0
  }
  for (let i = 0; i < 13; i++) h.sjaal.push({ x: h.x - 6 - i * 3, y: h.y - 54, a: 2.1, w: 0 })

  const inv = { l: false, r: false, sp: false }

  function beweegX(o: Lijf, dx: number) {
    o.x += dx
    const hw = o.w / 2, y0 = Math.floor((o.y - o.h) / T), y1 = Math.floor((o.y - 0.5) / T)
    if (dx > 0) { const cx = Math.floor((o.x + hw) / T); for (let cy = y0; cy <= y1; cy++) if (vast(cx, cy)) { o.x = cx * T - hw - 0.01; return true; } }
    else if (dx < 0) { const cx = Math.floor((o.x - hw) / T); for (let cy = y0; cy <= y1; cy++) if (vast(cx, cy)) { o.x = (cx + 1) * T + hw + 0.01; return true; } }
    return false
  }
  function beweegY(o: Lijf, dy: number) {
    const oud = o.y; o.y += dy
    const hw = o.w / 2 - 0.5, x0 = Math.floor((o.x - hw) / T), x1 = Math.floor((o.x + hw) / T)
    if (dy > 0) {
      const cy = Math.floor(o.y / T)
      for (let cx = x0; cx <= x1; cx++) { const c = cel(cx, cy); if (c === '#' || (c === '=' && oud <= cy * T + 0.5)) { o.y = cy * T; return 'grond'; } }
    } else if (dy < 0) {
      const cy = Math.floor((o.y - o.h) / T)
      for (let cx = x0; cx <= x1; cx++) if (vast(cx, cy)) { o.y = (cy + 1) * T + o.h; return 'plafond'; }
    }
    return null
  }

  // ---------- Deeltjes ----------
  const deeltjes: Deeltje[] = []
  function stof(x: number, y: number, n: number, kracht = 1, richting = 0) {
    if (opt.stil) return
    for (let i = 0; i < n; i++) {
      const a = Math.PI + kans() * Math.PI
      deeltjes.push({ s: 'stof', x: x + (kans() - .5) * 14, y: y - 2, vx: Math.cos(a) * 60 * kracht + richting * 70, vy: Math.sin(a) * 40 * kracht - 10,
        r: 4 + kans() * 5 * kracht, leven: 0, duur: .35 + kans() * .3 })
    }
  }
  function ring(x: number, y: number) {
    if (opt.stil) return
    deeltjes.push({ s: 'ring', x, y, vx: 0, vy: 0, r: 8, leven: 0, duur: .35 })
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; deeltjes.push({ s: 'vonk', x, y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, r: 4, leven: 0, duur: .45 }); }
  }
  function vonken(x: number, y: number) { if (opt.stil) return; for (let i = 0; i < 9; i++) { const a = kans() * Math.PI * 2; deeltjes.push({ s: 'vonk', x, y, vx: Math.cos(a) * (70 + kans() * 190), vy: Math.sin(a) * (70 + kans() * 170) - 70, r: 3 + kans() * 3, leven: 0, duur: .4 + kans() * .25 }); } }
  function poef(x: number, y: number) {
    if (opt.stil) return
    for (let i = 0; i < 14; i++) { const a = kans() * Math.PI * 2, v = 60 + kans() * 120; deeltjes.push({ s: 'stof', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 6 + kans() * 7, leven: 0, duur: .5 }); }
    for (let i = 0; i < 6; i++) { const a = kans() * Math.PI * 2; deeltjes.push({ s: 'vonk', x, y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, r: 5, leven: 0, duur: .6 }); }
  }

  // ---------- Spel: hartjes, vlaggetjes, tandwielen ----------
  const MAXHART = AUTO ? 5 : 3
  const spel = { harten: MAXHART, sterren: 0, tandwielen: 0, tijd: 0, bezig: false, klaar: false, klaarT: 0, getoond: false, gemeld: false, vlag: -1, keren: 0 }
  const vlaggen = LV.vlaggen.map(([x, y]) => ({ x: x * T, y: y * T, op: 0, aan: false }))
  const doornen = LV.doornen.map(([x, w, y]) => ({ x: (x + w / 2) * T, y: y * T, w: w * T, weg: false }))
  const tandwielen = LV.tandwielen.map(([x, y]) => ({ x: x * T, y: y * T, weg: false }))
  const sterren = LV.sterren.map(([x, y]) => ({ x: x * T, y: y * T, weg: false }))
  const POORT = LV.poort ? { x: LV.poort[0] * T, y: LV.poort[1] * T } : null

  // overgang: een ronde opening die op het robotje dichtgaat en weer opent
  const wis = { t: 0, fase: 0, daarna: (() => {}) as () => void }
  function wissel(daarna: () => void) { if (!wis.fase) { wis.fase = 1; wis.t = 0; wis.daarna = daarna; } }
  function wisselStap(dt: number) {
    if (!wis.fase) return false
    wis.t += dt / (wis.fase === 1 ? .32 : .38)
    if (wis.t < 1) return wis.fase === 1
    if (wis.fase === 1) { wis.fase = 2; wis.t = 0; wis.daarna(); } else wis.fase = 0
    return false
  }
  function zetNeer(x: number, y: number) {
    Object.assign(h, { zweeft: false, stamp: 0, stampWil: 0, stampNa: 0, x, y, vx: 0, vy: 0, knipper: 1.1, spint: false, spin: 0, grond: true, plaat: -1, stun: 0, sprongen: 0, facing: 1, druk: false })
    cam.steun = y; cam.kijk = 0; cam.x = klem(x - zicht.w * .45, 0, BREED * T - zicht.w); cam.y = Math.min(y - zicht.h * .64, RIJ * T - zicht.h)
    for (const p of platen) if (p.soort === 'val') plaatTerug(p)
  }
  function naarVeilig() { zetNeer(h.veilig.x, h.veilig.y); poef(h.x, h.y - 30); klank('poef'); }
  function naarVlag() {
    const v = vlaggen[spel.vlag]; spel.harten = MAXHART; spel.keren++
    zetNeer(v ? v.x + 10 : START.x, v ? v.y : START.y); h.veilig = { x: h.x, y: h.y }
    for (const b of wolbollen) Object.assign(b, { x: b.x0, y: b.vloer, vy: 0, plat: 0, weg: false })
    for (const b of hommels) b.weg = 0
    for (const d of doornen) d.weg = false
    for (const k of kratten) { k.weg = false; veld[k.y][k.x] = '#'; }
    for (const b of barsten) zetBarst(b, false)
    for (const d of druipers) Object.assign(d, { staat: 0, t: 0, y: d.y0, vy: 0, in: 1 })
    Object.assign(jacht, { aan: false, klaar: false, x: 0, y: 0, vy: 0 }); baasTerug()
    poef(h.x, h.y - 30); klank('poef')
  }
  function raak(vanX: number) {
    if (h.knipper > 0 || spel.klaar || wis.fase) return
    gebeurt('au'); h.zweeft = false; h.stamp = 0; h.stampNa = 0; spel.harten--; klank('au'); cam.schok = .5; poefKleur(h.x, h.y - 40, ['#e8455a', '#ffd9c2'], 8)
    Object.assign(h, { knipper: 1.5, stun: .28, spint: false, spin: 0, vx: (h.x < vanX ? -1 : 1) * 260, vy: -430, grond: false, gesneden: true, sprongen: 1, coyote: 0, sq: -.2 })
    if (spel.harten <= 0) { gebeurt('weer'); wissel(naarVlag); }
  }
  function dingenStap(dt: number) {
    const my = h.y - 40
    for (const s of sterren) if (!s.weg && Math.abs(h.x - s.x) < 42 && Math.hypot(h.x - s.x, my - s.y) < 42) { s.weg = true; spel.sterren++; vonken(s.x, s.y); klank('ster'); h.blij = .7; }
    for (const s of tandwielen) if (!s.weg && Math.hypot(h.x - s.x, my - s.y) < 52) { s.weg = true; spel.tandwielen++; ring(s.x, s.y); vonken(s.x, s.y); vonken(s.x, s.y); klank('tandwiel'); h.blij = 1.6; }
    vlaggen.forEach((v, i) => {
      if (!v.aan && i > spel.vlag && h.x > v.x - 16 && h.x < v.x + 400 && Math.abs(h.y - v.y) < 190) { v.aan = true; spel.vlag = i; spel.harten = MAXHART; vonken(v.x + 20, v.y - 90); klank('vlag'); h.blij = 1.2; }
      v.op = lerp(v.op, v.aan ? 1 : 0, 1 - Math.exp(-dt * 6))
    })
    for (const d of doornen) if (!d.weg && Math.abs(h.x - d.x) < d.w / 2 - 2 && h.y > d.y - d.w * .29 + 12 && h.y < d.y + 6) raak(h.x + Math.sign(h.vx || h.facing))
    if (POORT && !spel.klaar && h.x > POORT.x - 60 && h.grond) { spel.klaar = true; klank('feest'); }
    if (spel.klaar) {
      spel.klaarT += dt; h.blij = 1
      if ((!POORT || (h.x >= POORT.x - 8 && h.x <= POORT.x + 28)) && h.grond && spel.klaarT < 2.4) Object.assign(h, { vx: 0, facing: 1, vy: -430, gesneden: true, grond: false, sq: -.2 })
      if (kans() < dt * 26) poefKleur((POORT ?? h).x + (kans() - .5) * 320, (POORT ?? h).y - 190 - kans() * 90, ['#ffd23e', '#e8455a', '#35b5a6', '#8f6bd8', '#ff8a3d'], 1, true)
      if (spel.klaarT > 2.2 && !spel.getoond) { spel.getoond = true; opt.opKlaar?.(); }
    }
  }
  function poefKleur(x: number, y: number, kleuren: string[], n: number, regen = false) {
    if (opt.stil) return
    for (let i = 0; i < n; i++) {
      const a = kans() * Math.PI * 2, v = 80 + kans() * 180
      deeltjes.push({ s: 'snipper', x, y, vx: regen ? (kans() - .5) * 90 : Math.cos(a) * v, vy: regen ? 30 : Math.sin(a) * v - 60, r: 4 + kans() * 4, leven: 0, duur: regen ? 1.8 : .7, kl: kleuren[Math.floor(kans() * kleuren.length)], h: a })
    }
  }

  // ---------- Hangplanken ----------
  const platen: Plaat[] = LV.platen.map((p) => ({ soort: p.soort, x0: p.x * T, y0: p.y * T, dx: (p.dx || 0) * T, dy: (p.dy || 0) * T, per: p.per || 1, fase: p.fase || 0, w: p.n * T, x: p.x * T, y: p.y * T, t: 0, vy: 0, valt: false, in: 1 }))
  function plaatTerug(p: Plaat) { Object.assign(p, { x: p.x0, y: p.y0, t: 0, vy: 0, valt: false, in: 0 }); }
  function platenStap(dt: number) {
    platen.forEach((p, i) => {
      const op = h.plaat === i && h.grond; let nx = p.x, ny = p.y
      if (p.soort === 'heen') { const s = .5 - .5 * Math.cos((klok.t / p.per + p.fase) * Math.PI * 2); nx = p.x0 + p.dx * s; ny = p.y0 + p.dy * s; }
      else {
        p.in = Math.min(1, p.in + dt * 3)
        if ((op || p.t > 0) && !p.valt) { if (!p.t) klank('kraak'); p.t += dt; if (p.t > (AUTO ? 1.6 : .55)) { p.valt = true; klank('knap'); } }
        if (p.valt) { p.t += dt; p.vy = Math.min(p.vy + 1500 * dt, 900); ny = p.y + p.vy * dt; if (p.t > 3) { plaatTerug(p); return; } }
      }
      const ex = nx - p.x, ey = ny - p.y; p.x = nx; p.y = ny
    // vanzelf lopen: op het randje blijven staan in plaats van door te glijden
    if (AUTO && h.wacht && h.grond && h.vx > 0 && (h.plaat >= 0 ? platen[h.plaat].x + platen[h.plaat].w - h.x < 16 : kolomDiepte(h.x + 14, h.y - 4) > h.y + 3.2 * T)) h.vx = 0
      if (op) { if (ex) beweegX(h, ex); h.y += ey; }
    })
  }
  function plaatOnder(oud: number) {
    for (let i = 0; i < platen.length; i++) { const p = platen[i]; if (oud <= p.y + 5 && h.y >= p.y - .01 && h.x > p.x - 9 && h.x < p.x + p.w + 9) return i; }
    return -1
  }

  // ---------- Beestjes ----------
  const wolbollen = [...LV.wolbollen.map((w) => ({ w, stekel: false })), ...(LV.stekels ?? []).map((w) => ({ w, stekel: true }))].map(({ w: [a, b, y, springt], stekel }) => ({ stekel, x0: (a + b) / 2 * T, a: a * T, b: b * T, x: (a + b) / 2 * T, vloer: y * T, y: y * T, vy: 0, dir: -1, keer: -1, fase: a, springt: !!springt, wacht: 1, plat: 0, weg: false }))
  const hommels = LV.hommels.map(([x, y, ux, uy, per], i) => ({ x0: x * T, y0: y * T, ux: ux * T, uy: uy * T, per, fase: i * .37, x: x * T, y: y * T, weg: 0, val: 0 }))
  /** Van boven op een beestje? Dan stuiter je; anders kost het een hartje. Op stekels helpt alleen een stamp. */
  function bots(b: { x: number; stekel?: boolean }, midY: number, r: number) {
    if (Math.abs(h.x - b.x) > r + 13 || h.y < midY - r || h.y - h.h + 8 > midY + r) return false
    if (h.stamp === 2) return true
    if (h.vy > 0 && h.y < midY + r * .55 && (!b.stekel || AUTO)) {
      Object.assign(h, { y: midY - r, vy: inv.sp ? -860 : -600, sprongen: 1, veer: true, gesneden: true, grond: false, spint: false, spin: 0, sq: -.24, sqv: 0, blij: .6 })
      return true
    }
    raak(b.x); return false
  }
  const pluisKleur = LV.wereld === 'dinovallei' ? ['#e88a3c', '#45b0a2'] : ['#9a58b0', '#7b3f96']
  const plet = (b: typeof wolbollen[number]) => { b.plat = .42; stof(b.x, b.y, 6, 1); poefKleur(b.x, b.y - 20, b.stekel ? ['#5c8fc4', '#f2c24b'] : pluisKleur, 7); klank('plof') }
  function beestenStap(dt: number) {
    for (const b of wolbollen) {
      if (b.weg) continue
      if (b.plat > 0) { b.plat -= dt; if (b.plat <= 0) b.weg = true; continue; }
      if (Math.abs(b.x - h.x) > 1100) continue
      b.x += b.dir * 64 * dt; b.fase += dt * 2.2; if (b.x < b.a + 24) b.dir = 1; if (b.x > b.b - 24) b.dir = -1
      b.keer = klem(b.keer + b.dir * dt * 9, -1, 1)
      if (b.springt && b.y >= b.vloer) { b.wacht -= dt; if (b.wacht <= 0) { b.wacht = 1.05; b.vy = -640; } }
      b.vy += 1900 * dt; b.y = Math.min(b.vloer, b.y + b.vy * dt); if (b.y >= b.vloer && b.vy > 0) b.vy = 0
      if (bots(b, b.y - 27, 25)) plet(b)
    }
    for (const b of hommels) {
      if (b.weg > 0) { b.weg -= dt; b.val += dt; if (b.weg <= 0) poef(b.x0, b.y0); continue; }
      const a = (klok.t / b.per + b.fase) * Math.PI * 2; b.x = b.x0 + Math.cos(a) * b.ux; b.y = b.y0 + Math.sin(a) * b.uy
      if (Math.abs(b.x - h.x) < 90 && bots(b, b.y, 22)) { b.weg = 2.6; b.val = 0; poefKleur(b.x, b.y, ['#ffc93e', '#5a2348'], 6); klank('plof'); }
    }
  }

  // ---------- Druipstenen: ze trillen als je eraan komt en vallen dan ----------
  interface Druiper { x: number; y0: number; y: number; vy: number; ver: number; staat: 0 | 1 | 2 | 3; t: number; in: number; eenmalig?: boolean }
  const druipers: Druiper[] = (LV.druipers ?? []).map(([x, y], i) => ({ x: x * T, y0: y * T, y: y * T, vy: 0, ver: i % 2 ? 95 : 150, staat: 0, t: 0, in: 1 }))
  const DRUIP = 78                                      // hoe lang een druipsteen is
  function druipStap(dt: number) {
    for (let i = druipers.length - 1; i >= 0; i--) {
      const d = druipers[i]; d.in = Math.min(1, d.in + dt * 2.4)
      if (d.staat === 0) { if (Math.abs(h.x - d.x) < d.ver && h.y > d.y0 && h.y < d.y0 + 9 * T && !spel.klaar) { d.staat = 1; d.t = 0; klank('kraak'); } continue; }
      d.t += dt
      if (d.staat === 1) { if (kans() < dt * 14) stof(d.x, d.y + 8, 1, .5); if (d.t > (d.eenmalig ? .8 : .42)) { d.staat = 2; d.vy = 60; } continue; }
      if (d.staat === 2) {
        d.vy = Math.min(d.vy + 2400 * dt, 1000); d.y += d.vy * dt
        if (!AUTO && Math.abs(h.x - d.x) < 28 && h.y > d.y + 20 && h.y - h.h + 10 < d.y + DRUIP) raak(d.x)
        if (d.y + DRUIP >= kolomDiepte(d.x, d.y0 + 8) || d.y > RIJ * T + 200) { d.staat = 3; d.t = 0; stof(d.x, d.y + DRUIP, 6, 1.2); poefKleur(d.x, d.y + DRUIP - 14, LV.omgeving === 'vulkaan' ? ['#6a4460', '#f2832e'] : ['#8c7bd0', '#b9acf0'], 8); if (Math.abs(h.x - d.x) < 700) klank('knap'); if (d.eenmalig) druipers.splice(i, 1); }
      } else if (d.t > 3.2 && Math.abs(h.x - d.x) > 190) Object.assign(d, { staat: 0, t: 0, y: d.y0, vy: 0, in: 0 })
    }
  }

  // ---------- De kracht van de Dinovallei: de dinostamp ----------
  /** Even hangen in de lucht, dan recht naar beneden: een klap die gebarsten stenen en kisten breekt en beestjes plet. */
  function stamp() { if (stampt) h.stampWil = .18; }
  function stampStap(dt: number) {
    h.stampWil -= dt; h.slof = h.stamp ? .35 : Math.max(0, h.slof - dt)
    if (h.stampNa > 0) { h.stampNa -= dt; if (h.grond) h.stampNa = 0; else if (h.stampNa <= 0) h.stampWil = .05; }
    if (h.stampWil > 0 && !h.stamp && h.stun <= 0 && !spel.klaar && !(baas.aan && baas.fase === 'intro')) {
      h.stampWil = 0
      // vanaf de grond: eerst een hupje, dan de stamp
      if (h.grond) { springOp(700); h.gesneden = true; h.stampNa = .2; return; }
      Object.assign(h, { stamp: 1, stampT: .14, stampNa: 0, spint: false, spin: 0, zweeft: false, gesneden: true, veer: false, sq: -.3, sqv: 0 }); klank('dubbel')
    }
    if (!h.stamp) return
    h.sprongen = 2
    if (h.stamp === 1) { h.stampT -= dt; h.vy = -70; h.vx *= Math.exp(-dt * 14); if (h.stampT <= 0) h.stamp = 2; }
    if (h.stamp === 2) { h.vy = 1250; h.vx = klem(h.vx, -110, 110); }
  }
  function inslag() {
    h.stamp = 0; cam.schok = Math.max(cam.schok, .75); klank('stamp'); klank('dreun'); h.sq = .42; h.sqv = 0
    stof(h.x - 20, h.y, 7, 1.9, -1); stof(h.x + 20, h.y, 7, 1.9, 1); ring(h.x, h.y - 6)
    const rij = Math.round(h.y / T)
    for (const b of barsten) if (!b.weg && b.y === rij && h.x > b.x * T - 18 && h.x < (b.x + b.n) * T + 18) {
      zetBarst(b, true); h.grond = false; h.vy = 120; klank('knap'); h.blij = .8
      for (let i = 0; i < b.n; i++) { poefKleur((b.x + i + .5) * T, (b.y + .5) * T, ['#e3b368', '#b9793f', '#fff0c8'], 9); stof((b.x + i + .5) * T, (b.y + .6) * T, 4, 1.4); }
    }
    for (const k of kratten) if (!k.weg && Math.abs((k.x + .5) * T - h.x) < 1.7 * T && (k.y === rij || k.y === rij - 1)) { k.weg = true; veld[k.y][k.x] = ' '; poefKleur((k.x + .5) * T, (k.y + .5) * T, ['#d9823b', '#b4602a'], 9); klank('knap'); if (k.y === rij) h.grond = false; }
    for (const b of wolbollen) if (!b.weg && b.plat <= 0 && Math.abs(b.x - h.x) < 2.4 * T && Math.abs(b.y - h.y) < 50) plet(b)
  }
  const opBarst = () => barsten.find((b) => !b.weg && h.x > b.x * T - 6 && h.x < (b.x + b.n) * T + 6 && h.y <= b.y * T + 2 && h.y > (b.y - 5) * T)
  /** Vanzelf lopen: boven een gebarsten steen of de volle stofzak stampt het figuurtje vanzelf. */
  const autoStamp = () => stampt && !h.stamp && !h.grond && h.vy > -40 && (!!opBarst() || (baas.aan && baas.fase === 'vol' && Math.abs(h.x - baas.x) < 80))

  // ---------- De achtervolging: een reusachtige wolbol ----------
  const jacht = { aan: false, klaar: false, x: 0, y: 0, vy: 0, r: 98, hoek: 0, rust: 0 }
  function jachtStap(dt: number) {
    const J = LV.jacht, b = jacht; if (!J) return
    if (!b.aan) {
      if (!b.klaar && h.x > J.start * T && h.x < J.put * T) { Object.assign(b, { aan: true, x: h.x - J.terug * T, y: -60, vy: 0, rust: .7 }); klank('grom'); }
      return
    }
    const d = (h.x - b.x) / T, v = AUTO ? (d > 7 ? 330 : d > 4.6 ? 120 : 0) : d > 7.5 ? 400 : d > 5 ? 330 : d > 3.6 ? 292 : 246
    if (b.rust > 0 && b.y > 300) b.rust -= dt                                  // na de plof kijkt hij eerst even boos
    else if (b.y > 0) { b.x += v * dt; b.hoek += v * dt / b.r; }
    // zo groot dat hij over smalle kuilen heen rolt
    let vloer = 1e9
    for (let cx = Math.floor((b.x - 78) / T); cx <= Math.floor((b.x + 78) / T); cx++) for (let cy = 0; cy < RIJ; cy++) if (vast(cx, cy) && !kratten.some(k => k.x === cx && k.y === cy)) { vloer = Math.min(vloer, cy * T); break; }
    if (b.x > J.put * T) vloer = 1e9
    b.vy += 2100 * dt; const vy = b.vy; b.y += vy * dt
    if (b.y + b.r > vloer) {
      b.y = Math.max(vloer - b.r, b.y - (520 + Math.max(0, vy)) * dt)          // een trede klimt hij vlot op
      if (vy > 260) { cam.schok = Math.min(1, vy / 900); klank('dreun'); stof(b.x, vloer, 10, 1.8); } b.vy = 0
    }
    if (kans() < dt * 22) stof(b.x - 40, b.y + b.r, 1, 1.1, -1)
    cam.schok = Math.max(cam.schok, klem(.34 - Math.abs(d) * .035, 0, .3))
    for (const k of kratten) if (!k.weg && Math.abs((k.x + .5) * T - b.x) < b.r + 14 && (k.y + 1) * T > b.y - b.r) { k.weg = true; veld[k.y][k.x] = ' '; poefKleur((k.x + .5) * T, (k.y + .5) * T, ['#d9823b', '#b4602a'], 9); klank('knap'); }
    for (const q of doornen) if (!q.weg && Math.abs(q.x - b.x) < b.r && Math.abs(q.y - b.y) < 200) { q.weg = true; poefKleur(q.x, q.y - 12, ['#7c2038', '#c99a63'], 8); }
    if (b.y > RIJ * T + 400) { b.aan = false; b.klaar = true; cam.schok = 1; klank('dreun'); klank('vlag'); h.blij = 2; return; }
    if (Math.hypot(h.x - b.x, h.y - 40 - b.y) < b.r + 14 && !wis.fase) { h.knipper = 0; raak(b.x); wissel(naarVlag); }
  }

  // ---------- De eindbaas: Krokoniet, een nietmachine-krokodil ----------
  // Hij doet een rijtje aanvallen en loopt dan vast ("klem"): alleen dan heeft een sprong op zijn kop zin.
  const BL = 122, BH = 104
  type Fase = 'slaap' | 'intro' | 'schiet' | 'rol' | 'sprong' | 'klem' | 'geraakt' | 'weg' | 'zuig' | 'blaas' | 'vol'
  const ZUIG = LV.baas?.soort === 'zuigorex'
  const PLAN: Fase[][] = ZUIG ? (AUTO ? [['blaas', 'zuig', 'vol'], ['zuig', 'vol']] : [['blaas', 'zuig', 'vol'], ['sprong', 'blaas', 'zuig', 'vol'], ['blaas', 'sprong', 'zuig', 'blaas', 'sprong', 'zuig', 'vol']]) : AUTO ? [['schiet', 'klem'], ['sprong', 'klem']] : [['schiet', 'rol', 'klem'], ['sprong', 'rol', 'schiet', 'klem'], ['rol', 'sprong', 'schiet', 'rol', 'klem']]
  const baas = { aan: false, klaar: false, x: 0, y: 0, vy: 0, dir: -1, keer: -1, fase: 'slaap' as Fase, t: 0, nr: 0, hits: 0, nodig: PLAN.length, bek: 0, wiel: 0, zak: 0, schoten: 0, lucht: false, flits: 0, vulling: 0, draai: 0 }
  const nieten: { x: number; y: number; vx: number; weg: boolean; hup?: number }[] = []
  const golven: { x: number; vx: number; t: number; weg: boolean }[] = []
  const bVloer = LV.baas ? LV.baas.rij * T : 0
  function baasTerug() { Object.assign(baas, { aan: false, klaar: false, fase: 'slaap', t: 0, nr: 0, hits: 0, bek: 0, zak: 0, dir: -1, keer: -1, lucht: false, vy: 0, flits: 0, vulling: 0, draai: 0 }); for (let i = druipers.length - 1; i >= 0; i--) if (druipers[i].eenmalig) druipers.splice(i, 1); nieten.length = 0; golven.length = 0; }
  function baasFase(f: Fase) { Object.assign(baas, { fase: f, t: 0, schoten: 0, lucht: false }); if (f === 'schiet' || f === 'rol' || f === 'sprong' || f === 'zuig' || f === 'blaas') baas.dir = h.x < baas.x ? -1 : 1; if (f === 'klem' || f === 'vol') { klank(f === 'vol' ? 'hik' : 'klem'); gebeurt('klem'); } }
  function baasVolgende() { const rij = PLAN[Math.min(baas.hits, PLAN.length - 1)]; baas.nr = (baas.nr + 1) % rij.length; baasFase(rij[baas.nr]); }
  function baasRichting() {
    const b = baas, dx = b.x - h.x, ver = Math.abs(dx)
    if (b.fase === 'klem' || b.fase === 'vol') { if (!h.grond) return ver < 20 ? 0 : Math.sign(dx); h.wacht = ver < BL + 60; return h.wacht ? 0 : Math.sign(dx); }
    h.wacht = nieten.some((n) => !n.weg && Math.abs(n.x - h.x) < 190) || golven.some((g) => !g.weg && Math.abs(g.x - h.x) < 170)
    return ver < 330 && h.grond && !h.wacht && h.x > LV.baas!.van * T + 60 && h.x < LV.baas!.tot * T - 60 ? -Math.sign(dx) : 0
  }
  /** Zuigorex, een stofzuiger-tyrannosaurus: hij slorpt alles op, blaast stofpluisjes en springt tot er stenen vallen.
   *  Is zijn stofzak vol, dan krijgt hij de hik: alleen een dinostamp op de zak werkt dan. */
  const ZB = 104, ZH = 138
  function zuigStap(dt: number) {
    const A = LV.baas!, b = baas
    if (!b.aan) { if (!b.klaar && h.x > (A.van + 5) * T) { Object.assign(b, { aan: true, x: (A.tot - 4) * T, y: -160, vy: 0 }); baasFase('intro'); klank('grom'); gebeurt('baas'); } return; }
    const li = A.van * T + ZB + 16, re = A.tot * T - ZB - 16, snel = 1 + b.hits * .14
    h.x = klem(h.x, A.van * T + 18, A.tot * T - 18)
    b.t += dt; b.flits = Math.max(0, b.flits - dt); b.keer = klem(b.keer + b.dir * dt * 7, -1, 1)
    let bek = 0, zak = Math.sin(klok.t * 3) * .05, vul = b.vulling
    const loop = (v: number) => { b.x = klem(b.x + v * dt, li, re); b.wiel += Math.abs(v) * dt / 40 }
    if (b.fase !== 'weg') {
      b.vy += 2300 * dt; b.y += b.vy * dt
      if (b.y >= bVloer) {
        if (b.vy > 300) { cam.schok = .9; klank('dreun'); stof(b.x - 70, bVloer, 7, 1.6, -1); stof(b.x + 70, bVloer, 7, 1.6, 1); zak = .8
          if (b.fase === 'sprong') for (const d of b.hits > 1 ? [-170, 0, 170] : [-110, 110]) druipers.push({ x: klem(h.x + d + (kans() - .5) * 50, A.van * T + 50, A.tot * T - 50), y0: bVloer - 9.4 * T, y: bVloer - 9.4 * T, vy: 0, ver: 1e9, staat: 1, t: -kans() * .25, in: 0, eenmalig: true }) }
        b.y = bVloer; b.vy = 0
      }
    }
    if (b.fase === 'intro') { if (b.t > .9 && b.t < 1.6) bek = .8 + Math.sin(b.t * 30) * .2; if (b.t > 1.9) { b.nr = 0; baasFase(PLAN[0][0]); } }
    else if (b.fase === 'blaas') {
      const n = AUTO ? 1 : 2 + Math.min(2, b.hits), eerst = .8 / snel, tussen = .72 / snel, u = b.t - eerst - b.schoten * tussen
      bek = b.schoten < n ? .3 + .5 * klem(1 + u / tussen, 0, 1) : .1; if (b.schoten < n) zak = .35
      if (b.schoten < n && u >= 0) { nieten.push({ x: b.x + b.dir * (ZB + 20), y: bVloer - 80, vx: b.dir * (AUTO ? 165 : 250 * snel), weg: false, hup: 0 }); b.schoten++; b.bek = 1.2; b.flits = .05; klank('plof'); }
      if (b.schoten >= n && u > .5) baasVolgende()
    } else if (b.fase === 'zuig') {
      const aanloop = .7 / snel, duur = aanloop + (AUTO ? 1.6 : 2.3); bek = b.t < aanloop ? .3 : 1 + Math.sin(b.t * 40) * .12
      if (b.t > aanloop && b.t - dt <= aanloop) klank('zuig')
      if (b.t > aanloop) {
        vul = klem(b.vulling + dt * .8, 0, 1); loop(b.dir * (AUTO ? 12 : 46) * snel); cam.schok = Math.max(cam.schok, .22)
        // je wordt naar de zuigmond getrokken; weglopen lukt net
        if ((h.x - b.x) * b.dir > 0 && h.stun <= 0) beweegX(h, -b.dir * (AUTO ? 40 : 165 + b.hits * 18) * dt)
        if (kans() < dt * 40 && !opt.stil) deeltjes.push({ s: 'stof', x: b.x + b.dir * (ZB + 60 + kans() * 380), y: bVloer - 6 - kans() * 170, vx: -b.dir * 640, vy: 0, r: 3 + kans() * 5, leven: 0, duur: .5 })
      }
      if (b.t > duur) baasVolgende()
    } else if (b.fase === 'sprong') {
      zak = b.t < .55 ? klem(b.t / .4, 0, 1) : 0
      if (b.t > .55 && !b.lucht) { b.lucht = true; b.vy = -820; klank('veer'); }
      if (b.lucht && b.y < bVloer) loop(klem(h.x - b.x, -160, 160))
      if (b.lucht && b.y >= bVloer && b.t > 2.5) baasVolgende()
    } else if (b.fase === 'vol') {
      const hik = (b.t * 1.5) % 1; vul = 1; zak = hik < .2 ? -.35 : .15; if (Math.floor(b.t * 1.5) !== Math.floor((b.t - dt) * 1.5)) { klank('hik'); stof(b.x + b.dir * ZB, bVloer - 86, 2, .8, b.dir) }
      if (b.t > (AUTO ? 8 : 4.6)) { b.vulling = .2; vul = .2; baasVolgende(); }
    } else if (b.fase === 'geraakt') {
      zak = klem(1 - b.t * 2, 0, 1) * 1.5; vul = 0; bek = .9
      if (kans() < dt * 26) stof(b.x - b.dir * 30 + (kans() - .5) * 90, b.y - 120, 1, 2.2)
      if (b.t > 1.2) { if (b.hits >= b.nodig) { baasFase('weg'); klank('grom'); } else { b.nr = -1; baasVolgende(); } }
    } else if (b.fase === 'weg') {                                   // hij loopt leeg en vliegt weg als een ballon
      const u = b.t; b.draai = Math.sin(u * 7) * .5 + Math.max(0, u - .8) * 5; b.y = bVloer - Math.max(0, u - .25) ** 2 * 300; b.x += Math.cos(u * 9) * 420 * dt; bek = 1; vul = klem(.3 - u * .2, 0, 1)
      if (kans() < dt * 50) poefKleur(b.x + (kans() - .5) * 120, b.y - 40 - kans() * 80, ['#45b0a2', '#ffd23e', '#e8455a', '#fff4e2'], 2)
      if (kans() < dt * 30) stof(b.x, b.y - 30, 2, 2)
      if (u > 1.9) { b.aan = false; b.klaar = true; cam.schok = 1; klank('dreun'); klank('feest'); spel.klaar = true; gebeurt('verslagen'); return; }
    }
    b.vulling = lerp(b.vulling, vul, 1 - Math.exp(-dt * 6)); b.bek = lerp(b.bek, bek, 1 - Math.exp(-dt * 18)); b.zak = lerp(b.zak, zak, 1 - Math.exp(-dt * 16))
    // aanraken: boven op zijn rug stuiter je, maar alleen een stamp op de volle zak telt
    const top = b.y - ZH - b.vulling * 16, open = b.fase === 'vol' || b.fase === 'geraakt', bereik = open ? ZB + 14 : (h.x - b.x) * b.dir > 0 ? 168 : ZB   // zijn kop steekt ver uit
    if (b.fase !== 'weg' && b.fase !== 'intro' && Math.abs(h.x - b.x) < bereik && h.y > top && h.y - h.h < b.y) {
      if (h.vy > 0 && h.y < top + 52) {
        const raakt = b.fase === 'vol' && h.stamp === 2, zij = h.x < b.x ? -1 : 1
        Object.assign(h, { y: top, vy: raakt ? -780 : -680, vx: zij * (raakt ? 260 : b.fase === 'vol' ? 30 : 260), stamp: 0, stampNa: 0, sprongen: 1, veer: true, gesneden: true, grond: false, spint: false, spin: 0, sq: -.26, sqv: 0 })
        if (raakt) { b.hits++; b.flits = .3; baasFase('geraakt'); nieten.length = 0; cam.schok = .9; h.blij = 1.4; h.knipper = 0; klank('stamp'); klank('plof'); klank('tandwiel'); poefKleur(h.x, top, ['#ffd23e', '#fff4e2', '#a99bb0'], 18); for (let i = 0; i < 4; i++) poef(b.x + (i - 1.5) * 50, top); } else { b.zak = 1; klank('veer') }
      } else if (!open) raak(b.x)
    }
    for (const n of nieten) {
      n.x += n.vx * dt; n.hup = (n.hup ?? 0) + dt; n.y = bVloer - 24 - Math.abs(Math.cos(n.hup * 4.2)) * 54
      if (n.x < A.van * T - 60 || n.x > A.tot * T + 60) n.weg = true
      if (!n.weg && Math.abs(n.x - h.x) < 60 && bots(n, n.y, 22)) { n.weg = true; poefKleur(n.x, n.y, ['#a99bb0', '#d8cede'], 8); klank('plof'); }
    }
    if (nieten.length > 8) nieten.shift()
  }

  function baasStap(dt: number) {
    const A = LV.baas, b = baas; if (!A) return
    if (ZUIG) return zuigStap(dt)
    if (!b.aan) { if (!b.klaar && h.x > (A.van + 5) * T) { Object.assign(b, { aan: true, x: (A.tot - 4) * T, y: -160, vy: 0 }); baasFase('intro'); klank('grom'); gebeurt('baas'); } return; }
    const li = A.van * T + BL + 16, re = A.tot * T - BL - 16, snel = 1 + b.hits * .16
    h.x = klem(h.x, A.van * T + 18, A.tot * T - 18)
    b.t += dt; b.flits = Math.max(0, b.flits - dt); b.keer = klem(b.keer + b.dir * dt * 8, -1, 1)
    let bek = .08 + Math.sin(klok.t * 2) * .04, zak = 0
    // vallen en landen
    b.vy += 2300 * dt; b.y += b.vy * dt
    if (b.y >= bVloer) {
      if (b.vy > 300) { cam.schok = .8; klank('dreun'); stof(b.x - 70, bVloer, 7, 1.6, -1); stof(b.x + 70, bVloer, 7, 1.6, 1); if (b.fase === 'sprong') for (const r of AUTO ? [b.dir] : [-1, 1]) golven.push({ x: b.x + r * BL * .7, vx: r * (AUTO ? 170 : 255 * snel), t: 0, weg: false }); }
      b.y = bVloer; b.vy = 0
    }
    if (b.fase === 'intro') { if (b.t > .9 && b.t < 1.5) bek = .7 + Math.sin(b.t * 30) * .2; if (b.t > 1.8) { b.nr = 0; baasFase(PLAN[0][0]); } }
    else if (b.fase === 'schiet') {
      const n = AUTO ? 1 : 2 + Math.min(1, b.hits), eerst = .85 / snel, tussen = .62 / snel, u = b.t - eerst - b.schoten * tussen
      bek = b.schoten < n ? klem(.2 + (b.schoten ? .8 : b.t / eerst), 0, 1) : .1
      if (b.schoten < n && u >= 0) { const hoog = !AUTO && b.hits > 0 && b.schoten === 1; nieten.push({ x: b.x + b.dir * BL, y: bVloer - (hoog ? 122 : 28), vx: b.dir * (AUTO ? 190 : 330 * snel), weg: false }); b.schoten++; b.bek = 0; b.flits = .06; klank('niet'); }
      if (b.schoten >= n && u > .5) baasVolgende()
    } else if (b.fase === 'rol') {
      const aanloop = .7 / snel; bek = b.t < aanloop ? .5 : .35 + Math.sin(b.t * 26) * .35
      const v = b.t < aanloop ? -b.dir * 40 : b.dir * 430 * snel; b.x = klem(b.x + v * dt, li, re); b.wiel += v * dt / 24
      if (b.t > aanloop && kans() < dt * 30) stof(b.x - b.dir * BL, bVloer, 1, 1, -b.dir)
      if (b.t > aanloop && (b.dir < 0 ? b.x <= li : b.x >= re)) { cam.schok = Math.max(cam.schok, .45); klank('knap'); b.dir = -b.dir; baasVolgende(); }
    } else if (b.fase === 'sprong') {
      zak = b.t < .55 ? klem(b.t / .4, 0, 1) : 0; bek = .3
      if (b.t > .55 && !b.lucht) { b.lucht = true; b.vy = -760; klank('veer'); }
      if (b.lucht && b.y >= bVloer && b.t > .8) { zak = .6; if (b.t > 2.1) baasVolgende(); }
    } else if (b.fase === 'klem') { bek = .12 + Math.abs(Math.sin(b.t * 14)) * .1; zak = .5; if (b.t > (AUTO ? 7 : 3.4)) baasVolgende(); }
    else if (b.fase === 'geraakt') { bek = .8; zak = klem(1 - b.t * 2, 0, 1) * 1.4; if (b.t > 1.1) { if (b.hits >= b.nodig) { baasFase('weg'); klank('grom'); } else { b.nr = -1; baasVolgende(); } } }
    else if (b.fase === 'weg') {
      bek = .5 + Math.sin(b.t * 24) * .4; zak = .4 + Math.sin(b.t * 30) * .2; cam.schok = Math.max(cam.schok, .3)
      if (kans() < dt * 24) poefKleur(b.x + (kans() - .5) * 220, b.y - kans() * 100, ['#6fae3a', '#ffd23e', '#e8455a', '#35b5a6', '#fff4e2'], 4)
      if (b.t > 1.5) { for (let i = 0; i < 5; i++) poefKleur(b.x + (i - 2) * 44, b.y - 50, ['#6fae3a', '#ffd23e', '#e8455a', '#35b5a6'], 9); for (let i = 0; i < 4; i++) poef(b.x + (i - 1.5) * 60, b.y - 50); b.aan = false; b.klaar = true; cam.schok = 1; klank('dreun'); klank('feest'); spel.klaar = true; gebeurt('verslagen'); return; }
    }
    b.bek = lerp(b.bek, bek, 1 - Math.exp(-dt * 22)); b.zak = lerp(b.zak, zak, 1 - Math.exp(-dt * 18))
    // aanraken
    const top = b.y - BH + b.zak * 12
    if (b.fase !== 'weg' && b.fase !== 'intro' && Math.abs(h.x - b.x) < BL + 8 && h.y > top && h.y - h.h < b.y) {
      if (h.vy > 0 && h.y < top + 44) {
        const raakt = b.fase === 'klem', weg = h.x < b.x ? -1 : 1
        Object.assign(h, { y: top, vy: raakt ? -760 : -600, vx: weg * 260, sprongen: 1, veer: true, gesneden: true, grond: false, spint: false, spin: 0, sq: -.26, sqv: 0 })
        if (raakt) { b.hits++; b.flits = .3; baasFase('geraakt'); nieten.length = 0; golven.length = 0; cam.schok = .7; h.blij = 1.4; h.knipper = 0; klank('plof'); klank('tandwiel'); poefKleur(h.x, top, ['#ffd23e', '#fff4e2', '#6fae3a'], 14); } else klank('veer')
      } else if (b.fase !== 'klem' && b.fase !== 'geraakt') raak(b.x)
    }
    for (const n of nieten) { n.x += n.vx * dt; if (n.x < A.van * T - 60 || n.x > A.tot * T + 60) n.weg = true; if (!n.weg && Math.abs(n.x - h.x) < 30 && n.y > h.y - 64 && n.y < h.y + 6) { n.weg = true; raak(n.x - n.vx); } }
    for (const g of golven) { g.x += g.vx * dt; g.t += dt; if (g.x < A.van * T || g.x > A.tot * T) g.weg = true; if (!g.weg && Math.abs(g.x - h.x) < 30 && h.y > bVloer - 28) { raak(g.x - g.vx); } }
    if (nieten.length > 8) nieten.shift(); if (golven.length > 8) golven.shift()
  }

  // ---------- Één stap van het spel ----------
  function druk() { h.druk = true; inv.sp = true; }
  function los() { inv.sp = false; }

  function dubbel() {
    h.vy = -FYS.dubbel; h.sprongen = 2; h.spint = true; h.spin = 0; h.gesneden = AUTO; h.veer = false
    h.sq = -.2; ring(h.x, h.y - 34); klank('dubbel')
  }
  function springOp(v: number) {
    h.vy = -v; h.grond = false; h.coyote = 0; h.sprongen = 1; h.gesneden = AUTO; h.veer = false
    h.sq = -.24; h.sqv = 0; stof(h.x, h.y, 5, .8); klank('sprong')
  }

  // ---------- De kracht van Knutselland: de zweefsjaal ----------
  /** Springknop ingedrukt houden tijdens het vallen: de sjaal draait als een propeller en het robotje zweeft even. */
  const winden = (LV.wind ?? []).map(([x, b, op, onder]) => ({ x: (x + b / 2) * T, w: b * T, op: op * T, onder: onder * T }))
  const inWind = () => winden.find((w) => Math.abs(h.x - w.x) < w.w / 2 + 6 && h.y > w.op && h.y < w.onder + 10)
  function zweefStap(dt: number) {
    const wind = inWind(), was = h.zweeft
    if (h.grond) h.zweefT = ZWEEF
    h.zweeft = kracht && !h.stamp && !h.grond && !spel.klaar && h.stun <= 0 && (AUTO ? !!wind || autoDiep() : inv.sp) && (h.zweefT > 0 || !!wind) && (h.vy > 60 || (was && !!wind) || (!!wind && h.vy > -200))
    if (!h.zweeft) return
    if (!was) klank('zweef')
    h.spint = false; h.spin = 0
    if (wind) { h.zweefT = ZWEEF; h.vy = Math.max(h.vy - 6400 * dt, h.y < wind.op + 40 ? 0 : -460); }
    else { h.zweefT -= dt; h.vy = lerp(h.vy, 105, 1 - Math.exp(-dt * 16)); }
    h.vx = klem(h.vx, -300, 300)
  }

  // ---------- Vanzelf lopen: voor wie nog klein is ----------
  // Het robotje loopt zelf en stopt voor elke hindernis; een tik is springen. Een tweede sprong doet het zelf als dat nodig is.
  const kolomDiepte = (x: number, y: number) => { const cx = Math.floor(x / T); for (let cy = Math.max(0, Math.floor((y + 2) / T)); cy < RIJ; cy++) if (steun(cx, cy)) return cy * T; return Infinity; }
  const plaatBij = (x: number, y: number) => platen.some((p) => !p.valt && x > p.x - 4 && x < p.x + p.w + 4 && p.y > y - 6 && p.y < y + 5 * T)
  const autoDiep = () => h.vy > 60 && kolomDiepte(h.x + 10, h.y) === Infinity && !plaatBij(h.x, h.y)
  function gevaarVoor(x: number, y: number) {
    const rij = Math.round(y / T)
    if (vast(Math.floor((x + 40) / T), rij - 1)) return true
    if (stampt && h.grond && barsten.some((b) => !b.weg && b.y === rij && x > (b.x + b.n / 2) * T - 14 && x < (b.x + b.n) * T)) return true
    if (kolomDiepte(x + 36, y - 4) > y + 3.2 * T) return true
    if (doornen.some((d) => !d.weg && Math.abs(d.y - y) < 30 && d.x - d.w / 2 - x > -20 && d.x - d.w / 2 - x < 46)) return true
    if (wolbollen.some((b) => !b.weg && b.plat <= 0 && Math.abs(b.vloer - y) < 60 && b.x - x > -10 && b.x - x < 140)) return true
    if (veren.some((v) => Math.abs(v.y - y) < 20 && v.x - x > 0 && v.x - x < 80)) return true
    return hommels.some((b) => b.weg <= 0 && Math.abs(b.y - (y - 40)) < 80 && b.x - x > 0 && b.x - x < 130)
  }
  function autoRichting() {
    h.wacht = false
    if (baas.aan) return baasRichting()
    if (!h.grond) {
      if (stampt && (h.stamp || (h.vy < 300 && opBarst()))) return 0
      const wind = kracht && inWind(); if (wind && h.zweeft && h.y > wind.op + 60) return h.x < wind.x + 10 ? 1 : -1
      for (const b of [...wolbollen.filter((q) => !q.weg && q.plat <= 0), ...hommels.filter((q) => q.weg <= 0)]) { const dx = b.x - h.x; if (dx > -40 && dx < 200 && b.y > h.y - 30 && b.y < h.y + 260) return Math.abs(dx) < 12 ? 0 : Math.sign(dx); }
      for (const v of veren) { const dx = v.x - h.x; if (dx > -50 && dx < 130 && h.y < v.y - 40 && v.y - h.y < 300 && !h.veer) return Math.abs(dx) < 10 ? 0 : Math.sign(dx); }
      const g = kolomDiepte(h.x, h.y); if (h.vy > 0 && g < h.y + 120 && gevaarVoor(h.x + 20, g) && !vast(Math.floor((h.x + 40) / T), Math.floor((h.y - 6) / T))) return h.vx > 60 ? -1 : 0
      return 1
    }
    const p = h.plaat >= 0 ? platen[h.plaat] : null
    h.wacht = p ? p.x + p.w - h.x < 34 : gevaarVoor(h.x, h.y)
    return h.wacht ? 0 : 1
  }
  function autoDubbel() {
    if (baas.aan || h.stamp || h.vy < -60 || h.veer && h.vy < 100 || (stampt && opBarst())) return false
    if (vast(Math.floor((h.x + 34) / T), Math.floor((h.y - 8) / T))) return true
    if (h.vy < 120) return false
    const x = h.x + 50
    return (kolomDiepte(h.x + 14, h.y) === Infinity && kolomDiepte(x, h.y) === Infinity && !plaatBij(x, h.y) && !hommels.some((b) => b.weg <= 0 && Math.abs(b.x - h.x) < 90 && b.y > h.y - 10))
      || doornen.some((d) => !d.weg && Math.abs(d.x - h.x - 24) < d.w / 2 + 16 && d.y - h.y < 90 && d.y - h.y > -10)
  }

  function stap(dt: number) {
    if (wisselStap(dt)) return
    klok.t += dt; h.stun -= dt
    if (spel.bezig && !spel.klaar) spel.tijd += dt
    const dir = spel.klaar ? (!POORT ? 0 : h.x < POORT.x - 6 ? 1 : h.x > POORT.x + 26 ? -1 : 0)
      : h.stun > 0 ? 0 : AUTO ? autoRichting() : (inv.r ? 1 : 0) - (inv.l ? 1 : 0)
    h.wachtT = h.wacht ? h.wachtT + dt : 0
    if (dir || h.druk) spel.bezig = true
    if (AUTO && autoStamp()) stamp()
    if (spel.klaar || h.stun > 0 || h.stamp || (baas.aan && baas.fase === 'intro')) h.druk = false
    platenStap(dt)

    // horizontaal: snel op gang, snel tot stilstand, extra grip om te keren
    if (dir !== 0) {
      const tegen = h.vx !== 0 && Math.sign(h.vx) !== dir
      const acc = h.grond ? (tegen ? FYS.accTegen : FYS.accGrond) : (tegen ? FYS.accLuchtTegen : FYS.accLucht)
      if (spel.klaar) h.vx = klem(h.vx, -170, 170)
      if (Math.abs(h.vx) <= FYS.max || Math.sign(h.vx) !== dir) h.vx = klem(h.vx + dir * acc * dt, -FYS.max, FYS.max)
    } else {
      const s = Math.sign(h.vx), rem = h.grond ? FYS.remGrond : FYS.remLucht
      h.vx -= s * rem * dt; if (Math.sign(h.vx) !== s) h.vx = 0
    }
    const wasSkid = h.skid
    h.skid = h.grond && dir !== 0 && h.vx !== 0 && Math.sign(h.vx) === -dir && Math.abs(h.vx) > 120
    if (h.skid && !wasSkid) klank('remmen')
    if (dir !== 0 && !h.skid) { if (h.facing !== dir && h.grond) h.sq += .07; h.facing = dir; }

    // springen: coyote-klok.t, buffer en een dubbele sprong met salto
    if (h.grond) { h.coyote = FYS.coyote; h.sprongen = 0; } else h.coyote -= dt
    h.buffer -= dt
    if (h.druk) {
      h.druk = false
      if (h.coyote > 0) springOp(FYS.sprong)
      else if (h.sprongen < 2) {
        dubbel()
      } else h.buffer = FYS.buffer
    }
    if (h.buffer > 0 && h.coyote > 0) { h.buffer = 0; springOp(FYS.sprong); }
    if (AUTO && !h.grond && h.sprongen === 1 && !spel.klaar && autoDubbel()) dubbel()

    // zwaartekracht: zweven aan de top, sneller vallen, korte sprong bij loslaten
    if (!inv.sp && h.vy < 0 && !h.gesneden && !h.veer) { h.vy *= .5; h.gesneden = true; }
    let zw = h.vy < 0 ? FYS.zwOp : FYS.zwNeer
    if (inv.sp && Math.abs(h.vy) < 140) zw *= FYS.zweef
    h.vy = Math.min(h.vy + zw * dt, FYS.maxVal)
    stampStap(dt); zweefStap(dt)

    // springpaddenstoel
    for (const v of veren) {
      const top = v.y - 58
      if (Math.abs(h.x - v.x) < 36 && h.y <= top + 4 && h.y + h.vy * dt >= top && h.vy > 0) {
        h.y = top; h.vy = -FYS.veer; h.stamp = 0; h.stampNa = 0; h.veer = true; h.grond = false; h.sprongen = 1; h.spint = false
        h.sq = -.32; h.sqv = 0; v.sq = .5; v.sqv = 0; stof(v.x, v.y, 6, 1); klank('veer')
      }
      v.sqv += (-340 * v.sq - 14 * v.sqv) * dt; v.sq += v.sqv * dt
    }

    // bewegen en botsen
    const muurGeraakt = beweegX(h, h.vx * dt)
    if (muurGeraakt) { if (dir !== 0 && Math.sign(h.vx) === dir) h.muur = .12; h.vx = 0; }
    h.muur -= dt
    const vy0 = h.vy, wasGrond = h.grond, oudY = h.y
    let r = beweegY(h, h.vy * dt)
    h.plaat = -1
    if (r !== 'grond' && h.vy >= 0) { const i = plaatOnder(oudY); if (i >= 0) { h.plaat = i; h.y = platen[i].y; r = 'grond'; } }
    if (r === 'grond') {
      h.grond = true; h.vy = 0
      if (!wasGrond) { const klap = h.stamp === 2; landen(vy0); if (klap) inslag() }
    } else {
      h.grond = false
      if (r === 'plafond') h.vy = 0
    }

    // in een kuil gevallen: een hartje kwijt en terug naar de laatste veilige plek
    if (h.y > RIJ * T + 200) { if (!AUTO) spel.harten--; klank('au'); wissel(spel.harten > 0 && !jacht.aan ? naarVeilig : naarVlag); return; }
    if (h.grond && h.plaat < 0) {
      const cy = Math.floor(h.y / T), rustig = (x: number) => vast(Math.floor(x / T), cy) && !kratten.some(k => k.x === Math.floor(x / T) && k.y === cy) && !doornen.some(d => Math.abs(d.x - x) < d.w / 2 + 30)
      if (rustig(h.x - 20) && rustig(h.x + 20)) h.veilig = { x: h.x, y: h.y }
    }
    h.knipper = Math.max(0, h.knipper - dt)

    // salto
    if (h.spint) { h.spin += dt * 17; if (h.spin >= Math.PI * 2) { h.spint = false; h.spin = 0; } }

    // squash en stretch als veer, plus rek bij hoge snelheid
    h.sqv += (-430 * h.sq - 20 * h.sqv) * dt; h.sq += h.sqv * dt
    const rek = h.grond ? 0 : klem(-Math.abs(h.vy) / 9000, -.1, 0)
    const s = klem(h.sq + rek, -.35, .4)
    h.sy = 1 - s; h.sx = 1 + s * .65

    // stappen en stof: de fase loopt mee met de weg, zodat een staande voet niet schuift
    const rr = Math.min(1, Math.abs(h.vx) / FYS.max)
    if (h.grond) {
      const oud = h.fase
      if (h.muur > 0) h.fase += dt * 1.7
      else if (rr > .02) h.fase += dt * pasTempo(rr)
      if (Math.floor(oud * 2) !== Math.floor(h.fase * 2) && (rr > .2 || h.muur > 0)) { klank('stap'); if (rr > .8) stof(h.x - h.facing * 6, h.y, 1, .45, -h.facing); }
    }
    if (h.skid) { h.stofT -= dt; if (h.stofT <= 0) { h.stofT = .035; stof(h.x + h.facing * 12, h.y, 1, .7, h.facing); } }
    beestenStap(dt); druipStap(dt); dingenStap(dt); jachtStap(dt); baasStap(dt)
    h.landT = Math.max(0, h.landT - dt); h.blij = Math.max(0, h.blij - dt)
    h.idle = (h.grond && dir === 0 && Math.abs(h.vx) < 5) ? h.idle + dt : 0

    // knipperen
    h.blinkT -= dt
    if (h.blinkT < 0) { h.oog = 0; if (h.blinkT < -.11) { h.oog = 1; h.blinkT = 1.8 + kans() * 3.2; if (kans() < .2) h.blinkT = .18; } }

    // op het randje? dan balanceren met de armen
    h.balans = false
    if (h.grond && h.idle > .25 && h.plaat < 0) {
      const cy = Math.floor(h.y / T), onder = steun(Math.floor(h.x / T), cy)
      if (!onder) {
        const linksVast = steun(Math.floor((h.x - 13) / T), cy)
        h.facing = linksVast ? 1 : -1; h.balans = true
      }
    }

    poseBijwerken(dt, rr)
    naveren(dt, rr)

    // deeltjes
    for (let i = deeltjes.length - 1; i >= 0; i--) {
      const p = deeltjes[i]; p.leven += dt
      if (p.leven >= p.duur) { deeltjes.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .93; p.vy = p.vy * .93 + (p.s === 'vonk' ? 300 * dt : p.s === 'snipper' ? 420 * dt : -20 * dt)
    }

    cameraStap(dt)
  }

  /** Camera: kijkt vooruit in de looprichting; bij de achtervolging iets verder weg, zodat je de bol ziet komen. */
  function cameraStap(dt: number) {
    cam.zoom = lerp(cam.zoom, jacht.aan ? .82 : baas.aan ? .86 : 1, 1 - Math.exp(-dt * 1.6)); schaal()
    cam.kijk = lerp(cam.kijk, jacht.aan ? -zicht.w * .06 : h.facing * zicht.w * .11 + h.vx * .2, 1 - Math.exp(-dt * 2.2))
    const onder = RIJ * T - zicht.h, A = baas.aan && LV.baas ? LV.baas : null, van = A ? A.van * T : 0, tot = A ? A.tot * T : BREED * T
    const dx = tot - van < zicht.w ? (van + tot - zicht.w) / 2 : klem(A ? (h.x + baas.x) / 2 - zicht.w / 2 : h.x - zicht.w * .5 + cam.kijk, van, tot - zicht.w)
    // in de hoogte volgt de camera pas als het robotje ergens staat, hoog springt of valt: dat geeft rust
    if (h.grond || h.y < cam.steun - 150 || h.y > cam.steun) cam.steun = lerp(cam.steun, h.y, 1 - Math.exp(-dt * 7))
    const dy = klem(cam.steun - zicht.h * .64, -6 * T, onder)
    cam.x = lerp(cam.x, dx, 1 - Math.exp(-dt * 5)); cam.y = lerp(cam.y, dy, 1 - Math.exp(-dt * 5))
    cam.y = Math.min(klem(cam.y, h.y - zicht.h + 60, h.y - 128), onder)
    cam.schok = Math.max(0, cam.schok - dt * 1.6)
  }

  function landen(v: number) {
    h.spint = false; h.spin = 0
    if (v < 120) return
    const k = klem(v / 1300, 0, 1)
    h.sq = Math.max(h.sq, .1 + k * .26); h.sqv = 0
    h.landK = k; h.landDuur = .12 + k * .16; h.landT = h.landDuur
    stof(h.x, h.y, 2 + Math.round(k * 7), .6 + k, 0)
    klank('land', k)
  }

  // ---------- Houdingen ----------
  // Voeten zijn doelen (x naar voren, y omhoog, t = kanteling); knieen volgen vanzelf. Armen zijn hoeken, + = naar voren.
  const glad = (v: number) => v * v * (3 - 2 * v)
  const pasTempo = (r: number) => 1.5 + 2.7 * r          // passen (links + rechts) per seconde
  const staDeel = (r: number) => lerp(.62, .32, r)       // welk deel van de pas een voet op de grond staat

  function voetInPas(p: number, r: number, uit: { x: number; y: number; t: number }) {
    p = ((p % 1) + 1) % 1
    const sta = staDeel(r), L = Math.min(30, FYS.max * r * sta / pasTempo(r))
    if (p < sta) {
      const u = p / sta                         // staan: de voet blijft exact op zijn plek in de wereld
      uit.x = L * (.5 - u); uit.y = 0
      uit.t = u < .18 ? lerp(-.3 * r, 0, u / .18) : u > .62 ? glad((u - .62) / .38) * (.35 + .35 * r) : 0
    } else {
      const u = (p - sta) / (1 - sta)           // zwaaien: hiel eerst omhoog, dan de knie naar voren
      uit.x = lerp(-L * .5, L * .5, glad(u)) - Math.sin(u * Math.PI) * 2 * r
      uit.y = Math.sin(Math.pow(u, .8) * Math.PI) * (4 + 9 * r)
      uit.t = lerp(.35 + .75 * r, -.3 * r, glad(Math.min(1, u * 1.15)))
    }
    return uit
  }

  const vV = { x: 0, y: 0, t: 0 }, vA = { x: 0, y: 0, t: 0 }
  function poseBijwerken(dt: number, r: number) {
    const t = klok.t, d = { ...POSE0 }
    let snel = 24, gezicht = 'gewoon'
    h.voetVast = false
    if (!h.grond) {
      if (h.stamp) {
        Object.assign(d, h.stamp === 1 ? { vx: 13, vy: 17, vt: -.1, ax: -8, ay: 14, at: 0, aF: 2.5, eF: .2, aB: 2.3, eB: .2, lean: -.06, kop: .2 } : { vx: 13, vy: 1, vt: 0, ax: -12, ay: 0, at: 0, aF: 2.7, eF: .1, aB: 2.5, eB: .1, lean: 0, kop: .22 }); snel = 40; gezicht = 'blij'
      } else if (h.zweeft) {
        const z = Math.sin(t * 9)
        Object.assign(d, { vx: 6 + z * 2, vy: 7, vt: .25, ax: -7 - z * 2, ay: 4, at: .45, aF: 2.75 + z * .06, eF: .15, aB: 2.6 - z * .06, eB: .15, lean: .12 + h.vx / 3000, kop: -.12 }); snel = 18; gezicht = 'blij'
      } else if (h.spint) {
        Object.assign(d, { vx: 9, vy: 15, vt: -.2, ax: 5, ay: 13, at: .1, aF: 1.1, eF: 1.2, aB: .9, eB: 1.2, lean: .35, kop: .25 }); snel = 34; gezicht = 'blij'
      } else {
        const f = glad(klem((h.vy + 260) / 620, 0, 1)), z = Math.sin(t * 17), z2 = Math.cos(t * 17)
        const op = { vx: 9, vy: 13, vt: .15, ax: -10, ay: 1, at: .95, aF: 2.45, eF: .25, aB: -.9, eB: .35, lean: .1, kop: -.16, bob: 0, zak: 0, draai: 2 }
        const neer = { vx: 6, vy: 5 + z, vt: -.2, ax: -6, ay: 7 - z, at: .5, aF: 1.9 + z * .16, eF: .45, aB: 2.35 + z2 * .16, eB: .35, lean: -.05, kop: .14, bob: 0, zak: 0, draai: 0 }
        for (const k of Object.keys(op) as (keyof typeof op)[]) d[k] = lerp(op[k], neer[k], f)
        gezicht = h.vy < 260 ? 'blij' : 'gewoon'
      }
    } else if (h.skid) {
      Object.assign(d, { vx: 17, vy: 0, vt: -.32, ax: -5, ay: 0, at: .15, aF: 1.35, eF: .3, aB: -1.1, eB: .5, lean: -.34, kop: .16, zak: 5 })
    } else if (h.muur > 0) {
      voetInPas(h.fase, .3, vV); voetInPas(h.fase + .5, .3, vA)
      Object.assign(d, { vx: vV.x - 9, vy: vV.y, vt: vV.t + .1, ax: vA.x - 9, ay: vA.y, at: vA.t + .1, aF: 1.5, eF: .25, aB: 1.35, eB: .35, lean: .34, kop: -.1 + Math.sin(h.fase * 12.6) * .05, zak: 3 }); snel = 30
    } else if (r > .03) {
      voetInPas(h.fase, r, vV); voetInPas(h.fase + .5, r, vA)
      const sta = staDeel(r), q = Math.PI * 2 * (h.fase - sta / 2), zw = Math.cos(q)   // zw = 1 als de voorste voet onder het lijf staat
      const arm = -Math.cos(q - Math.PI / 2 + 1.2)
      Object.assign(d, { vx: vV.x + 3, vy: vV.y, vt: vV.t, ax: vA.x, ay: vA.y, at: vA.t,
        aF: arm * (.45 + .75 * r) + .1, eF: .25 + .95 * r + arm * .25 * r, aB: -arm * (.45 + .75 * r) + .1, eB: .25 + .95 * r - arm * .25 * r,
        lean: .03 + .2 * r + Math.cos(q * 2) * .025, bob: -Math.cos(q * 2) * lerp(-1.1, 2.6, r), zak: .8 + 1.6 * r, kop: -.1 * r - Math.cos(q * 2 - .7) * .04, draai: arm * (1 + 1.6 * r) })
      void zw; snel = 60; h.voetVast = true
    } else if (h.balans) {
      const z = Math.sin(t * 12)
      Object.assign(d, { vx: 8, vy: 5 + z * 2, vt: .2, ax: -1, ay: 0, at: 0, aF: 1.75 + z * .7, eF: .15, aB: 2.1 - z * .8, eB: .15, lean: .12 + Math.sin(t * 6) * .13, kop: -.1 - Math.sin(t * 6) * .1, zak: 1 })
    } else {
      // stilstaan: gewicht verplaatsen, rondkijken, af en toe een sprongetje van plezier met de armen
      const adem = Math.sin(t * 2.5), cyc = h.idle % 9
      Object.assign(d, { vx: 5, ax: -5, aF: .1 + adem * .05, eF: .22, aB: -.02 - adem * .04, eB: .22, lean: .01 + adem * .012, zak: 1.2 + adem * .7, kop: Math.sin(t * 1.25) * .035 })
      if (cyc > 3 && cyc < 4.3) { d.kop = -.2; d.lean -= .05; }                       // omhoog kijken
      else if (cyc > 5 && cyc < 6.6) { d.vt = -Math.max(0, Math.sin(t * 13)) * .4; d.kop = .08; } // voet tikken
      else if (cyc > 7.4 && cyc < 8.6) { d.aF = 2.5 + Math.sin(t * 13) * .35; d.eF = .3; d.kop = .1; gezicht = 'blij'; }            // zwaaien
      snel = 15
    }
    if (h.landT > 0) {                                                                // landen: diep door de knieen
      const k = Math.sin(h.landT / h.landDuur * Math.PI * .5) * (.35 + .65 * h.landK)
      d.zak += 11 * k; d.lean += .22 * k; d.aF = lerp(d.aF, -.7, k); d.aB = lerp(d.aB, -1, k); d.kop += .18 * k
      if (h.landK > .55 && r < .3) { d.vx = lerp(d.vx, 9, k); d.ax = lerp(d.ax, -9, k); gezicht = 'slaap'; }
      snel = Math.max(snel, 30)
    }
    const P = h.pose, z = 1 - Math.exp(-dt * snel), zl = 1 - Math.exp(-dt * Math.min(snel, 20))
    for (const k of Object.keys(d) as (keyof typeof d)[]) P[k] = lerp(P[k], d[k], (k === 'lean' || k === 'kop' || k[1] === 'F' || k[1] === 'B') ? zl : z)
    if (h.blij > 0) gezicht = 'blij'
    if (h.oog < .5) gezicht = 'slaap'
    h.gezicht = gezicht

    // heup: zo hoog dat een voet op de grond er altijd aan kan
    h.grondMix = lerp(h.grondMix, h.grond ? 1 : 0, 1 - Math.exp(-dt * 22))
    let hoog = HEUP - P.zak + P.bob
    if (h.grond) for (const [x, y, tt] of [[P.vx + 1, P.vy, P.vt], [P.ax - 2.5, P.ay, P.at]]) {
      if (y > 1.5) continue
      const m = DIJ + SCHEEN - .15, kan = enkelHoogte(tt) + Math.sqrt(Math.max(1, m * m - x * x))
      hoog = Math.min(hoog, kan)
    }
    h.heupY = lerp(h.heupY, -hoog, 1 - Math.exp(-dt * 45))
  }

  /** Punt in het lijf (bladpixels vanaf de heup) naar de wereld. */
  function lijfNaarWereld(lx: number, ly: number) {
    const P = h.pose, cs = Math.cos(P.lean), sn = Math.sin(P.lean)
    let x = lx * W * cs - ly * W * sn, y = lx * W * sn + ly * W * cs + h.heupY
    if (h.spin) { const c2 = Math.cos(h.spin), s2 = Math.sin(h.spin), y0 = y + 42; const nx = x * c2 - y0 * s2; y = x * s2 + y0 * c2 - 42; x = nx; }
    return { x: h.x + x * h.keer * h.sx, y: h.y + y * h.sy }
  }

  /** Alles wat naveert: omdraaien, hoofd, antenne, opwindsleutel en sjaal. */
  function naveren(dt: number, r: number) {
    const naar = h.facing
    h.keer = klem(h.keer + Math.sign(naar - h.keer) * dt * 22, -1, 1)
    const ax = klem((h.vx - h.vorigeVx) / dt, -9000, 9000) * h.facing, ay = klem((h.vy - h.vorigeVy) / dt, -30000, 30000)
    h.vorigeVx = h.vx; h.vorigeVy = h.vy
    h.antv += (-210 * h.ant - 7 * h.antv - ax * .012 + Math.sin(klok.t * 2.1) * 1.5) * dt - (h.pose.lean - h.leanOud) * 9; h.leanOud = h.pose.lean
    h.ant = klem(h.ant + h.antv * dt, -1.1, 1.1)
    h.rekv += (-300 * h.rek - 9 * h.rekv) * dt + klem(ay * dt, -900, 900) * -.006; h.rek = klem(h.rek + h.rekv * dt, -.35, .4)
    h.hoofdv += (-420 * h.hoofd - 19 * h.hoofdv) * dt + klem(ay * dt, -900, 900) * -.12; h.hoofd = klem(h.hoofd + h.hoofdv * dt, -5, 4)
    h.sleutel += dt * (1.6 + 13 * r + (h.grond ? 0 : 7))

    // sjaal: elk stukje draait rustig mee met het stukje ervoor en met de wind, zodat hij traag en vloeiend golft
    const a = lijfNaarWereld(-85, -318), S = h.sjaal, L = 3.8
    h.golf += dt * (1.7 + 3.1 * r)                    // de golf telt zelf door, dus geen schok als het tempo verandert
    const wind = Math.atan2(125 - h.vy * .45, -h.facing * 75 - h.vx * .72 - (opt.tegenwind ?? 0))
    S[0].x = a.x; S[0].y = a.y; S[0].a = wind
    for (let i = 1; i < S.length; i++) {
      const p = S[i], q = S[i - 1], k = i / S.length
      const naarHoek = wind + Math.sin(h.golf - i * .42) * (.1 + .3 * r) * (.4 + .6 * k)
      p.w += (hoekVerschil(naarHoek, p.a) * 34 + hoekVerschil(q.a, p.a) * (i > 1 ? 46 : 0) - p.w * 12) * dt; p.a += p.w * dt
      p.x = q.x + Math.cos(p.a) * L; p.y = q.y + Math.sin(p.a) * L
      if (h.grond && p.y > h.y - 3) p.y = h.y - 3
    }
  }
  const hoekVerschil = (a: number, b: number) => { const d = (a - b) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; }


  /** Hoogte van de enkel als de schoen gekanteld op zijn teen (t > 0) of hiel (t < 0) staat. */
  const enkelHoogte = (t: number) => ENKEL * Math.cos(t) + (t > 0 ? 10.5 * Math.sin(t) : -6 * Math.sin(t))

  // ---------- Toestand bewaren en terugzetten (testrobot) ----------
  const STAND = { h, spel, cam, wis, jacht, baas, klok, inv, platen, wolbollen, hommels, vlaggen, doornen, kratten, veren, sterren, tandwielen, nieten, golven, barsten, druipers }
  function bewaar() {
    const { daarna, ...w } = wis
    return { stand: structuredClone({ ...STAND, wis: w }) as Record<string, unknown>, daarna, veld: veld.map((r) => r.slice()) }
  }
  function zet(b: ReturnType<typeof bewaar>) {
    for (const [k, v] of Object.entries(STAND)) {
      const oud = b.stand[k]
      if (Array.isArray(v) && Array.isArray(oud)) {
        const lijst = v as object[]
        if (lijst.length === oud.length) lijst.forEach((o, i) => Object.assign(o, oud[i]))
        else { lijst.length = 0; lijst.push(...structuredClone(oud) as object[]) }
      } else Object.assign(v, structuredClone(oud))
    }
    wis.daarna = b.daarna; b.veld.forEach((r, y) => { veld[y] = r.slice() }); deeltjes.length = 0
  }

  return {
    level: LV, h, inv, spel, cam, zicht, scherm, wis, klok, jacht, baas, nieten, golven, platen, wolbollen, hommels, vlaggen, doornen, kratten, veren, winden, sterren, barsten, druipers, blokken: LV.blokken ?? [],
    tandwielen, deeltjes, POORT, MAXHART, RIJ, BREED, veld, vast, steun, stap, druk, los, stamp, schaal, naarVlag, enkelHoogte, glad, vanzelf: AUTO, bewaar, zet,
  }
}
export type Motor = ReturnType<typeof maakMotor>
