// Springland: het tekenwerk op een canvas. De tekeningen (src/assets/springland) zijn losse stukken; het robotje is een
// knipfiguur: elk stuk draait om zijn eigen scharnier op een skelet dat de motor berekent. Uitleg: docs/springland.md.
import type { Omgeving, SpringlandLevel } from '../../data/springland.ts'
import type { BlokBlad } from '../../data/blokfiguur.ts'
import type { BlokPop, PopDeel } from './blokpop.ts'
import DINO from './dinoblad.json'
import { minderDan, startScherpte } from './opwarmen.ts'
import { BOVENARM, DIJ, FYS, klem, lerp, SCHEEN, T, W, type Motor } from './motor.ts'

export type BeeldNaam = 'robot' | 'dingen' | 'level' | 'bal' | 'bomen' | 'grond' | 'wereld' | 'wolken' | 'werkplaats' | 'potloden' | 'tafel' | 'baas' | 'dal' | 'grot' | 'vulkaan' | 'varens' | 'kegels' | 'rotsen' | 'mosgrond' | 'kristalgrond' | 'lavagrond' | 'dino' | BlokBlad
export type Beelden = Record<BeeldNaam, HTMLImageElement>

/** Stukken van het robotje: r = uitsnede op het blad, p = draaipunt, s = schaal. */
const DEEL = {
  gewoon: { r: [40, 80, 508, 424], p: [300, 484], s: 1.02 }, blij: { r: [568, 80, 508, 424], p: [828, 484], s: 1.02 }, slaap: { r: [1096, 80, 508, 424], p: [1356, 484], s: 1.02 },
  romp: { r: [88, 580, 412, 436], p: [290, 965], s: .75 }, sleutel: { r: [624, 624, 292, 336], p: [902, 785], s: .68 },
  bovenarm: { r: [1096, 584, 192, 384], p: [1191, 665], s: .6 }, onderarm: { r: [1516, 568, 220, 444], p: [1625, 620], s: .68 },
  dij: { r: [76, 1080, 184, 396], p: [169, 1157], s: .66 }, scheen: { r: [360, 1096, 184, 297], p: [456, 1156], s: .66 }, schoen: { r: [592, 1184, 356, 252], p: [735, 1214], s: .75 },
  ring: { r: [992, 1164, 352, 216], p: [1168, 1272], s: .93 }, dop: { r: [1712, 424, 236, 84], p: [1845, 494], s: .72 },
}
const BLAD = .5                        // het blad met stukken is op halve grootte bewaard
const px = (v: number) => v * W

// uitsnedes op het blad met dingen (volle maat; bewaard op halve grootte); met een naam erbij komt het van een ander blad op 75%
type Uitsnede = [x: number, y: number, w: number, h: number, vel?: 'potloden']
const DING = {
  eiland: [48, 156, 908, 584], paddenstoel: [1004, 164, 508, 544], krat: [1572, 228, 416, 432], struik: [48, 1040, 396, 348],
  bloem: [2060, 0, 356, 576], bloemen: [2060, 600, 420, 408], gras: [1240, 1128, 316, 260], ster: [1620, 1036, 340, 328],
  pot: [50, 136, 366, 802, 'potloden'], klos: [398, 478, 264, 462, 'potloden'], bol: [1070, 338, 386, 622, 'potloden'], lijm: [1454, 442, 226, 498, 'potloden'],
} satisfies Record<string, Uitsnede> as Record<string, Uitsnede>
type DingNaam = string
interface Grond { a: number; b: number; t: number; l: number; r: number; onder?: number }

/** Hoe elke omgeving eruitziet: achtergrond, rij in het midden, grond en versiering. */
const OMGEVING: Record<Omgeving, {
  ver: BeeldNaam; midden?: BeeldNaam; voet: number; waas: string; heuvel: string; grond: BeeldNaam; maten: [gt: number, kap: number, hout0: number, houtH: number]
  struiken: boolean; plankjes: boolean; planten: [naam: DingNaam, breed: number, half: number][]; stap: number
  /** De Dinovallei: eigen beestjes en dingen van het blad dino, de stekels op de grond, de rand van de grond en wat er in de kuilen staat. */
  dino?: { doorn: 'kristaldoorn' | 'lavadoorn'; rand: string; plas: [kleur: string, licht: string] }
}> = {
  bos: { ver: 'wereld', midden: 'bomen', voet: .9, waas: 'rgba(176,214,214,.34)', heuvel: '#5f9d8f', grond: 'grond', maten: [292, 134, 432, 144], struiken: true, plankjes: false,
    planten: [['struik', 60, .75], ['bloem', 40, .5], ['gras', 34, .5], ['bloemen', 48, .6], ['gras', 40, .5]], stap: 1.7 },
  wolken: { ver: 'wolken', voet: .9, waas: '', heuvel: '', grond: 'grond', maten: [292, 134, 432, 144], struiken: false, plankjes: false,
    planten: [['struik', 56, .75], ['bloem', 40, .5], ['gras', 34, .5], ['bloemen', 48, .6]], stap: 1.8 },
  werkplaats: { ver: 'werkplaats', midden: 'potloden', voet: .92, waas: 'rgba(46,28,92,.5)', heuvel: '#3a2560', grond: 'tafel', maten: [288, 92, 390, 186], struiken: false, plankjes: true,
    planten: [['klos', 22, .4], ['bol', 26, .45], ['pot', 24, .4], ['lijm', 18, .35]], stap: 5 },
  dal: { ver: 'dal', midden: 'varens', voet: .9, waas: 'rgba(140,205,190,.5)', heuvel: '#4f9a72', grond: 'mosgrond', maten: [292, 134, 432, 144], struiken: false, plankjes: false,
    planten: [['varen', 74, .8], ['ei', 26, .4], ['varen', 58, .7], ['bloemen', 44, .6], ['eibaby', 44, .5], ['gras', 36, .5], ['palmpje', 74, .6]], stap: 2.1, dino: { doorn: 'kristaldoorn', rand: '#2a4a1c', plas: ['#2f8c97', '#bff0ec'] } },
  grot: { ver: 'grot', midden: 'kegels', voet: .9, waas: 'rgba(62,56,140,.66)', heuvel: '#2f2a70', grond: 'kristalgrond', maten: [292, 134, 432, 144], struiken: false, plankjes: true,
    planten: [['gloeipad', 40, .5], ['kristal', 44, .5], ['kegel', 34, .45], ['schelp', 38, .5], ['gloeipad', 28, .4]], stap: 2.6, dino: { doorn: 'kristaldoorn', rand: '#241a4e', plas: ['#2a7fb0', '#a8f0f0'] } },
  vulkaan: { ver: 'vulkaan', midden: 'rotsen', voet: .9, waas: 'rgba(150,60,82,.68)', heuvel: '#5a2448', grond: 'lavagrond', maten: [292, 134, 432, 144], struiken: false, plankjes: true,
    planten: [['lavasteen', 50, .6], ['vlamplant', 38, .5], ['vlamplant', 28, .4], ['ei', 24, .4]], stap: 2.8, dino: { doorn: 'lavadoorn', rand: '#4e1c20', plas: ['#f2702e', '#ffe08a'] } },
}
/** `slof`: het figuurtje kan stampen, dus ook zijn dinosloffen zijn nodig. */
export const beeldenVoor = (l: SpringlandLevel, slof = false): BeeldNaam[] => {
  const o = OMGEVING[l.omgeving]
  return [...new Set<BeeldNaam>(['robot', 'dingen', 'level', 'baas', o.ver, o.grond, ...(o.midden ? [o.midden] : []), ...(l.jacht && !o.dino ? ['bal' as const] : []), ...(o.dino || slof ? ['dino' as const] : []), ...(o.plankjes && !o.dino ? ['potloden' as const] : [])])]
}

/** Zonder `pop` is het robotje de held; met `pop` het geschilderde figuurtje van het kind. */
export function maakTekenaar(doek: HTMLCanvasElement, M: Motor, beeld: Beelden, pop?: BlokPop) {
  const LV = M.level, OMG = OMGEVING[LV.omgeving], c = doek.getContext('2d')!
  const { h, spel, cam, klok, veld, steun, platen, wolbollen, hommels, vlaggen, doornen, kratten, veren, sterren, tandwielen, POORT, MAXHART, RIJ, BREED } = M, { barsten, druipers, blokken } = M, D = OMG.dino
  const zicht = M.zicht, VLOER = LV.vloer * T
  let dpr = 1, S = 1, scherp = startScherpte()
  let gloed!: HTMLCanvasElement, tocht!: HTMLCanvasElement, pluis!: HTMLCanvasElement, robotVer!: HTMLCanvasElement
  let midden: HTMLCanvasElement | null = null, struikWaas: HTMLCanvasElement | null = null

  /** Tekent een stuk van het robotje met zijn draaipunt op de oorsprong. */
  function stuk(naam: keyof typeof DEEL, ver = false) {
    const d = DEEL[naam], [x, y, w, hh] = d.r, k = d.s * W
    c.drawImage(ver ? robotVer : beeld.robot, x * BLAD, y * BLAD, w * BLAD, hh * BLAD, (x - d.p[0]) * k, (y - d.p[1]) * k, w * k, hh * k)
  }

  // ---------- Tekenen: robotje ----------
  /** Tekent een stuk van het blokjesmannetje met zijn draaipunt op de oorsprong. */
  function blok(naam: PopDeel, ver = false) { const d = pop![naam]; if (d) c.drawImage(ver ? d.ver : d.doek, d.x * W, d.y * W, d.b * W, d.h * W) }
  function been(hx: number, x: number, y: number, t: number, ver: boolean) {
    const hy = h.heupY, ey = -(M.enkelHoogte(t) + y)
    let dx = x - hx, dy = ey - hy, d = Math.hypot(dx, dy); const m = DIJ + SCHEEN - .05
    if (d > m) { dx *= m / d; dy *= m / d; d = m; } if (d < 4) d = 4
    const basis = Math.atan2(-dx, dy), kn = Math.acos(klem((DIJ * DIJ + d * d - SCHEEN * SCHEEN) / (2 * DIJ * d), -1, 1))
    const a1 = basis - kn, kx = hx - Math.sin(a1) * DIJ, ky = hy + Math.cos(a1) * DIJ, a2 = Math.atan2(-(hx + dx - kx), hy + dy - ky)
    const schoen = () => { c.save(); c.translate(hx + dx, hy + dy); c.rotate(t)
      if (h.slof > 0 && beeld.dino) { const k = Math.min(1, h.slof * 6 + (h.stamp ? .4 : 0)); dino('slof', ver ? -5 : 5, M.enkelHoogte(0) + 3, 42 * k, .5, 1) } else if (pop) blok('schoen', ver); else stuk('schoen', ver)
      c.restore() }
    if (!pop) schoen()
    c.save(); c.translate(kx, ky); c.rotate(a2); if (pop) blok('scheen', ver); else stuk('scheen', ver); c.restore()
    if (pop) schoen()
    c.save(); c.translate(hx, hy); c.rotate(a1); if (pop) blok('dij', ver); else stuk('dij', ver); c.restore()
  }
  /** `grijpt`: met een vuist die iets vasthoudt; `ding`: wat het kind in zijn hand draagt, dat rechtop blijft. */
  function arm(x: number, y: number, a: number, e: number, ver: boolean, grijpt = false, ding = false) {
    c.save(); c.translate(x, y); c.rotate(-a)
    c.save(); c.translate(0, BOVENARM); c.rotate(-e)
    if (ding) { c.save(); c.translate(0, px(170)); c.rotate((a + e) * .8); blok('ding'); c.restore() }
    if (grijpt) { c.rotate(Math.PI / 2); if (ver) c.scale(1, -1); blok('greep', ver) } else if (pop) { blok('mouw', ver); blok('hand', ver) } else stuk('onderarm', ver); c.restore()
    if (pop) blok('bovenarm', ver); else stuk('bovenarm', ver); c.restore()
  }
  function antenne() {
    const k = .72 * W, y0 = 430, y1 = 256, n = 14, buig = (q: number) => Math.pow(q, 1.6) * h.ant * 150, st = 1 + h.rek
    for (let i = 0; i < n; i++) {                    // de veer in dunne plakjes, die elk een beetje verder opschuiven
      const q = i / n, y = lerp(y0, y1, q), hh = (y0 - y1) / n
      c.drawImage(beeld.robot, 1760 * BLAD, (y - hh) * BLAD, 150 * BLAD, (hh + 3) * BLAD, (1760 - 1845 + buig(q)) * k, ((y - hh - y0) * st - 64) * k, 150 * k, (hh * st + 5) * k)
    }
    c.save(); c.translate(buig(1) * k, ((y1 - y0) * st - 64) * k); c.rotate(h.ant * .75)
    c.drawImage(beeld.robot, 1712 * BLAD, 64 * BLAD, 224 * BLAD, 200 * BLAD, (1712 - 1845) * k, (64 - 256) * k, 224 * k, 200 * k)
    const g = 34 * k * (5.5 + Math.sin(klok.t * 3) * .5)
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = .34 + .1 * Math.sin(klok.t * 3); c.drawImage(gloed, -22 * k - g, -95 * k - g, g * 2, g * 2)
    c.restore(); stuk('dop')
  }
  /** De cape hangt los aan de schouders: hij waait op met de snelheid en golft in dunne plakjes naar onderen. */
  function cape() {
    const d = pop?.cape; if (!d) return
    const n = 14, wild = .25 + .75 * Math.min(1, Math.abs(h.vx) / FYS.max + (h.grond ? 0 : .4)), bh = d.doek.height / n, hh = d.h * W / n
    c.save(); c.translate(px(-34), px(-318)); c.rotate(waai); c.scale(1 - waai * .22, 1)
    for (let i = 0; i < n; i++) {
      const q = i / n, golf = Math.sin(klok.t * (4 + wild * 7) - q * 4.5) * q * q * 7 * wild
      c.drawImage(d.doek, 0, i * bh, d.doek.width, Math.min(bh + 1, d.doek.height - i * bh), d.x * W + golf, d.y * W + i * hh, d.b * W, hh * Math.min(1 + 1 / bh, (d.doek.height - i * bh) / bh))
    }
    c.restore()
  }
  /** Het gebreide lint in smalle plakjes langs een kromme. Standaard loopt het breiwerk van de hals naar de franjes; `draad` kiest zelf welk stuk ervan. */
  function lint(punt: (u: number) => [number, number], kant = h.facing, dikte: (u: number) => number = () => 1, draad = (u: number) => u, n = 40) {
    const x0 = 2000, lang = 604, k = .78 * W
    let v = punt(0)
    for (let i = 0; i < n; i++) {
      const u = (i + 1) / n, w = punt(u), dx = w[0] - v[0], dy = w[1] - v[1], l = Math.hypot(dx, dy) || .1, a = draad(i / n), b = draad(u), bw = Math.abs(b - a) * lang, y = dikte(u - .5 / n)
      c.save(); c.translate(v[0], v[1]); c.rotate(Math.atan2(dy, dx)); c.scale(a < b ? -1 : 1, kant)
      c.drawImage(beeld.robot, (x0 - Math.max(a, b) * lang - 1) * BLAD, 1168 * BLAD, (bw + 2) * BLAD, 248 * BLAD, a < b ? -l - .35 : -.35, (1168 - 1262) * k * y, l + .7, 248 * k * y)
      c.restore(); v = w
    }
  }
  function sjaalStaart() {
    const S = h.sjaal, len = S.length - 1
    lint((u) => {
      const f = klem(u, 0, .9999) * len, i = Math.floor(f), t = f - i, a = S[Math.max(0, i - 1)], b = S[i], d = S[i + 1], e = S[Math.min(len, i + 2)], t2 = t * t, t3 = t2 * t
      const cr = (q: 'x' | 'y') => .5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t2 + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t3)
      return [cr('x'), cr('y')]
    })
  }
  function schaduw() {
    let cy = Math.max(0, Math.floor(h.y / T)); while (cy < RIJ && !steun(Math.floor(h.x / T), cy)) cy++
    let gy = cy * T; for (const p of platen) if (h.x > p.x - 4 && h.x < p.x + p.w + 4 && p.y >= h.y - 2) gy = Math.min(gy, p.y)
    if (gy >= RIJ * T) return
    const k = klem(1 - (gy - h.y) / 320, .25, 1)
    c.save(); c.translate(h.x, gy + 1); c.scale(1, .2); const g = c.createRadialGradient(0, 0, 2, 0, 0, 30 * k)
    g.addColorStop(0, `rgba(24,40,30,${.6 * k})`); g.addColorStop(1, 'rgba(24,40,30,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 30 * k, 0, 7); c.fill(); c.restore()
  }
  function tekenFiguur(metSchaduw = true) {
    const P = h.pose; if (metSchaduw) schaduw(); if (pop) { const dt = klem(klok.t - vorigeT, 0, .05); vorigeT = klok.t; open += ((h.zweeft ? 1 : 0) - open) * (1 - Math.exp(-dt * (h.zweeft ? 13 : 20))) }
    if (pop ? open < .5 : !h.zweeft) sjaalStaart()
    c.save(); if (h.knipper > 0 && Math.floor(h.knipper * 14) % 2 === 0) c.globalAlpha = .45
    c.translate(h.x, h.y)
    const kr = Math.abs(h.keer) < .42 ? .42 * (Math.sign(h.keer) || 1) : h.keer
    c.scale(kr * h.sx, h.sy)
    if (h.spin) { c.translate(0, -42); c.rotate(h.spin); c.translate(0, 42); }
    if (pop) { tekenBlok(); c.restore(); return }
    const lijf = (f: () => void) => { c.save(); c.translate(0, h.heupY); c.rotate(P.lean); f(); c.restore(); }
    lijf(() => {
      c.save(); c.translate(px(-140), px(-150)); c.scale(1, .2 + .8 * Math.abs(Math.cos(h.sleutel))); stuk('sleutel'); c.restore()
      arm(px(78) - P.draai, px(-222), P.aB, P.eB, true)
    })
    been(px(46), P.ax, P.ay, P.at, true)
    lijf(() => stuk('romp'))
    been(px(-22), P.vx, P.vy, P.vt, false)
    lijf(() => {
      arm(px(-66) + P.draai, px(-228), P.aF, P.eF, false)
      c.save(); c.translate(px(4), px(-300) + h.hoofd * .3); stuk('ring'); c.restore()
      c.save(); c.translate(px(12), px(-374) + h.hoofd); c.rotate(P.kop - P.lean * .45)
      c.save(); c.translate(px(-26), px(-388)); antenne(); c.restore()
      stuk(h.gezicht as 'gewoon'); c.restore()
    })
    c.restore()
    if (h.zweeft) propeller()
  }
  /** Hoe ver de sjaal van het figuurtje als een parachute openstaat, 0 tot 1. */
  let open = 0, vorigeT = 0, zwaai = 0, zwaaiT = 0, waai = 0
  /** Het blokjesmannetje: dezelfde houdingen als het robotje, met een grote kop en een sjaal die hij met twee handen vasthoudt. */
  function tekenBlok() {
    const P = h.pose, o = open < .02 ? 0 : open, z = Math.sin(klok.t * 7)
    // zweven: aan de sjaal hangen, met de armen omhoog en rustig schommelen
    if (o) { c.translate(0, -88); c.rotate(o * (Math.sin(klok.t * 3.1) * .09 - .05)); c.translate(0, 88) }
    // de arm vooraan niet voor het gezicht: zwaaien doet hij naast zijn hoofd, springen met de arm naar voren
    const doel = P.aF <= 1.35 ? P.aF : h.grond ? -P.aF : 1.35
    const dt = klem(klok.t - zwaaiT, 0, .05); zwaaiT = klok.t
    zwaai += (doel - zwaai) * (1 - Math.exp(-dt * 24))
    const wind = o ? .45 : h.spin ? .35 : (h.grond ? .04 : klem(h.vy / 900, -.15, .6)) + Math.min(1, Math.abs(h.vx) / FYS.max) * .5
    waai += (wind - waai) * (1 - Math.exp(-dt * 7))
    // het gezicht vertelt mee: schateren aan de sjaal, schrikken bij een botsing of een diepe val
    const gezicht = o > .5 ? 'schater' : h.knipper > 0 || (!h.grond && !h.spin && h.vy > 640) ? 'verbaasd' : h.gezicht as 'gewoon'
    const aF = lerp(zwaai, -2.42 + z * .05, o), eF = lerp(P.eF, .28, o), aB = lerp(P.aB, 2.42 - z * .05, o), eB = lerp(P.eB, -.2, o), lean = lerp(P.lean, .06, o)
    const lijf = (f: () => void) => { c.save(); c.translate(0, h.heupY); c.rotate(lean); f(); c.restore() }
    const hand = (x: number, y: number, a: number, e: number): [number, number] => {
      const q = a + e, lx = px(x) + Math.sin(a) * BOVENARM + Math.sin(q) * 11, ly = px(y) + Math.cos(a) * BOVENARM + Math.cos(q) * 11
      return [lx * Math.cos(lean) - ly * Math.sin(lean), h.heupY + lx * Math.sin(lean) + ly * Math.cos(lean)]
    }
    if (o > .5) {
      // de sjaal als parachute: een brede bolle boog over het hoofd, met de franjes fladderend onder de handen
      const [ax, ay] = hand(-118, -240, aF, eF), [bx, by] = hand(104, -240, aB, eB), hoog = 50 * (o - .1), S0 = .12
      lint((u) => {
        const q = (u - S0) / (1 - 2 * S0), fl = Math.sin(klok.t * 15 + u * 30)
        if (q < 0) return [ax + q * 40 + fl * 1.8 * -q * 4, ay - q * 105]
        if (q > 1) return [bx + (q - 1) * 40 + fl * 1.8 * (q - 1) * 4, by + (q - 1) * 105]
        const boog = Math.sin(q * Math.PI), wijd = -Math.cos(q * Math.PI) * ((bx - ax) / 2 + 15 * Math.sqrt(boog))
        return [(ax + bx) / 2 + wijd, lerp(ay, by, q) - boog * (hoog + Math.sin(klok.t * 11 + q * 9) * 1.4)]
      }, 1, (u) => 1 + 1.1 * Math.pow(Math.sin(klem((u - S0) / (1 - 2 * S0), 0, 1) * Math.PI), .8), (u) => u < .5 ? 1 - Math.min(u * 1.9, .95) : 1 - Math.min((1 - u) * 1.9, .95), 60)
    }
    lijf(() => { cape(); arm(px(104) - P.draai, px(-240), aB, eB, true, o > .5) })
    been(px(50), P.ax, P.ay, P.at, true)
    been(px(-34), P.vx, P.vy, P.vt, false)
    lijf(() => {
      blok('heup')
      c.save(); c.translate(px(6), px(-322) + h.hoofd * .7); c.rotate(P.kop * (1 - o) - lean * .45)
      blok('hoofd'); c.translate(px(40), px(-196)); blok(gezicht); blok('bril'); c.restore()
      blok('romp'); blok('slab')
      c.save(); c.translate(px(4), px(-306) + h.hoofd * .3); c.scale(.86, .8); stuk('ring'); c.restore()
      arm(px(-118) + P.draai, px(-240), aF, eF, false, o > .5, o < .5 && !h.spin)
    })
  }
  /** De sjaal draait boven het hoofd rond als een propeller. */
  function propeller() {
    const k = .78 * W, b = 604 * k * 1.55, hh = 248 * k * 1.15, y = h.y + h.heupY - 80, x = h.x + h.facing * 1.5
    for (const z of [0, Math.PI]) {
      const a = klok.t * 17 + z, s2 = Math.cos(a)
      c.save(); c.translate(x, y + Math.sin(a) * 4); c.scale(Math.abs(s2) < .35 ? Math.sign(s2 || 1) * .35 : s2, 1); c.globalAlpha = .96
      c.drawImage(beeld.robot, 1396 * BLAD, 1168 * BLAD, 604 * BLAD, 248 * BLAD, -b, -hh / 2, b, hh); c.restore()
    }
    c.save(); c.globalAlpha = .3; c.fillStyle = '#e2463c'; c.beginPath(); c.ellipse(x, y, b * .95, 11, 0, 0, Math.PI * 2); c.fill()
    c.globalAlpha = .85; c.strokeStyle = '#ffd9d0'; c.lineWidth = 2.5; for (const q of [0, 2.1, 4.2]) { c.beginPath(); c.ellipse(x, y, b, 12, 0, klok.t * 13 + q, klok.t * 13 + q + .9); c.stroke() } c.restore()
  }

  // ---------- Tekenen: wereld ----------
  function hash(x: number, y: number) { let n = x * 374761393 + y * 668265263; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }

  /** Tekent een stuk van het blad van de Dinovallei (scripts/schilder/springland.js), met het punt (ax, ay) van het stuk op x, y. */
  function dino(naam: keyof typeof DINO, x: number, y: number, w: number, ax = .5, ay = .5) { const [sx, sy, sw, sh] = DINO[naam], H = w * sh / sw; c.drawImage(beeld.dino, sx, sy, sw, sh, x - w * ax, y - H * ay, w, H) }

  /** Tekent een ding met zijn midden op x en zijn onderkant op y. */
  function ding(naam: DingNaam, x: number, y: number, w: number, scheef = 0, hoog = 1) {
    if (naam in DINO) { c.save(); c.translate(x, y); if (scheef) c.transform(1, 0, scheef, 1, 0, 0); c.scale(1, hoog); dino(naam as keyof typeof DINO, 0, 0, w, .5, 1); c.restore(); return }
    const [sx, sy, sw, sh, vel] = DING[naam], H = w * sh / sw * hoog, k = vel ? .75 : .5
    c.save(); c.translate(x, y); if (scheef) c.transform(1, 0, scheef, 1, 0, 0)
    c.drawImage(beeld[vel ?? 'dingen'], sx * k, sy * k, sw * k, sh * k, -w / 2, -H, w, H); c.restore()
  }

  // versiering op elk stuk grond, op vaste willekeurige plekken en niet waar er iets staat
  type Plant = [naam: DingNaam, x: number, rij: number, w: number]
  const VERSIERING: Plant[] = [], VOORAAN: Plant[] = []
  {
    const bezet = [...doornen.map((d) => [d.x / T, d.w / T / 2 + .7]), ...veren.map((v) => [v.x / T, 1.4]), ...vlaggen.map((v) => [v.x / T, 1.3]), ...kratten.map((k) => [k.x + .5, 1.2]), ...barsten.map((b) => [b.x + b.n / 2, b.n / 2 + .6]), ...(POORT ? [[POORT.x / T, 4]] : [])]
    for (const [a, b, rij] of LV.grond) for (let x = a + .9, n = 0; x < b + .2; n++) {
      const [naam, w, half] = OMG.planten[Math.floor(hash(Math.round(x * 10), rij + n) * OMG.planten.length)]
      const vrij = (q: number, m: number) => q - m > a - .1 && q + m < b + 1.1 && !bezet.some(([p, z]) => Math.abs(p - q) < z + m - .5)
      if (vrij(x, half)) VERSIERING.push([naam, x, rij, w * (.88 + hash(n, a) * .25)])
      const v = x + 1.1; if (OMG.struiken && hash(a + n, 7) < .4 && vrij(v, .4)) VOORAAN.push(['gras', v, rij, 28])
      x += OMG.stap + hash(n + 3, a + 5) * 1.6
    }
  }

  // stukken grond met dezelfde hoogte horen bij elkaar
  const GRONDEN = (() => {
    const los = (x: number, y: number) => kratten.some(k => k.x === x && k.y === y) || barsten.some((b) => b.y === y && x >= b.x && x < b.x + b.n) || blokken.some(([a, b, op, onder]) => x >= a && x <= b && y >= op && y <= onder)
    const top = (x: number) => { for (let y = 0; y < RIJ; y++) if (veld[y][x] === '#' && !los(x, y)) return y; return -1; }
    const uit: Grond[] = []; let x = 0
    while (x < BREED) { const t = top(x); let e = x; while (e + 1 < BREED && top(e + 1) === t) e++; if (t >= 0) uit.push({ a: x, b: e + 1, t, l: x > 0 ? top(x - 1) : t, r: e + 1 < BREED ? top(e + 1) : t }); x = e + 1; }
    return uit.sort((a, b) => a.t - b.t)
  })()
  const EILANDEN: { x: number; y: number; n: number }[] = []; for (let y = 0; y < RIJ; y++) for (let x = 0; x < BREED; x++) if (veld[y][x] === '=' && (x === 0 || veld[y][x - 1] !== '=')) { let n = 1; while (veld[y][x + n] === '=') n++; EILANDEN.push({ x, y, n }); }

  function klaarzetten() {             // een keer na het laden: gloed, donkere kopie, wazige struiken
    const nieuw = (w: number, hh: number, f: (x: CanvasRenderingContext2D) => void) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = hh; f(cv.getContext('2d')!); return cv; }
    const bol = (x: CanvasRenderingContext2D, y: number, r0: number, r1: number, stops: [number, string][]) => { const g = x.createRadialGradient(32, y, r0, 32, 32, r1); for (const [q, kl] of stops) g.addColorStop(q, kl); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
    gloed = nieuw(64, 64, (x) => bol(x, 32, 0, 32, [[0, 'rgba(255,240,170,1)'], [.3, 'rgba(255,220,120,.45)'], [1, 'rgba(255,210,100,0)']]))
    pluis = nieuw(64, 64, (x) => bol(x, 28, 4, 31, [[0, 'rgba(255,252,240,1)'], [.55, 'rgba(250,236,212,.75)'], [1, 'rgba(240,215,185,0)']]))
    tocht = nieuw(64, 128, (x) => {          // de windkolom: zacht aan alle randen
      const v = (g: CanvasGradient, st: [number, number][]) => { for (const [q, a] of st) g.addColorStop(q, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, 64, 128) }
      v(x.createLinearGradient(0, 0, 0, 128), [[0, 0], [.3, .3], [1, .42]]); x.globalCompositeOperation = 'destination-in'; v(x.createLinearGradient(0, 0, 64, 0), [[0, 0], [.3, 1], [.7, 1], [1, 0]])
    })
    // ledematen aan de achterkant iets donkerder
    robotVer = nieuw(beeld.robot.width, beeld.robot.height, (x) => { x.drawImage(beeld.robot, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(48,30,84,.25)'; x.fillRect(0, 0, beeld.robot.width, beeld.robot.height); })
    if (OMG.midden) { const b = beeld[OMG.midden]; midden = nieuw(b.width, b.height, (x) => { x.drawImage(b, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = OMG.waas; x.fillRect(0, 0, b.width, b.height); }); }
    if (OMG.struiken) { const [sx, sy, sw, sh] = DING.struik; struikWaas = nieuw(260, 230, (x) => { x.filter = 'blur(5px)'; x.drawImage(beeld.dingen, sx * .5, sy * .5, sw * .5, sh * .5, 20, 20, 220, 194); x.filter = 'none'; x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(16,44,56,.55)'; x.fillRect(0, 0, 260, 230); }); }
  }

  function maat(w: number, hh: number, schermDpr: number) {
    dpr = Math.min(schermDpr, scherp)
    doek.width = Math.round(w * dpr); doek.height = Math.round(hh * dpr)
    M.scherm.w = w; M.scherm.h = hh; M.schaal(); c.imageSmoothingQuality = 'high'
  }

  function tekenAchtergrond() {
    const cssW = M.scherm.w, cssH = M.scherm.h
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    const w = beeld[OMG.ver], k = Math.max(cssW * 1.16 / w.width, cssH * 1.12 / w.height), deelX = cam.x / Math.max(1, BREED * T - zicht.w), deelY = klem((cam.y + 6 * T) / Math.max(1, RIJ * T + 6 * T - zicht.h), 0, 1)
    c.drawImage(w, -deelX * (w.width * k - cssW), -deelY * (w.height * k - cssH), w.width * k, w.height * k)
    // de rij in het midden: bomen op een vilten heuvel, of reuzenspullen op de werktafel
    if (!midden) return
    const ks = S * .4, bw = midden.width * ks, bh = midden.height * ks, f = .42, off = ((cam.x * S * f) % bw + bw) % bw
    const voet = (VLOER + 26 - cam.y) * S * .82 + cssH * .1
    for (let x = -off; x < cssW; x += bw) c.drawImage(midden, x, voet - bh * OMG.voet, bw, bh)
    c.fillStyle = OMG.heuvel; c.beginPath(); c.moveTo(0, cssH)
    const golf = OMG.struiken || D ? 5 * S : 0
    for (let x = 0; x <= cssW + 20; x += 20) c.lineTo(x, voet - 7 * S + Math.sin((x + cam.x * S * f) / (70 * S)) * golf)
    c.lineTo(cssW + 20, cssH); c.fill()
    c.strokeStyle = 'rgba(255,244,214,.6)'; c.lineWidth = 1.6 * S; c.setLineDash([7 * S, 5 * S]); c.lineDashOffset = cam.x * S * f; c.beginPath()
    for (let x = 0; x <= cssW + 20; x += 20) c.lineTo(x, voet + Math.sin((x + cam.x * S * f) / (70 * S)) * golf)
    c.stroke(); c.setLineDash([])
  }

  function tekenGrond(g: Grond) {
    const X0 = g.a * T, X1 = g.b * T, Y = g.t * T, k = .24, im = beeld[OMG.grond], iw = im.width, onder = g.onder ?? RIJ * T + 60   // het beeld staat op 75%
    if (X1 < cam.x - 20 || X0 > cam.x + zicht.w + 20) return
    const openL = g.a > 0 && (g.l < 0 || g.l > g.t), openR = g.b < BREED && (g.r < 0 || g.r > g.t), P = iw * k, van = Math.floor(X0 / P) * P
    const [gt, kap, hout0, houtH] = OMG.maten                                 // grasrand en houtlaag in het beeld
    // hout en lapjes, laag onder laag
    c.save(); c.beginPath(); c.rect(X0, Y, X1 - X0, onder - Y); c.clip()
    for (let y = Y - 5 + (hout0 - gt + 4) * k, n = 0; y < onder; y += houtH * k, n++) {
      const sch = n * 137 * k % P
      for (let x = van - sch; x < X1; x += P) c.drawImage(im, 0, hout0, iw, houtH, x, y, P + .5, houtH * k + .5)
      c.fillStyle = 'rgba(50,20,30,.45)'; c.fillRect(X0, y + houtH * k - 1.6, X1 - X0, 2)
    }
    const d = c.createLinearGradient(0, Y, 0, Y + 5 * T); d.addColorStop(0, 'rgba(52,20,44,0)'); d.addColorStop(.25, 'rgba(52,20,44,.12)'); d.addColorStop(1, 'rgba(52,20,44,.62)')
    c.fillStyle = d; c.fillRect(X0, Y, X1 - X0, onder - Y)
    if (openL) { c.fillStyle = 'rgba(52,20,44,.32)'; c.fillRect(X0, Y, 5, onder - Y); }
    if (openR) { c.fillStyle = 'rgba(52,20,44,.32)'; c.fillRect(X1 - 5, Y, 5, onder - Y); }
    c.restore()
    c.strokeStyle = '#3a1428'; c.lineWidth = 2.4; c.beginPath()
    if (openL) { c.moveTo(X0, Y + 10); c.lineTo(X0, onder); } if (openR) { c.moveTo(X1, Y + 10); c.lineTo(X1, onder); } c.stroke()
    // grasrand
    const G0 = X0 - (openL ? 7 : 0), G1 = X1 + (openR ? 7 : 0), Yk = Y - 5, Hk = (kap + 10) * k
    c.save(); c.beginPath(); c.roundRect(G0, Yk - 1, G1 - G0, Hk + 3, [openL ? 11 : 0, openR ? 11 : 0, openR ? 13 : 0, openL ? 13 : 0]); c.clip()
    for (let x = van - P; x < G1; x += P) if (x + P > G0) c.drawImage(im, 0, gt - 4, iw, kap + 14, x, Yk, P + .5, (kap + 14) * k)
    c.restore()
    c.strokeStyle = D?.rand ?? '#26401c'; c.lineWidth = 2.2; c.beginPath()
    if (openL) { c.moveTo(G0 + 11, Yk); c.quadraticCurveTo(G0, Yk, G0, Yk + 11); c.lineTo(G0, Yk + Hk - 8); c.quadraticCurveTo(G0, Yk + Hk + 1, G0 + 7, Yk + Hk + 1); }
    if (openR) { c.moveTo(G1 - 11, Yk); c.quadraticCurveTo(G1, Yk, G1, Yk + 11); c.lineTo(G1, Yk + Hk - 8); c.quadraticCurveTo(G1, Yk + Hk + 1, G1 - 7, Yk + Hk + 1); }
    c.stroke()
  }
  function plant([naam, x, rij, w]: Plant) {
    const X = x * T; if (X < cam.x - 60 || X > cam.x + zicht.w + 60) return
    const dx = X - h.x, bij = Math.abs(h.y - rij * T) < 40 ? Math.max(0, 1 - Math.abs(dx) / 34) * klem(h.vx / FYS.max, -1, 1) : 0   // buigt mee als je erlangs loopt
    ding(naam, X, rij * T + 2, w, -(Math.sin(klok.t * 1.5 + x * 1.7) * .035 + bij * .28))
  }
  /** Water of lava onder in de kuilen, met een gestikt golfje. */
  function tekenPlas([kleur, licht]: [string, string]) {
    const y0 = RIJ * T - 34, x0 = cam.x - 20, x1 = cam.x + zicht.w + 20; if (y0 > cam.y + zicht.h) return
    const golf = (x: number, d: number) => y0 + d + Math.sin(x / 30 + klok.t * 1.6) * 4
    c.fillStyle = kleur; c.beginPath(); c.moveTo(x0, RIJ * T + 80); for (let x = x0; x <= x1; x += 14) c.lineTo(x, golf(x, 0)); c.lineTo(x1, RIJ * T + 80); c.fill(); c.strokeStyle = '#3a1428'; c.lineWidth = 3; c.stroke()
    c.strokeStyle = licht; c.lineWidth = 2.4; c.setLineDash([9, 7]); c.beginPath(); for (let x = x0; x <= x1; x += 14) c.lineTo(x, golf(x, 11)); c.stroke(); c.setLineDash([])
  }
  /** Druipstenen: ze trillen voor ze vallen. */
  function tekenDruipers() { for (const d of druipers) if (d.staat !== 3 && inBeeld(d.x)) { const w = LV.baas ? 46 : 42, tril = d.staat === 1 && d.t > 0 ? Math.sin(klok.t * 75) * 2.4 : 0; c.globalAlpha = d.in; c.save(); c.translate(d.x + tril, d.y - 4); c.scale(1, d.in); dino('druipsteen', 0, 0, w, .5, 0); c.restore(); c.globalAlpha = 1 } }
  function tekenTerrein() {
    if (D) tekenPlas(D.plas)
    for (const e of EILANDEN) {
      if ((e.x + e.n + 1) * T < cam.x || (e.x - 1) * T > cam.x + zicht.w) continue
      if (OMG.plankjes) { touwen((e.x + e.n / 2) * T, e.y * T + 6, e.n * T / 2 - 8, 5); tekenGrond({ a: e.x, b: e.x + e.n, t: e.y, l: -1, r: -1, onder: e.y * T + 50 }); continue; }
      if (D) { const w = e.n * T + 18; dino('boomstam', (e.x + e.n / 2) * T, e.y * T - 5, w, .5, 30 / 210); continue }
      const w = e.n * T + 14, X = (e.x + e.n / 2) * T, k = w / 900, [sx, sy, sw, sh] = DING.eiland
      c.drawImage(beeld.dingen, sx * .5, sy * .5, sw * .5, sh * .5, X - sw * k / 2, e.y * T - (258 - sy) * k, sw * k, sh * k)
    }
    for (const g of GRONDEN) tekenGrond(g)
    for (const [a, b, op, onder] of blokken) {
      const y = (onder + 1) * T; tekenGrond({ a, b: b + 1, t: op, l: -1, r: -1, onder: y })
      c.strokeStyle = '#3a1428'; c.lineWidth = 3; c.beginPath(); c.moveTo(a * T, y); c.lineTo((b + 1) * T, y); c.stroke()
    }
    for (const b of barsten) if (!b.weg && inBeeld((b.x + b.n / 2) * T, b.n * T)) for (let i = 0; i < b.n; i++) { const w = T + 2; c.save(); c.translate((b.x + i + .5) * T, (b.y + .5) * T); c.scale(i % 2 ? -1 : 1, 1.3); dino('barst', 0, 0, w); c.restore() }
    for (const v of VERSIERING) plant(v)
    for (const k of kratten) if (!k.weg) ding('krat', (k.x + .5) * T, (k.y + 1) * T + 1, T + 3, 0, .97)
  }
  function tekenVeren() { if (D) { for (const v of veren) { const q = klem(v.sq, -.3, .5); c.save(); c.translate(v.x, v.y + 4); c.scale(1 + q * .3, 1 - q * .8); dino('bolbuik', 0, 0, 104, .5, .97); c.restore() } return } for (const v of veren) ding('paddenstoel', v.x, v.y + 2, 62 * (1 + klem(v.sq, -.3, .5) * .4), 0, 1 - klem(v.sq, -.3, .5)); }

  const inBeeld = (x: number, m = 80) => x > cam.x - m && x < cam.x + zicht.w + m
  function tekenSterren() {
    for (const s of sterren) {
      if (s.weg || !inBeeld(s.x)) continue
      const y = s.y + Math.sin(klok.t * 2.6 + s.x * .02) * 4, g = 30 + Math.sin(klok.t * 4 + s.x) * 3
      c.globalAlpha = .55; c.drawImage(gloed, s.x - g, y - g, g * 2, g * 2); c.globalAlpha = 1
      c.save(); c.translate(s.x, y); c.scale(Math.cos(klok.t * 1.8 + s.x * .01) * .2 + .8, 1); ding('ster', 0, 14, 29); c.restore()
    }
    for (const s of tandwielen) {
      if (s.weg || !inBeeld(s.x)) continue
      const y = s.y + Math.sin(klok.t * 2) * 5, g = 64 + Math.sin(klok.t * 3) * 6
      c.globalAlpha = .8; c.drawImage(gloed, s.x - g, y - g, g * 2, g * 2); c.globalAlpha = 1
      c.save(); c.translate(s.x, y); c.rotate(klok.t * .8); los2('tandwiel', 0, 0, 52); c.restore()
    }
  }

  // uitsnedes op het blad van het level (volle maat; bewaard op halve grootte)
  type LosNaam = keyof typeof LOS
  const LOS = {
    wolbol: [97, 62, 411, 396], voet: [590, 108, 401, 314], hommel: [1138, 12, 408, 443], vleugel: [1652, 84, 335, 341], doorn: [17, 591, 701, 205],
    plank: [749, 584, 582, 210], tandwiel: [1375, 504, 330, 324], hart: [1733, 550, 296, 261], paal: [104, 888, 296, 619], vaan: [526, 1024, 378, 254], poort: [994, 855, 907, 648]
  }
  /** Tekent een los ding van breedte w, met het punt (ax, ay) van het beeld (0 tot 1) op x, y. */
  function los2(naam: LosNaam, x: number, y: number, w: number, ax = .5, ay = .5) { const [sx, sy, sw, sh] = LOS[naam], H = w * sh / sw; c.drawImage(beeld.level, sx * .5, sy * .5, sw * .5, sh * .5, x - w * ax, y - H * ay, w, H); }

  /** Twee touwen vanaf een plank naar boven, uit beeld. */
  function touwen(x: number, y: number, half: number, dik: number) {
    for (const z of [-1, 1]) {
      c.beginPath(); c.moveTo(x + z * half, y); c.lineTo(x + z * (half + 6), cam.y - 20)
      c.strokeStyle = '#4a2418'; c.lineWidth = dik; c.stroke(); c.strokeStyle = dik < 4 ? '#e8dcc4' : '#d2a56b'; c.lineWidth = dik - 2 + (dik < 4 ? .4 : 0); c.stroke()
      if (dik > 4) { c.strokeStyle = 'rgba(110,60,30,.55)'; c.setLineDash([1.5, 4]); c.stroke(); c.setLineDash([]); }
    }
  }
  /** In de Dinovallei: een langnek als lift (zijn hals komt uit de diepte), of een bot aan draadjes dat losschiet. */
  function tekenDinoPlaat(p: (typeof platen)[number]) {
    const x = p.x + p.w / 2
    if (p.soort === 'val') {
      const w = p.w + 26, tril = p.t > 0 && !p.valt ? Math.sin(klok.t * 70) * 1.6 : 0
      c.globalAlpha = p.in; if (!p.valt) touwen(x + tril, p.y + 8, p.w / 2 - 6, 3); c.save(); c.translate(x + tril, p.y - 7); if (p.valt) c.rotate(p.t * .25); dino('bot', 0, 0, w, .5, .08); c.restore(); c.globalAlpha = 1; return
    }
    const w = p.w + 34, k = w / 360, ax = x + w * .32, ay = p.y + 118 * k, bx = p.x0 + p.dx / 2 + p.w * .9, by = Math.max(ay + 120, RIJ * T + 30), n = Math.ceil((by - ay) / 17)
    for (let i = n; i >= 0; i--) { const u = i / n, v = u * u * (3 - 2 * u); dino('nekkraal', lerp(ax, bx, v) + Math.sin(u * 3.14) * 14, lerp(ay, by, u), 40 + u * 14) }
    dino('langnek', x, p.y - 2, w, .5, 26 / 190)
  }
  function tekenPlaten() {
    for (const p of platen) {
      if (!inBeeld(p.x + p.w / 2, p.w)) continue
      if (D) { tekenDinoPlaat(p); continue }
      const w = p.w + 12, k = w / 582, dun = p.soort === 'val', tril = dun && p.t > 0 && !p.valt ? Math.sin(klok.t * 70) * 1.6 : 0
      c.globalAlpha = p.in; if (!p.valt) touwen(p.x + p.w / 2 + tril, p.y - 62 * k, w / 2 - 48 * k, dun ? 3 : 5)
      c.save(); c.translate(p.x + p.w / 2 + tril, p.y); if (p.valt) c.rotate(p.t * .25)
      const [sx, sy, sw, sh] = LOS.plank; c.drawImage(beeld.level, sx * .5, sy * .5, sw * .5, sh * .5, -w / 2, -88 * k, w, sh * k); c.restore(); c.globalAlpha = 1
    }
  }
  function tekenDoornen() { for (const d of doornen) if (!d.weg && inBeeld(d.x, 120)) if (D) dino(D.doorn, d.x, d.y + 4, d.w + 14, .5, 1); else los2('doorn', d.x, d.y + 4, d.w + 14, .5, 1); }
  function tekenVlaggen() {
    for (const v of vlaggen) {
      if (!inBeeld(v.x, 120)) continue
      const Y = lerp(v.y - 40, v.y - 88, v.op), n = 14, [sx, sy, sw, sh] = LOS.vaan, w = 62, H = w * sh / sw, br = lerp(.7, 1, v.op)
      los2('paal', v.x, v.y + 3, 54, .5, 1)
      for (let i = 0; i < n; i++) {                              // de vaan wappert in smalle plakjes
        const q = i / n, g = Math.sin(klok.t * 4 - q * 4) * q * 5 * (.3 + .7 * v.op) + (1 - v.op) * q * q * 26
        c.drawImage(beeld.level, (sx + q * sw) * .5, sy * .5, sw / n * .5 + 1, sh * .5, v.x + 6 + q * w * br, Y - H / 2 + g, w / n * br + .8, H)
      }
    }
  }
  function tekenPoort() {
    if (!POORT || !inBeeld(POORT.x, 260)) return
    if (D) { const g = 74 + Math.sin(klok.t * 3) * 6; dino('eipoort', POORT.x, POORT.y + 7, 232, .5, 1); c.globalAlpha = .55; c.drawImage(gloed, POORT.x - g, POORT.y - 92 - g, g * 2, g * 2); c.globalAlpha = 1; return }
    los2('poort', POORT.x, POORT.y + 8, 330, .5, 1)
    const g = 60 + Math.sin(klok.t * 3) * 6; c.globalAlpha = .5; for (const [x, y] of [[-119, 122], [6, 108], [130, 122]]) c.drawImage(gloed, POORT.x + x - g, POORT.y - y - g, g * 2, g * 2); c.globalAlpha = 1
  }
  const minKeer = (k: number) => Math.abs(k) < .3 ? .3 * (Math.sign(k) || 1) : k
  function tekenBeesten() {
    for (const b of wolbollen) {
      if (b.weg || !inBeeld(b.x)) continue
      const pl = b.plat > 0 ? klem((.42 - b.plat) * 12, 0, 1) : 0, lucht = b.y < b.vloer - 2
      c.save(); c.globalAlpha = b.plat > 0 ? klem(b.plat * 6, 0, 1) : 1; c.translate(b.x, b.y); c.scale(-minKeer(b.keer), 1)
      for (const z of [.5, 0]) {                                 // eerst de achterste voet
        const f = (b.fase + z) * Math.PI * 2, vx = lucht ? (z ? 9 : -7) : Math.cos(f) * 11 + (z ? 5 : -3), vy = lucht ? 5 : Math.max(0, Math.sin(f)) * 7
        if (D) dino('voetdino', vx * 1.3 + 4, 2 - vy, 27, .5, 1); else los2('voet', vx, 2 - vy, 27, .5, 1)
      }
      const wip = lucht ? 0 : Math.abs(Math.cos(b.fase * Math.PI * 2)) * 3
      c.translate(0, -8 - wip); c.rotate(Math.sin(b.fase * Math.PI * 2) * .07); c.scale(1 + pl * .35, lucht ? 1.06 : 1 - pl * .62); if (D) dino(b.stekel ? 'stekelbol' : 'driehoorn', 4, 2, b.stekel ? 92 : 84, .5, .97); else los2('wolbol', 0, 0, 58, .5, .97); c.restore()
    }
    for (const b of hommels) {
      if (!inBeeld(b.x)) continue
      if (b.weg > 0) { if (b.val < .7) { c.save(); c.globalAlpha = 1 - b.val / .7; c.translate(b.x, b.y + b.val * b.val * 500); c.rotate(b.val * 6); if (D) dino('vlieger', 0, 0, 80); else los2('hommel', 0, 0, 52); c.restore(); } continue; }
      c.save(); c.translate(b.x, b.y); c.scale(h.x < b.x ? 1 : -1, 1); c.rotate(Math.sin(klok.t * 3 + b.fase) * .08)
      if (D) { const sl = Math.sin(klok.t * 9 + b.fase * 9); for (const z of [1, 0]) { c.save(); c.translate(z ? 16 : 6, -8); c.scale(1, (z ? .9 : 1) * (sl * .8 + .25)); c.globalAlpha = z ? .75 : 1; if (!z) { c.restore(); dino('vlieger', 0, -2 - sl * 3, 82, .5, .56); c.save(); c.translate(8, -10); c.scale(1, sl * .8 + .25) } dino('vleugeldino', 0, 0, 56, .3, .95); c.restore() } c.restore(); continue }
      const sl = Math.sin(klok.t * 46 + b.fase * 9)
      for (const z of [1, 0]) { c.save(); c.translate(z ? 9 : 3, -14); c.rotate(-.25 + z * .5 + sl * .42); c.globalAlpha = z ? .6 : .85; los2('vleugel', 0, 0, 34, .02, .97); c.restore(); }
      los2('hommel', 0, -3, 54, .5, .55); c.restore()
    }
  }
  /** Opwaartse wind: slierten pluis die naar boven drijven. */
  function tekenWind() {
    for (const w of M.winden) {
      if (!inBeeld(w.x, w.w)) continue
      const onder = Math.min(w.onder, cam.y + M.zicht.h + 40), hoog = onder - w.op
      c.drawImage(tocht, w.x - w.w / 2 - 14, w.op - 30, w.w + 28, hoog + 30)
      c.strokeStyle = '#fff'; c.lineCap = 'round'
      for (let i = 0; i < 7; i++) {
        const u = (klok.t * (.34 + hash(i, 4) * .16) + hash(i, 9)) % 1, y = onder - u * hoog, x = w.x + (hash(i, 2) - .5) * w.w * .8
        c.globalAlpha = Math.sin(u * Math.PI) * .75; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + 46); c.bezierCurveTo(x + 9, y + 30, x - 9, y + 16, x, y); c.stroke()
        c.drawImage(pluis, x - 7, y - 10, 14, 14)
      }
      c.globalAlpha = 1; c.lineCap = 'butt'
    }
  }

  // ---------- Tekenen: Krokoniet ----------
  type BaasNaam = keyof typeof BAAS
  const BAAS = {
    bovenkaak: [96, 48, 1545, 513], onderkaak: [36, 694, 1098, 275], wiel: [1153, 650, 325, 349], staart: [1503, 632, 511, 338], niet: [39, 1156, 331, 271],
    golf: [380, 1165, 400, 239], knop: [791, 1146, 275, 287], slot: [1076, 1143, 286, 294], kroon: [1373, 1170, 269, 220], kracht: [1656, 1101, 361, 362]
  }
  /** Tekent een stuk van het blad van de baas, met het punt (px, py) van het blad op de oorsprong en schaal k. */
  function kaak(naam: BaasNaam, px: number, py: number, k: number) { const [sx, sy, sw, sh] = BAAS[naam]; c.drawImage(beeld.baas, sx * .5, sy * .5, sw * .5, sh * .5, (sx - px) * k, (sy - py) * k, sw * k, sh * k); }
  function baasStuk(naam: BaasNaam, x: number, y: number, w: number) { const [, , sw, sh] = BAAS[naam]; c.save(); c.translate(x, y); kaak(naam, BAAS[naam][0] + sw / 2, BAAS[naam][1] + sh / 2, w / sw); c.restore(); }
  function tekenBaas() {
    const b = M.baas; if (!LV.baas) return
    if (LV.baas.soort === 'zuigorex') { for (const n of M.nieten) if (!n.weg) { c.save(); c.translate(n.x, n.y); c.rotate(Math.sin(klok.t * 9 + n.x * .01) * .2); if (n.vx > 0) c.scale(-1, 1); dino('stofpluis', 0, 0, 62); c.restore() } if (b.aan) tekenZuigorex(b); return }
    for (const n of M.nieten) if (!n.weg) { c.save(); c.translate(n.x, n.y); c.scale(n.vx < 0 ? 1 : -1, 1); baasStuk('niet', 0, 0, 44); c.restore(); }
    for (const g of M.golven) if (!g.weg) { const u = Math.min(1, g.t * 5); c.save(); c.translate(g.x, LV.baas.rij * T + 3); c.scale(g.vx < 0 ? -1 : 1, u * (1 + Math.sin(g.t * 18) * .1)); baasStuk('golf', 0, -20, 70); c.restore(); }
    if (b.aan) tekenKrokoniet(b)
  }
  function tekenKrokoniet(b: Pick<Motor['baas'], 'x' | 'y' | 'keer' | 'flits' | 'fase' | 'bek' | 'zak' | 'wiel'>) {
    const klemt = b.fase === 'klem', kb = 232 / 1545, ko = 232 / 1098            // boven- en onderkaak zijn even lang
    c.save(); c.translate(b.x, b.y); c.scale(-minKeer(b.keer), 1)
    if (b.flits > 0) c.globalAlpha = .65 + .35 * Math.sin(klok.t * 80)
    const tril = b.fase === 'weg' || klemt ? Math.sin(klok.t * 40) * 1.6 : 0; c.translate(tril, 0)
    // staart, wielen, onderkaak, bovenkaak: de scharnier zit rechts (hij kijkt naar links)
    const zak = b.zak * 9, HX = 96, HY = -44 + zak
    c.save(); c.translate(HX + 6, -26 + zak); c.rotate(Math.sin(klok.t * (klemt ? 9 : 3)) * .12); kaak('staart', 1520, 880, .17); c.restore()
    for (const x of [-72, 66]) { c.save(); c.translate(x, -17); c.rotate(-b.wiel * (b.keer < 0 ? 1 : -1)); baasStuk('wiel', 0, 0, 36); c.restore(); }
    c.save(); c.translate(HX, HY); kaak('onderkaak', 1032, 815, ko * .98); c.restore()
    c.save(); c.translate(HX, HY); c.rotate(b.bek * .52); kaak('bovenkaak', 1463, 465, kb * 1.02)
    c.translate(-50, -58); c.rotate(-.12); baasStuk('kroon', 0, -6, 40); c.restore()
    c.restore(); c.globalAlpha = 1
    if (klemt) {                                                // duizelig: hier moet je op springen
      for (let i = 0; i < 5; i++) { const a = klok.t * 4 + i / 5 * Math.PI * 2; c.fillStyle = '#ffd23e'; ster(b.x + Math.cos(a) * 58, b.y - 132 + Math.sin(a) * 12, 8 + Math.sin(a) * 2); }
      pijl(b.x, b.y - 176 + Math.sin(klok.t * 7) * 7, 1)
    }
  }
  /** Zuigorex: een rode stofzuiger met een dinokop aan een slang. De stofzak op zijn rug zwelt op terwijl hij slorpt. */
  function tekenZuigorex(b: Motor['baas']) {
    const t = klok.t, vol = b.fase === 'vol', stap = Math.sin(b.wiel * 3), z = b.zak
    c.save(); c.translate(b.x, b.y); c.scale(-minKeer(b.keer), 1); if (b.draai) { c.translate(0, -80); c.rotate(b.draai); c.translate(0, 80) }
    if (b.flits > 0) c.globalAlpha = .65 + .35 * Math.sin(t * 80)
    c.translate((vol ? Math.sin(t * 34) * 1.2 : 0), 0)
    // staart: een snoer met een stekker
    c.lineCap = 'round'; for (const [dik, kl] of [[11, '#3b1811'], [6.5, '#5b4a78']] as const) { c.strokeStyle = kl; c.lineWidth = dik; c.beginPath(); c.moveTo(70, -46); c.bezierCurveTo(112, -30, 110, -80 + Math.sin(t * 3) * 8, 138, -74 + Math.sin(t * 3) * 10); c.stroke() } c.lineCap = 'butt'
    c.save(); c.translate(146, -76 + Math.sin(t * 3) * 10); c.rotate(-.3 + Math.sin(t * 3) * .2); dino('stekker', 0, 0, 46); c.restore()
    dino('baaspoot', 42 + stap * 9, 2 - Math.max(0, stap) * 5, 52, .5, 1)
    // de stofzak achter op de rug
    const zw = 84 + b.vulling * 62 + Math.max(0, -z) * 34, zy = -84 - b.vulling * 6
    c.save(); c.translate(38, zy); c.rotate(.12 + Math.sin(t * (vol ? 16 : 3)) * (vol ? .05 : .02)); c.scale(1 + z * .16, 1 - z * .22); dino('stofzak', 0, 0, zw, .5, .86); c.restore()
    c.save(); c.translate(0, -8); c.scale(1 + z * .05, 1 - z * .09); dino('baaslijf', 0, 0, 176, .5, 1); c.restore()
    dino('baaspoot', -34 - stap * 9, 4 - Math.max(0, -stap) * 5, 58, .5, 1)
    c.save(); c.translate(-44, -56); c.rotate(Math.sin(t * 5) * .16 - b.bek * .2); dino('baasarm', 0, 0, 40, .9, .2); c.restore()
    // de slang als hals, dan de kop met de zuigmond
    const strek = b.bek, kx = -96 - strek * 20 + (b.fase === 'geraakt' ? 16 : 0), ky = -104 + strek * 30 + Math.sin(t * 2.4) * 3 + z * 14
    for (let i = 0; i <= 5; i++) { const u = i / 5; c.save(); c.translate(lerp(-46, kx + 34, u), lerp(-100, ky - 2, u) - Math.sin(u * 3.14) * 12); c.rotate(1.25); dino('slangring', 0, 0, 42); c.restore() }
    c.save(); c.translate(kx, ky); c.rotate((b.fase === 'geraakt' ? Math.sin(t * 26) * .16 : vol ? -.16 + Math.sin(t * 10) * .05 : Math.sin(t * 2.4) * .04) - strek * .06); c.scale(1 + strek * .07, 1 + strek * .07); dino('baaskop', 0, 0, 138, .62, .46); baasStuk('kroon', 20, -55, 42); c.restore()
    c.restore(); c.globalAlpha = 1
    if (b.fase === 'zuig' && strek > .85) {                      // wat hij opslorpt: witte slierten naar zijn mond
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'
      for (let i = 0; i < 9; i++) { const u = (t * 1.9 + hash(i, 3)) % 1, ver = (1 - u) * 400 + 150, y = b.y - 84 + (hash(i, 7) - .5) * 190 * (1 - u); c.globalAlpha = Math.sin(u * Math.PI) * .7; c.beginPath(); c.moveTo(b.x + b.dir * ver, y); c.lineTo(b.x + b.dir * (ver + 54), y + (y - b.y + 84) * .14); c.stroke() }
      c.globalAlpha = 1; c.lineCap = 'butt'
    }
    if (vol) {
      for (let i = 0; i < 5; i++) { const a = t * 4 + i / 5 * Math.PI * 2; c.fillStyle = '#ffd23e'; ster(b.x + b.dir * 92 + Math.cos(a) * 46, b.y - 176 + Math.sin(a) * 10, 7 + Math.sin(a) * 2) }
      pijl(b.x - b.dir * 30, b.y - 226 + Math.sin(t * 7) * 7, 1)
    }
  }
  /** Een dikke pijl op een knoop: naar boven (tik!) of naar beneden (hier springen). */
  function pijl(x: number, y: number, richting: number) {
    c.save(); c.translate(x, y); baasStuk('knop', 0, 0, 42); c.scale(1, -richting); c.strokeStyle = '#fff8e7'; c.lineWidth = 5.5; c.lineCap = 'round'; c.lineJoin = 'round'
    c.beginPath(); c.moveTo(0, 10); c.lineTo(0, -10); c.moveTo(-8, -2); c.lineTo(0, -10); c.lineTo(8, -2); c.stroke(); c.restore()
  }
  function tekenBal() {
    if (!M.jacht.aan) return; const b = M.jacht, w = b.r * 2.06
    if (D) { c.save(); c.translate(b.x, b.y); c.save(); c.rotate(b.hoek); dino('ammoniet', 0, 0, w); c.restore(); dino('ammoogen', 34, -18 + Math.sin(b.hoek * 2) * 3, 104); c.restore(); return }
    c.save(); c.translate(b.x, b.y); c.rotate(b.hoek); c.scale(-1, 1); c.drawImage(beeld.bal, -w / 2, -w / 2 * .963, w, w * .963); c.restore()
  }
  function tekenDeeltjes() {
    for (const p of M.deeltjes) {
      const k = p.leven / p.duur
      if (p.s === 'stof') { const q = p.r * (1.7 + k * 1.6); c.globalAlpha = (1 - k) * .9; c.drawImage(pluis, p.x - q, p.y - q, q * 2, q * 2); }
      else if (p.s === 'snipper') { c.globalAlpha = Math.min(1, (1 - k) * 2); c.fillStyle = p.kl ?? '#fff'; c.save(); c.translate(p.x, p.y); c.rotate((p.h ?? 0) + p.leven * 7); c.scale(1, Math.cos(p.leven * 9 + (p.h ?? 0))); c.fillRect(-p.r, -p.r * .6, p.r * 2, p.r * 1.2); c.restore(); }
      else if (p.s === 'ring') { c.globalAlpha = 1 - k; c.strokeStyle = '#fff4b8'; c.lineWidth = 4 * (1 - k) + 1; c.beginPath(); c.arc(p.x, p.y, p.r + k * 46, 0, 7); c.stroke(); }
      else { c.globalAlpha = 1 - k; c.fillStyle = '#ffd23e'; ster(p.x, p.y, p.r * 1.3 * (1 - k * .5)); }
    }
    c.globalAlpha = 1
  }
  function ster(x: number, y: number, r: number) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }
  function tekenVoorgrond() {
    if (!struikWaas) return
    const cssW = M.scherm.w          // wazige struiken vlak voor de camera geven diepte
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    const P = 1150 * S, off = ((cam.x * S * 1.3) % P + P) % P, y = (RIJ * T - cam.y) * S
    for (let x = -off - 200 * S; x < cssW; x += P) for (const [ox, w] of [[330, 150], [430, 110], [900, 130]]) c.drawImage(struikWaas, x + ox * S, y - w * S * .42, w * S, w * S * .88)
  }
  /** Wordt het avond in dit level? Dat kleurt alleen de achtergrond. */
  function tekenAvond() {
    if (!LV.avond) return; const [van, tot] = LV.avond, cssW = M.scherm.w, cssH = M.scherm.h, a = klem((h.x / (BREED * T) - van) / (tot - van), 0, 1) * .42; if (a <= 0) return
    const g = c.createLinearGradient(0, 0, 0, cssH); g.addColorStop(0, `rgba(58,32,104,${a})`); g.addColorStop(1, `rgba(214,96,92,${a * .5})`)
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = g; c.fillRect(0, 0, cssW, cssH)
  }
  function tekenStand() {
    const cssW = M.scherm.w, cssH = M.scherm.h                // hartjes, tandwielen en sterren links boven
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    const m = klem(cssH * .062, 28, 44), x0 = (cssH < 520 ? 70 : 104), y = klem(cssH * .024, 10, 22) + m / 2
    for (let i = 0; i < MAXHART; i++) { const vol = i < spel.harten, k = vol && spel.harten === 1 ? 1 + Math.sin(klok.t * 9) * .08 : 1; c.globalAlpha = vol ? 1 : .28; los2('hart', x0 + m * (.5 + i * 1.12), y, m * k); }
    for (let i = 0; i < tandwielen.length; i++) { c.globalAlpha = i < spel.tandwielen ? 1 : .6; los2('tandwiel', x0 + m * (.5 + i * 1.12), y + m * 1.14, m * .94); }
    c.globalAlpha = 1; const xs = x0 + m * (MAXHART * 1.12 + .4), [sx, sy, sw, sh] = DING.ster; c.drawImage(beeld.dingen, sx * .5, sy * .5, sw * .5, sh * .5, xs, y - m * .52, m * 1.06, m * 1.02)
    c.font = `700 ${Math.round(m * .78)}px Fredoka, sans-serif`; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = m * .16; c.strokeStyle = 'rgba(42,24,80,.75)'; c.fillStyle = '#fff'
    c.strokeText(String(spel.sterren), xs + m * 1.24, y + 1); c.fillText(String(spel.sterren), xs + m * 1.24, y + 1)
    if (M.baas.aan) {                      // hoeveel keer nog op Krokoniet
      const n = M.baas.nodig, xb = cssW / 2 - (n - 1) * m * .62; baasStuk('kroon', xb - m * 1.3, y, m * 1.05)
      for (let i = 0; i < n; i++) { c.globalAlpha = i < n - M.baas.hits ? 1 : .3; baasStuk('knop', xb + i * m * 1.24, y, m); } c.globalAlpha = 1
    }
  }
  function tekenWissel() {
    const cssW = M.scherm.w, cssH = M.scherm.h, wis = M.wis
    if (!wis.fase) return; const k = M.glad(klem(wis.t, 0, 1)), open = wis.fase === 1 ? 1 - k : k
    c.setTransform(dpr, 0, 0, dpr, 0, 0); const x = klem((h.x - cam.x) * S, 0, cssW), y = klem((h.y - 40 - cam.y) * S, 0, cssH)
    c.fillStyle = '#2A1850'; c.beginPath(); c.rect(0, 0, cssW, cssH); c.arc(x, y, Math.max(0, open * Math.hypot(cssW, cssH)), 0, Math.PI * 2, true); c.fill()
  }
  function teken() {
    S = M.scherm.S
    tekenAchtergrond(); tekenAvond()
    const s = cam.schok * cam.schok * 9, sx = Math.sin(klok.t * 61) * s, sy = Math.cos(klok.t * 53) * s
    c.setTransform(S * dpr, 0, 0, S * dpr, (-cam.x + sx) * S * dpr, (-cam.y + sy) * S * dpr)
    tekenPoort(); tekenWind(); tekenPlaten(); tekenTerrein(); tekenVlaggen(); tekenVeren(); tekenDoornen(); tekenDruipers(); tekenSterren(); tekenBeesten(); tekenBaas(); tekenBal(); tekenFiguur()
    if (h.wacht && h.wachtT > .3 && !spel.klaar) pijl(h.x, h.y - 142 + Math.sin(klok.t * 6) * 6, -1)
    for (const v of VOORAAN) plant(v); tekenDeeltjes(); tekenVoorgrond(); tekenWissel(); tekenStand()
  }

  klaarzetten()
  return {
    teken, maat, tekenFiguur, ctx: c,
    /** Losse lagen voor een ander spel met hetzelfde figuurtje (Treinrennen); eerst `begin`, dan de lagen in wereldpunten. */
    begin() { S = M.scherm.S; return { dpr, S } },
    tekenKrokoniet, tekenSterren, tekenDeeltjes, ding,
    /** Iets minder scherp tekenen op een trage tablet, zodat het vlot blijft; false als het al op zijn laagst staat. */
    minderScherp() { if (dpr <= 1) return false; scherp = minderDan(dpr); dpr = scherp; return true },
    /** Tekent het hele level een keer in een ruk, zodat alle tekeningen klaarstaan voor het spel begint. */
    voorteken() {
      const { x, y } = cam
      for (let q = 0; q <= 8; q++) { cam.x = q / 8 * Math.max(0, BREED * T - zicht.w); teken() }
      if (pop) for (const d of Object.values(pop)) { c.drawImage(d.doek, 0, 0, d.b * W * S, d.h * W * S); c.drawImage(d.ver, 0, 0, d.b * W * S, d.h * W * S) }
      cam.x = x; cam.y = y; teken()
    },
  }
}
export type Tekenaar = ReturnType<typeof maakTekenaar>
