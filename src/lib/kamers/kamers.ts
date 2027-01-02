// De speelgoedkamers (docs/startscherm-kamer.md): de taakkamer met het prikbord, de leerkamer, de speelkamer en de eigen kamer.
// PixiJS tekent en beweegt alles. Tikken gaat via gewone knoppen die Kamers.tsx eroverheen legt: `plekken` zegt waar ze horen.
import { Application, Assets, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js'
import { lichtPerUur, peertjes, zalen, type Licht, type Zaal } from '../../data/kamers.ts'
import type { Figuurtje } from '../../data/figuurtje.ts'
import { inuit, kans, klem, kleurMix, maakBeweging, mix, recht, uit, veer } from './beweging.ts'
import { maakBord, type Kaart, type KaartInfo } from './bord.ts'
import { klank, wekGeluid } from './klank.ts'
import { maakPop } from './pop.ts'
import { laadTekenkist, leeg, type Prent } from './tekenkist.ts'
import { maakTrein } from './trein.ts'

/** Een voorwerp op de vloer dat iets opent. */
export interface DingInfo { id: string; naam: string; prent: Prent; hoog: number; opSlot?: boolean; bezet?: boolean }
export interface KamerStaat {
  naam: string; leest: boolean; figuurtje: Figuurtje
  /** Prent van het gekozen thema: dat zie je door het raam. */
  uitzicht: string | null
  geladen: boolean; sterren: number
  taken: KaartInfo[]
  leren: DingInfo[]; spelen: DingInfo[]; eigen: DingInfo[]
  /** De kaartjes op het bord in de eigen kamer. */
  spullen: KaartInfo[]
  /** Aantal nieuwe berichten, of null als de chat uit staat. */
  berichten: number | null
  eten: boolean
}
/** Waar een knop hoort, in beeldpunten van het vak. */
export interface Plek { id: string; x: number; y: number; b: number; h: number }
export interface KamerOpdracht { plekken: (zaal: Zaal, plekken: Plek[]) => void }

const RUSTIG = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** Zoveel beeldpunten tekenen we hoogstens: scherp genoeg op een tablet, en vlot. */
const MAX_PUNTEN = 3.0e6
/** Hoogte van de plint in de geschilderde muren, in punten van de kamer. */
const VLOER = 722

export async function maakKamers(vak: HTMLElement, eerste: KamerStaat, start: Zaal, op: KamerOpdracht) {
  const app = new Application()
  await app.init({ background: 0x2a120c, antialias: false, resolution: 1, autoDensity: true, preference: 'webgl', powerPreference: 'high-performance', width: vak.clientWidth || 1194, height: vak.clientHeight || 834 })
  let kist: Awaited<ReturnType<typeof laadTekenkist>>
  try { kist = await laadTekenkist() } catch (e) { app.destroy(true); throw e }
  const { T, prent, licht, schaduw, letter, vlak } = kist, beweging = maakBeweging(), { loop, pauze } = beweging
  app.canvas.setAttribute('aria-hidden', 'true'); vak.appendChild(app.canvas)

  // ---------- lagen ----------
  const wereld = new Container(), hud = new Container(), bovenop = new Container()
  const buiten = new Container(), kamer = new Container(), schijn = new Container(), achter = new Container(), vloer = new Container(), lucht = new Container(), teksten = new Container()
  wereld.addChild(buiten, kamer, schijn, achter, vloer, lucht, teksten); vloer.sortableChildren = true
  const rand = new Sprite(T.rand); app.stage.addChild(wereld, rand, hud, bovenop)

  // buiten: het landschap, sterren en de maan, op de plaats van het raam
  const uitzicht = new Container(), land = new Sprite(T.buiten), hemel = new Container(), maan = new Sprite(T.maan), maanGloed = licht(0xffe7a8, 120)
  uitzicht.pivot.set(798, 331); buiten.addChild(uitzicht); land.anchor.set(.5); land.position.set(798, 330); land.height = 560; land.scale.x = land.scale.y; uitzicht.addChild(land, hemel)
  async function kijkBuiten(adres: string | null) {
    const t = adres ? await Assets.load<Texture>(adres).catch(() => null) : T.buiten
    if (!t || gestopt || staat.uitzicht !== adres) return
    land.texture = t; land.height = adres ? 580 : 560; land.scale.x = land.scale.y
  }
  const sterretjes = Array.from({ length: 26 }, () => { const s = licht(0xfff3c8, kans(3, 8)); s.position.set(kans(610, 990), kans(150, 340)); hemel.addChild(s); return { s, fase: kans(0, 6) } })
  maan.anchor.set(.5); maan.width = maan.height = 78; maan.position.set(885, 232); maanGloed.alpha = .5; maanGloed.position.copyFrom(maan.position); hemel.addChild(maanGloed, maan)
  const wand = new Sprite(T.taakkamer); wand.anchor.set(.5, 0); wand.x = 800
  // op een hoog scherm (tablet rechtop) rekken we de vloer uit: dit stuk van de muur komt er los onder
  const vloerdeel = new Sprite(); vloerdeel.anchor.set(.5, 0); vloerdeel.x = 800; kamer.addChild(wand, vloerdeel)
  const snee = (z: Zaal) => { const t = T[zalen[z].wand], y = Math.round(t.height * VLOER / 900); return new Texture({ source: t.source, frame: new Rectangle(0, y, t.width, t.height - y) }) }
  const peren = peertjes.groot.map(() => { const c = new Container(); c.addChild(licht(0xffb347, 95), licht(0xfff0b8, 26)); schijn.addChild(c); return { c, a: 0, doel: 0, aan: false } })
  const warm = licht(0xff9a3c, 640); warm.position.set(800, 560); schijn.addChild(warm)
  const straal = new Sprite(T.straal); straal.blendMode = 'add'; lucht.addChild(straal)
  const stofjes = Array.from({ length: 24 }, () => { const s = licht(0xffe9b0, kans(2.5, 5)); s.position.set(kans(250, 1350), kans(180, 820)); lucht.addChild(s); return { s, v: kans(4, 12), fase: kans(0, 6) } })

  // ---------- toestand ----------
  let staat = eerste, nieuw: KamerStaat | null = null, zaal = start, bezig = true, tijd = 0, laatst = 0, wijsX = 0, wijsY = 0, doelX = 0, doelY = 0, gestopt = false, U = 1, getoond = eerste.sterren
  const L = { hoog: false, k: 1, W: 1440, H: 850, links: 80, rechts: 1520, boven: 30, onder: 880, spoor: 850, t: 1, plank: 300, tekst: 21, bord: { x: 0, y: 0, w: 1, h: 1 }, eigen: { x: 0, y: 0, w: 1, h: 1 }, pop: {} as Record<Zaal, [number, number, number, number]> }
  const cam = { x: 800, y: 455, z: 1 }, iris = { a: 1 }
  let uur = 12
  const zetUur = () => { const d = new Date(); uur = d.getHours() + d.getMinutes() / 60 }
  const breed = () => app.screen.width, hoogte = () => app.screen.height

  const trein = maakTrein(kist, beweging); vloer.addChild(...trein.rails, trein.c); for (const s of trein.stoom) { s.zIndex = 2000; vloer.addChild(s) }
  const pop = maakPop(kist, beweging); vloer.addChild(pop.c)
  const vonken = Array.from({ length: 70 }, () => { const s = prent('ster', 0, .5, .5); s.visible = false; bovenop.addChild(s); return { s, leven: 9, duur: 1, vx: 0, vy: 0, vr: 0, groot: 0 } }); let vonkNr = 0
  /** Sterretjes op het scherm (in beeldpunten). */
  const vonk = (x: number, y: number, n: number, kracht = 1) => {
    for (let i = 0; i < n; i++) {
      const p = vonken[vonkNr++ % vonken.length], a = kans(0, 6.28), v = kans(90, 340) * kracht * U
      Object.assign(p, { leven: 0, duur: kans(.6, 1.2), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120 * U, vr: kans(-6, 6), groot: kans(.1, .3) * U }); p.s.visible = true; p.s.scale.set(0); p.s.position.set(x, y)
    }
  }
  const vliegers = new Set<() => void>()

  // ---------- het bord met de taken ----------
  const bord = maakBord(kist, beweging), uithang = new Container(), stijl = (w: number) => ({ stroke: { color: 0x17403f, width: w, join: 'round' as const } })
  const plank = prent('plank', 0, .5, 0), groet = letter('', 40, 0xfff3d6, stijl(6)), sub = letter('', 27, 0xffe08a, stijl(5)), rustig = letter('', 34, 0x5a3018, { wordWrap: true, wordWrapWidth: 460 })
  uithang.addChild(plank, groet, sub); achter.addChild(bord.c, uithang, rustig); const zwaai = { a: .05, v: 0 }
  const opBord = () => bord.kaarten.filter((t) => !t.geenTaak), tellen = () => opBord().filter((t) => t.stand === 'te_doen').length
  function hudTekst(vast = '') {
    const n = tellen(); groet.text = `Hoi ${staat.naam}!`
    sub.text = vast || (!staat.geladen || !opBord().length ? '' : n ? `Nog ${n} ${n === 1 ? 'taak' : 'taken'}` : 'Alles klaar!'); sub.visible = staat.leest && !!sub.text
    groet.scale.set(1); groet.scale.set(Math.min(1, 236 / groet.width) * L.plank / 330); sub.scale.set(L.plank / 330)
    groet.y = sub.visible ? L.plank * .295 : L.plank * .345; sub.y = L.plank * .395
  }
  function lampjes() { const n = opBord().length, aan = Math.round((n ? 1 - tellen() / n : 0) * peertjes[zalen[zaal].slinger].length); peren.forEach((p, i) => { p.doel = i < aan ? 1 : 0 }) }
  const eigenBord = maakBord(kist, beweging); achter.addChild(eigenBord.c)

  // ---------- deuren en dingen ----------
  interface Los { c: Container; s: Sprite; naambord: Container; schaal: number; basis: number; sprong: number; fase: number }
  const maakLos = (n: Prent, h: number, naam: string, m: number, y: number): Los => {
    const c = new Container(), s = prent(n, h), b = new Container(), sch = schaduw(T[n].width / T[n].height * h * 1.15, .6), k = prent('creme', m * 1.95, .5, .5), l = letter(naam, m)
    sch.y = -4; k.width = Math.max(m * 4.6, l.width + m * 1.9); b.addChild(k, l); b.y = y; c.addChild(sch, s, b)
    return { c, s, naambord: b, schaal: 1, basis: s.scale.x, sprong: 0, fase: kans(0, 6) }
  }
  const deuren = { eigen: maakLos('deurEigen', 330, 'Mijn kamer', 38, -34), leren: maakLos('deurLeren', 330, 'Leren', 38, -34), spelen: maakLos('deurSpelen', 330, 'Spelen', 38, -34) }
  for (const d of Object.values(deuren)) achter.addChild(d.c)
  let dingen: (Los & { info: DingInfo; zaal: Zaal })[] = []
  function maakDingen() {
    for (const d of dingen) d.c.destroy({ children: true })
    dingen = (['leren', 'spelen', 'eigen'] as const).flatMap((z) => staat[z].map((info) => {
      const d = { ...maakLos(info.prent, 200, info.naam, 29, 26), info, zaal: z as Zaal }
      if (info.prent === 'bord') { const krijt = letter('a b c', 74, 0xf3f0e2, { fontWeight: '700' }); krijt.position.set(8, -430); krijt.rotation = -.05; d.s.addChild(krijt) }
      if (info.opSlot) { const s = prent('slot', 74, .5, .5); s.position.set(d.s.width * .34, -40); d.s.tint = 0xb9a894; d.c.addChild(s) }
      if (info.bezet) { const s = prent('zandloper', 74, .5, .5); s.position.set(d.s.width * .34, -170); d.c.addChild(s) }
      vloer.addChild(d.c); return d
    }))
  }

  // ---------- bovenaan ----------
  const potje = new Container(), brief = new Container(), eten = new Container(), sleutel = new Container(), terug = new Container()
  const potSterren = new Container(), potKussen = prent('creme', 0, .5, .5), potLetter = letter('0', 32), potAantal = new Container(), briefBol = new Container(), briefTeller = letter('1', 26, 0xffffff), potGlas = prent('pot', 128, .5, .5)
  potAantal.addChild(potKussen, potLetter); potAantal.y = 66; potKussen.width = 92; potKussen.height = 44; potSterren.y = 7; potje.addChild(potGlas, potSterren, potAantal)
  const rood = () => new Graphics().circle(0, 0, 20).fill(0xc8321f).stroke({ width: 4, color: 0xfff3d6 })
  briefBol.addChild(rood(), briefTeller); briefBol.position.set(40, -30); brief.addChild(prent('brief', 74, .5, .5), briefBol); eten.addChild(prent('bordEten', 82, .5, .5)); sleutel.addChild(prent('sleutel', 78, .5, .5))
  for (const [c, m] of [[brief, 160], [potje, 230], [eten, 170], [sleutel, 170]] as const) { const d = licht(0x1c0a10, m / 1.35); d.blendMode = 'normal'; d.alpha = .7; c.addChildAt(d, 0) }
  const terugVlak = vlak('prikbord', 96, .2), terugBol = new Container(), terugTeller = letter('0', 26, 0xffffff); terugVlak.zet(-66, -44, 132, 88)
  terugBol.addChild(rood(), terugTeller); terugBol.position.set(62, -38); terug.addChild(terugVlak.s, new Graphics().moveTo(8, -17).lineTo(-11, 0).lineTo(8, 17).stroke({ width: 10, color: 0x4a2414, cap: 'round', join: 'round' }), terugBol)
  hud.addChild(brief, potje, eten, sleutel, terug); let potSprong = 0, briefSprong = 0
  function potTekst() {
    potLetter.text = String(Math.round(getoond)); potLetter.scale.set(1); potLetter.scale.set(Math.min(1, 74 / potLetter.width))
    const n = klem(Math.round(getoond / 5), 0, 22)
    while (potSterren.children.length < n) {
      const i = potSterren.children.length, rij = i < 5 ? 0 : i < 11 ? 1 : i < 17 ? 2 : 3, inRij = [5, 6, 6, 5][rij], j = i - [0, 5, 11, 17][rij], s = prent('ster', 0, .5, .5)
      s.scale.set(.25); s.position.set((j - (inRij - 1) / 2) * 15 + (rij % 2) * 2, 36 - rij * 15); s.rotation = i * 1.3; potSterren.addChild(s)
    }
    while (potSterren.children.length > n) potSterren.removeChildAt(potSterren.children.length - 1).destroy()
  }

  // ---------- de tekstballon ----------
  const ballon = new Container(), ballonVlak = prent('creme', 0, .5, 1), ballonLetter = letter('', 27, 0x4a2414, { wordWrap: true, wordWrapWidth: 250 }); ballon.addChild(ballonVlak, ballonLetter); ballon.alpha = 0; teksten.addChild(ballon); let ballonTot = 0
  function zegBallon(tekst: string, duur = 3) {
    if (!tekst || !staat.leest) return
    ballonLetter.text = tekst; ballonVlak.height = ballonLetter.height + 36; ballonVlak.width = ballonLetter.width + 62; ballonLetter.y = -ballonVlak.height / 2; ballonTot = tijd + duur
    const m = L.k * L.t; ballon.scale.set(.3 * m); void loop(ballon, { alpha: 1 }, .15); void loop(ballon.scale, { x: m, y: m }, .4, veer)
  }
  const irisVlak = new Sprite(Texture.WHITE); irisVlak.tint = 0x2a120c; bovenop.addChild(irisVlak)

  // ---------- maten ----------
  const sneden: Partial<Record<'kamer' | 'taakkamer', Texture>> = {}
  let muurX = 0, kijkX = 800, kijkY = 455, scherpte = 0
  /** Grootte van een punt in de kamer op het scherm. */
  const S = () => breed() / L.W * cam.z
  const scherm = (x: number, y: number) => ({ x: breed() / 2 + (x - kijkX) * S(), y: hoogte() / 2 + (y - kijkY) * S() })
  /** Waar de vloer begint. Op een hoog scherm is de vloer dieper, zodat er twee rijen voorwerpen op passen. */
  const vloerY = (z: Zaal) => (L.hoog ? L.onder - { taken: 250, leren: 400, spelen: 400, eigen: 300 }[z] * klem(L.H / 1290, 1, 1.25) : VLOER)
  const thuis = () => ({ x: 800, y: L.onder - L.H / 2, z: 1 })
  const treinVan = () => L.links + (L.hoog ? 200 : 285 * L.k)
  function meet() {
    const w = Math.max(320, vak.clientWidth), h = Math.max(240, vak.clientHeight), a = w / h; L.hoog = a < 1
    const top = Math.min(window.devicePixelRatio || 1, Math.sqrt(MAX_PUNTEN / (w * h)), 2.5); scherpte = scherpte ? Math.min(scherpte, top) : top
    app.renderer.resize(w, h, scherpte)
    // op een liggende gsm komt de camera dichter, zodat de kaartjes leesbaar blijven
    L.W = Math.min(1540, 852 * a); if (h <= 560) L.W = Math.min(L.W, Math.max(640 * a, 1180))
    if (L.hoog) L.W = klem(1290 * a, 720, 1000)
    L.H = L.W / a; L.k = klem(L.H / 850, .74, 1); L.onder = 886; L.boven = L.onder - L.H; const k = L.k
    L.links = 800 - L.W / 2 + 12; L.rechts = 800 + L.W / 2 - 12; L.spoor = L.onder - 26 * k; L.t = klem(16 / (27 * k * w / L.W), 1, 1.5)
    U = L.hoog ? klem(w / 900, .55, 2) : klem(Math.min(w / 1194, h / 760), .6, 2.2)
    const dw = klem(L.W * .137, 140, 190) * (k < .9 ? .88 : 1), dh = dw * 768 / 470, bx = L.links + 268 * k, r = L.rechts - 2 * dw - 26, bw = Math.min(r - bx - 14, 840), bodem = L.spoor - 118 * k
    L.plank = klem(bw * .46, 250, 330) * (k < .9 ? .82 : 1); const by = L.boven + L.plank * .43
    L.bord = { x: bx + (r - 14 - bx - bw) / 2, y: by, w: bw, h: Math.min(bodem, 735) - by }; L.tekst = Math.max(21 * k, 14.5 * L.W / w)
    if (L.hoog) L.plank = 330
    const ph = klem(L.H * .37, 230, 315) / 86
    L.pop = { taken: [L.links + 176 * k, L.onder - 44 * k, ph, 1], leren: [L.links + 116 * k, L.onder - 60 * k, ph, 1], spelen: [L.rechts - 116 * k, L.onder - 60 * k, ph, -1], eigen: [L.rechts - 335 * k, L.onder - 50 * k, klem(L.H * .56, 330, 470) / 86, -1] }
    const popB = 196, deurB = (L.W - 24 - popB) / 3, deurH = Math.min(deurB * .9, 230) * 768 / 470, grond = vloerY('taken')
    if (L.hoog) {
      const top = L.boven + 156 * U * L.W / w, pop = 375 / 86
      L.bord = { x: L.links, y: top, w: L.W - 24, h: grond - deurH - 24 - top }; L.tekst = Math.max(23, 14.5 * L.W / w)
      L.pop = { taken: [L.links + popB / 2, L.onder - 46, pop, 1], leren: [L.links + popB / 2, L.onder - 46, pop, 1], spelen: [L.rechts - popB / 2, L.onder - 46, pop, -1], eigen: [800 - L.W * .17, L.onder - 50, 430 / 86, 1] }
    }
    const rij = L.hoog ? ([[deuren.eigen, L.links + popB + deurB * .5, deurH], [deuren.leren, L.links + popB + deurB * 1.5, deurH], [deuren.spelen, L.links + popB + deurB * 2.5, deurH]] as const)
      : ([[deuren.eigen, L.links + 92 * k, 330 * k], [deuren.leren, L.rechts - dw * 1.5 - 12, dh], [deuren.spelen, L.rechts - dw / 2, dh]] as const)
    for (const [d, x, hh] of rij) {
      d.c.position.set(x, grond); d.schaal = hh / 330; d.c.scale.set(d.schaal); d.naambord.visible = staat.leest && (L.hoog || d !== deuren.eigen); d.naambord.scale.set(Math.max(L.hoog ? .8 : 1, 15 / (38 * d.schaal * w / L.W)))
    }
    const ey = L.boven + 122 * Math.max(k, .8) * (h > 560 ? .84 : .9); L.eigen = { x: L.links + 6, y: ey, w: Math.min(L.W - 520 * k, 860), h: Math.min(735, L.spoor - 40 * k) - ey }
    if (L.hoog) { const top = L.boven + 156 * U * L.W / w; L.eigen = { x: L.links, y: top, w: L.W - 24, h: L.onder - 560 - top } }
    for (const z of ['leren', 'spelen', 'eigen'] as const) {
      if (L.hoog) { zetRijen(z, popB, w); continue }
      const lijst = dingen.filter((d) => d.zaal === z), n = lijst.length, van = z === 'leren' ? L.links + 226 * k : L.links + 14, tot = z === 'spelen' ? L.rechts - 226 * k : L.rechts - 14, vakB = (tot - van) / n
      const totaal = lijst.reduce((s, d) => s + d.info.hoog * T[d.info.prent].width / T[d.info.prent].height, 0), past = z === 'eigen' ? 1 : Math.min(1.16, (tot - van) * .9 / (totaal * k))
      let x = van + (tot - van - totaal * k * past) / (n + 1) * 1
      lijst.forEach((d, i) => {
        const hh = (z === 'eigen' ? 250 : d.info.hoog * past) * k, b = hh * T[d.info.prent].width / T[d.info.prent].height
        d.c.position.set(z === 'eigen' ? L.rechts - 104 * k : x + b / 2, L.onder - (i % 2 ? 80 : 100) * k); x += b + (tot - van - totaal * k * past) / (n + 1)
        d.schaal = hh / 200; d.c.scale.set(d.schaal); d.c.zIndex = d.c.y
        const m = Math.max(1, 15 / (29 * w / L.W)), smal = Math.min(1, (vakB + 6) / (d.naambord.width / d.naambord.scale.x * m)); d.naambord.scale.set(m * smal / d.schaal); d.naambord.y = 34 / d.schaal * m; d.naambord.visible = staat.leest
      })
    }
    potje.position.set(w - 74 * U, 82 * U); brief.position.set(w - 182 * U, 58 * U); eten.position.set(w - (staat.berichten === null ? 188 : 290) * U, 58 * U); sleutel.position.set(w - (staat.berichten === null ? 188 : 290) * U, 60 * U)
    terug.position.set(88 * U, 66 * U); rand.width = irisVlak.width = w; rand.height = irisVlak.height = h
  }
  /** Op een hoog scherm staan de voorwerpen in twee rijen naast het figuurtje. */
  function zetRijen(z: 'leren' | 'spelen' | 'eigen', popB: number, w: number) {
    const lijst = dingen.filter((d) => d.zaal === z), achteraan = z === 'eigen' ? 0 : Math.ceil(lijst.length / 2)
    const van = z === 'eigen' ? 800 + L.W * .1 : z === 'leren' ? L.links + popB : L.links, tot = z === 'spelen' ? L.rechts - popB : L.rechts, diep = L.onder - vloerY(z)
    lijst.forEach((d, i) => {
      const voor = i >= achteraan, n = voor ? lijst.length - achteraan : achteraan, j = voor ? i - achteraan : i, vakB = (tot - van) / n, t = T[d.info.prent]
      const hh = Math.min(z === 'eigen' ? 330 : voor ? diep - 200 : 290, d.info.hoog * 1.5, vakB * .88 * t.height / t.width)
      d.c.position.set(van + vakB * (j + .5), voor ? L.onder - 80 : vloerY(z) + 42); d.schaal = hh / 200; d.c.scale.set(d.schaal); d.c.zIndex = d.c.y
      const m = Math.max(1, 15 / (29 * w / L.W)), smal = Math.min(1, (vakB - 6) / (d.naambord.width / d.naambord.scale.x * m))
      d.naambord.scale.set(m * smal / d.schaal); d.naambord.y = 34 / d.schaal * m; d.naambord.visible = staat.leest
    })
  }
  function plaats() {
    meet(); uithang.position.set(L.hoog ? L.links + L.plank / 2 + 8 : L.bord.x + L.bord.w / 2, L.boven - 16); plank.scale.set(L.plank / 1104); hudTekst(); zwaai.v += .3
    bord.plaats(L.bord, L.k, L.tekst, staat.leest); eigenBord.plaats(L.eigen, L.k, L.tekst, staat.leest)
    rustig.text = staat.leest ? 'Vandaag geen taken.\nLekker spelen!' : ''; rustig.position.set(L.bord.x + L.bord.w / 2, L.bord.y + L.bord.h / 2); rustig.scale.set(L.tekst / 21)
    trein.bouw(opBord().map((t) => (t.stand === 'wacht' ? t.prent : null)), treinVan(), L.rechts, L.spoor, L.k, L.W + 200)
  }
  /** Zet de juiste muur, het raam, de spullen en het figuurtje klaar. */
  function richtIn(z: Zaal) {
    zaal = z; const Z = zalen[z], kant = Z.spiegel ? -1 : 1, t = z === 'taken', klein = Z.slinger === 'klein'
    wand.texture = T[Z.wand]; wand.height = 900; wand.scale.x = Math.abs(wand.scale.y) * kant
    // op een hoog scherm groeit de muur mee tot het plafond, en schuift ze zodat het raam in beeld blijft
    const f = L.hoog ? (vloerY(z) - L.boven + 10) / VLOER : 1, lagen = [kamer, buiten, schijn, lucht]; muurX = 800 - 800 * f; for (const l of lagen) { l.scale.set(f); l.position.set(muurX, vloerY(z) - VLOER * f) }
    vloerdeel.visible = L.hoog; if (L.hoog) { vloerdeel.texture = sneden[Z.wand] ??= snee(z); vloerdeel.y = VLOER; vloerdeel.height = (902 - vloerY(z)) / f; vloerdeel.width = wand.width; vloerdeel.scale.x = Math.abs(vloerdeel.scale.x) * kant }
    uitzicht.position.set(Z.raam[0], Z.raam[1]); uitzicht.scale.set(Z.raam[2])
    peren.forEach((p, i) => { const q = peertjes[Z.slinger][i]; p.aan = !!q; if (q) p.c.position.set(kant > 0 ? q[0] : 1600 - q[0], q[1]) })
    straal.position.set(Z.raam[0] - (klein ? 110 : 240) * kant, Z.raam[1] - (klein ? 40 : 180)); straal.width = 980; straal.height = 720; straal.scale.x = Math.abs(straal.scale.x) * kant
    bord.c.visible = uithang.visible = trein.c.visible = t; for (const r of trein.rails) r.visible = t; for (const d of Object.values(deuren)) d.c.visible = t
    rustig.visible = t && staat.geladen && !staat.taken.length; eigenBord.c.visible = z === 'eigen'
    for (const d of dingen) d.c.visible = d.zaal === z
    toonHud(); ballon.alpha = 0; lampjes()
    const p = L.pop[z]; pop.zet(p[0], p[1], p[2], p[3]); pop.voor = z === 'eigen'
  }
  function toonHud() {
    const t = zaal === 'taken'; terug.visible = !t; terugTeller.text = String(tellen()); terugBol.visible = tellen() > 0; brief.visible = staat.berichten !== null; briefBol.visible = !!staat.berichten; briefTeller.text = String(staat.berichten ?? '')
    eten.visible = t && staat.eten; sleutel.visible = zaal === 'eigen'
  }

  // ---------- waar de knoppen horen ----------
  function meldPlekken() {
    if (gestopt) return
    const uitkomst: Plek[] = [], w = breed(), h = hoogte(), s = w / L.W, X = (x: number) => w / 2 + (x - 800) * s, Y = (y: number) => h / 2 + (y - (L.onder - L.H / 2)) * s
    const vakje = (id: string, x: number, y: number, b: number, hh: number, min = 0) => {
      b = Math.max(b, min); hh = Math.max(hh, min)
      const x0 = klem(x - b / 2, 0, w - 8), y0 = klem(y - hh / 2, 0, h - 8)
      uitkomst.push({ id, x: x0, y: y0, b: Math.min(b, w - x0), h: Math.min(hh, h - y0) })
    }
    const kaarten = (lijst: Kaart[], soort: string) => { for (const k of lijst) vakje(`${soort}:${k.id}`, X(k.x), Y(k.y), k.w * s, k.h * s) }
    const los = (id: string, d: Los, hh: number, onder: number) => { const b = d.s.width / d.s.scale.x * d.basis * d.schaal * s; vakje(id, X(d.c.x), Y(d.c.y) - hh * d.schaal * s / 2 + onder / 2, b, hh * d.schaal * s + onder) }
    const p = L.pop[zaal]
    if (zaal === 'taken') {
      const u = L.plank * s; vakje('groet', X(uithang.x), u * .2, u, u * .44)
      los('deur:leren', deuren.leren, 330, 0); los('deur:spelen', deuren.spelen, 330, 0)
      { const d = deuren.eigen, b = 230 * d.schaal * s; vakje('deur:eigen', X(d.c.x), Y(d.c.y) - 165 * d.schaal * s, b, 330 * d.schaal * s) }
      kaarten(bord.kaarten, 'taak'); vakje('trein', X((treinVan() + L.rechts) / 2), Y(L.spoor) - 50 * L.k * s, (L.rechts - treinVan()) * s, 96 * L.k * s)
    } else {
      if (zaal === 'eigen') kaarten(eigenBord.kaarten, 'spul')
      for (const d of dingen) if (d.zaal === zaal) los(`ding:${d.info.id}`, d, 200, staat.leest ? 50 * L.k * s : 0)
      vakje('terug', terug.x, terug.y, 132 * U, 88 * U, 60)
    }
    vakje('pop', X(p[0]), Y(p[1]) - 47 * p[2] * s, (zaal === 'taken' ? 32 : 46) * p[2] * s, 94 * p[2] * s)
    vakje('pot', potje.x, potje.y + 8 * U, 104 * U, 150 * U); if (brief.visible) vakje('brief', brief.x, brief.y, 98 * U, 84 * U, 56)
    if (eten.visible) vakje('eten', eten.x, eten.y, 100 * U, 84 * U, 56); if (sleutel.visible) vakje('sleutel', sleutel.x, sleutel.y, 98 * U, 84 * U, 56)
    op.plekken(zaal, uitkomst)
  }

  // ---------- wat er gebeurt ----------
  const potPlek = () => ({ x: potje.x, y: potje.y })
  /** Een ouder keurde goed: het vinkje komt op het kaartje en de sterren vliegen in de pot. */
  async function keurGoed(goed: Kaart[], sterren: number) {
    const beloftes: Promise<void>[] = [], erbij = Math.max(0, sterren - getoond), totaal = goed.reduce((s, t) => s + (t.sterren ?? 0), 0) || 1; let nr = 0
    goed.forEach((t, v) => {
      void pauze(.01 + v * .16).then(() => { if (!t.c.destroyed) { bord.stempel(t, 'gedaan'); if (!t.geenTaak) trein.leegmaken(bord.kaarten.indexOf(t)); klank.plof() } })
      const van = zaal === 'taken' ? scherm(t.x, t.y) : { x: breed() / 2, y: hoogte() }, naar = potPlek()
      for (let j = 0; j < 5; j++) {
        const s = prent('ster', 0, .5, .5), n = nr++, b = { p: 0 }; s.scale.set(.36 * U); s.alpha = 0; bovenop.addChildAt(s, 0)
        const stap = () => { const p = b.p; s.alpha = p > 0 ? 1 : 0; s.position.set(mix(van.x, naar.x, p) + Math.sin(p * 3.14) * (j - 2) * 26 * U, mix(van.y, naar.y, p) - Math.sin(p * 3.14) * 90 * U); s.rotation = p * 5 }
        vliegers.add(stap)
        beloftes.push(loop(b, { p: 1 }, .8, inuit, .2 + v * .16 + j * .05).then(() => { vliegers.delete(stap); s.destroy(); getoond += erbij * (t.sterren ?? 0) / totaal / 5; potTekst(); klank.ster(n); potSprong = 1 }))
      }
    })
    pop.doe('juich', 2.4); zegBallon('Goed gedaan!', 2.6)
    await Promise.all(beloftes); getoond = sterren; potTekst(); hudTekst(); lampjes()
  }
  /** Een kind zegt klaar: stempel op het kaartje en het voorwerp springt mee op het treintje. */
  async function klaar(t: Kaart) {
    const i = bord.kaarten.indexOf(t); bord.stempel(t, 'wacht'); hudTekst(); lampjes(); pop.kijk = 1; pop.doe('juich', 1); klank.hop()
    const s = prent(t.prent, 0, .5, .5), s0 = t.basis, naar = trein.plek(i), s1 = kist.maat(t.prent, naar.maat), van = { x: t.x + t.prentX, y: t.y + t.prentY }, b = { p: 0 }; teksten.addChild(s)
    const stap = () => { const p = b.p; s.position.set(mix(van.x, naar.x, p), mix(van.y, naar.y, p) - Math.sin(p * Math.PI) * 60 * L.k); s.scale.set(mix(s0, s1, p)); s.rotation = Math.sin(p * Math.PI) * .3 }
    stap(); vliegers.add(stap); await loop(b, { p: 1 }, .55, (p) => p * p * .6 + p * .4); vliegers.delete(stap); s.destroy()
    trein.laad(i, t.prent); trein.plof(i); klank.plof(); const q = scherm(naar.x, naar.y); vonk(q.x, q.y, 9, .7); klank.ster(opBord().length - tellen())
    if (tellen()) return zegBallon(tellen() === 1 ? 'Nog eentje!' : 'Goed bezig!', 1.6)
    klank.fluit(); klank.feest(); hudTekst('Alles klaar!'); vonk(breed() / 2, hoogte() * .35, 40, 1.5); pop.doe('juich', 3.4); zegBallon('De trein rijdt naar mama en papa', 4)
    await pauze(.8); await trein.rit()
  }
  const zelfde = (a: KaartInfo[], b: KaartInfo[]) => a.length === b.length && a.every((x, i) => x.id === b[i].id && x.titel === b[i].titel && x.prent === b[i].prent && x.sterren === b[i].sterren && x.teller === b[i].teller)
  /** Verwerk nieuwe gegevens zonder een lopende beweging te storen. */
  async function verwerk(s: KamerStaat) {
    const oud = staat; staat = s; bezig = true
    if (oud.uitzicht !== s.uitzicht) void kijkBuiten(s.uitzicht)
    if (JSON.stringify(oud.figuurtje) !== JSON.stringify(s.figuurtje)) await pop.kleed(s.figuurtje)
    const gelijk = zelfde(oud.taken, s.taken) && oud.geladen === s.geladen, anders = JSON.stringify([oud.leren, oud.spelen, oud.eigen, oud.spullen, oud.berichten, oud.eten, oud.naam, oud.leest]) !== JSON.stringify([s.leren, s.spelen, s.eigen, s.spullen, s.berichten, s.eten, s.naam, s.leest])
    if (!gelijk) bord.vul(s.taken)
    if (anders) { maakDingen(); eigenBord.vul(s.spullen) }
    if (!gelijk || anders) { const p = { x: pop.x, voor: pop.voor }; plaats(); richtIn(zaal); Object.assign(pop, p); if (!oud.geladen && s.geladen && !RUSTIG()) binnenkomst() }
    if (gelijk) {
      const kaarten = bord.kaarten, af = kaarten.filter((t, i) => t.stand === 'te_doen' && s.taken[i].stand === 'wacht'), goed = kaarten.filter((t, i) => t.stand !== 'gedaan' && s.taken[i].stand === 'gedaan'), opnieuw = kaarten.some((t, i) => t.stand !== 'te_doen' && s.taken[i].stand === 'te_doen')
      if (zaal === 'taken') for (const t of af) await klaar(t)
      else if (af.length) { for (const t of af) bord.stempel(t, 'wacht'); plaats(); richtIn(zaal) }
      if (goed.length) await keurGoed(goed, s.sterren)
      if (opnieuw) { bord.vul(s.taken); plaats(); richtIn(zaal) }
    }
    if (getoond !== s.sterren) { getoond = s.sterren; potTekst(); potSprong = 1 }
    toonHud(); bezig = false; meldPlekken()
  }
  function binnenkomst() {
    trein.binnen()
    bord.kaarten.forEach((t, i) => { t.c.alpha = 0; t.c.y = t.y - 60; void loop(t.c, { alpha: 1 }, .12, recht, .25 + i * .07); void loop(t.c, { y: t.y }, .3, (p) => p * p, .25 + i * .07).then(() => { t.sprong = .7; klank.tik() }) })
  }
  const begin = { taken: '', leren: 'Wat leren we vandaag?', spelen: 'Welk spel kies je?', eigen: 'Dit is mijn kamer!' }
  /** Het figuurtje komt binnen gelopen en zwaait of wijst. */
  function loopBinnen() {
    const z = zaal, doel = L.pop[z]; pop.x = doel[3] > 0 ? L.links - 120 : L.rechts + 120; pop.voor = false
    void pop.loopNaar(doel[0], .8).then(() => { if (zaal !== z) return; pop.voor = z === 'eigen'; pop.kijk = doel[3]; pop.doe(z === 'taken' ? 'wijs' : 'zwaai', 1.6); zegBallon(begin[z], 2.6) })
  }
  const inrichten = () => { maakDingen(); bord.vul(staat.taken); eigenBord.vul(staat.spullen); plaats(); potTekst(); richtIn(zaal); Object.assign(cam, thuis()) }

  // ---------- elke tel ----------
  const lichtkleur = (n: 1 | 2 | 3, a: Licht, b: Licht, f: number) => kleurMix(a[n], b[n], f)
  function stap(dt: number) {
    tijd += dt; const t = tijd; beweging.stap(dt)
    if (nieuw && !bezig) { const s = nieuw; nieuw = null; void verwerk(s) }
    let i = 0; while (i < lichtPerUur.length - 2 && uur > lichtPerUur[i + 1][0]) i++
    const A = lichtPerUur[i], B = lichtPerUur[i + 1], f = klem((uur - A[0]) / (B[0] - A[0]), 0, 1), kl = lichtkleur(1, A, B, f), nacht = uur < 6 ? 1 : mix(A[6], B[6], f), lamp = uur < 6 ? 1 : mix(A[5], B[5], f)
    vloerdeel.tint = wand.tint = zaal === 'eigen' ? kleurMix(kl, kleurMix(kl, 0xffd9a8, .6), .6) : kl; vloer.tint = kleurMix(kl, 0xffffff, .5); achter.tint = kleurMix(kl, 0xffffff, .4); land.tint = lichtkleur(2, A, B, f); straal.tint = lichtkleur(3, A, B, f)
    straal.alpha = mix(A[4], B[4], f) * (.92 + Math.sin(t * .7) * .08) * (zaal === 'taken' ? .7 : 1)
    hemel.visible = nacht > .02; hemel.alpha = nacht; if (hemel.visible) for (const s of sterretjes) s.s.alpha = .55 + Math.sin(t * 2 + s.fase) * .4
    let som = 0
    peren.forEach((p, j) => { p.a += (Math.max(p.doel, lamp * .62) - p.a) * (1 - Math.exp(-dt * 5)); p.c.alpha = p.a * (1 + Math.sin(t * 2.3 + j * 1.7) * .06); p.c.visible = p.aan && p.a > .01; som += p.a })
    warm.alpha = som / 12 * (.1 + nacht * .32); rand.alpha = .4 + nacht * .4
    for (const s of stofjes) { s.s.y -= s.v * dt; s.s.x += Math.sin(t * .5 + s.fase) * 6 * dt; if (s.s.y < 150) s.s.y = 840; s.s.alpha = (.2 + .3 * Math.sin(t * 1.3 + s.fase) ** 2) * (nacht > .5 ? 1.3 : 1) }
    // de camera ademt een beetje en volgt de vinger
    const adem = RUST ? 0 : 1, speel = Math.max(0, 800 - L.W / 2 / cam.z - 2); wijsX += (doelX - wijsX) * .04; wijsY += (doelY - wijsY) * .04
    kijkX = klem(cam.x + (Math.sin(t * .23) * 5 + wijsX * 9) * adem / cam.z, 800 - speel, 800 + speel); kijkY = klem(cam.y + (Math.sin(t * .31) * 2 + wijsY * 3) * adem / cam.z, Math.min(cam.y, L.H / cam.z / 2), 900 - L.H / cam.z / 2)
    const s = S(); wereld.scale.set(s); wereld.position.set(breed() / 2 - kijkX * s, hoogte() / 2 - kijkY * s); buiten.x = muurX + (kijkX - 800) * .4
    trein.stap(dt, t, zaal === 'taken')
    // na een tijdje stilte wijst het figuurtje naar een taak die nog open is
    const stil = zaal === 'taken' && !bezig && t - laatst > 7, wenk = stil ? bord.kaarten.find((k) => k.stand === 'te_doen') ?? null : null
    if (wenk && (t - laatst) % 9 < dt * 1.5) { pop.doe('wijs', 2.2); zegBallon(`${wenk.titel}?`, 2.4) }
    if (zaal === 'taken') bord.stap(dt, t, wenk); if (zaal === 'eigen') eigenBord.stap(dt, t, null)
    for (const d of [...Object.values(deuren), ...dingen]) if (d.c.visible) { d.sprong *= Math.exp(-dt * 6); const p = Math.sin(d.sprong * 9) * d.sprong * .16 + Math.sin(t * 1.4 + d.fase) * .005; d.s.scale.set(d.basis * (1 - p), d.basis * (1 + p)) }
    pop.stap(dt); if (ballon.alpha > .9 && t > ballonTot) void loop(ballon, { alpha: 0 }, .25)
    const bb = ballonVlak.width / 2 * L.k * L.t + 4; ballon.position.set(klem(pop.x, L.links + bb, L.rechts - bb), pop.y - pop.schaal * 96 + Math.sin(t * 2) * 3)
    zwaai.v += (-22 * zwaai.a - 1.3 * zwaai.v + Math.sin(t * 1.1) * .08) * dt; zwaai.a += zwaai.v * dt; uithang.rotation = zwaai.a * .6
    potSprong *= Math.exp(-dt * 7); potje.scale.set(U * (1 + potSprong * .12)); briefSprong *= Math.exp(-dt * 6); brief.scale.set(U * (1 + Math.sin(briefSprong * 9) * briefSprong * .16)); brief.rotation = Math.sin(t * 1.7) * .04 * (staat.berichten ? 3 : 1); eten.scale.set(U); sleutel.scale.set(U); terug.scale.set(U)
    irisVlak.alpha = iris.a; irisVlak.visible = iris.a > .002; for (const v of vliegers) v()
    for (const p of vonken) if (p.s.visible) { p.leven += dt; const q = p.leven / p.duur; if (q >= 1) { p.s.visible = false; continue } p.s.x += p.vx * dt; p.s.y += p.vy * dt; p.vy += 620 * U * dt; p.s.rotation += p.vr * dt; p.s.scale.set(p.groot * (1 - q * q)) }
  }
  const RUST = RUSTIG()
  // blijft het onder 45 beelden per seconde, dan iets minder scherp tekenen
  let beelden = 0, sinds = performance.now(), traag = 0
  function meetVlot() {
    beelden++; const nu = performance.now(); if (nu - sinds < 1000) return
    const fps = beelden * 1000 / (nu - sinds); traag = fps < 45 && document.visibilityState === 'visible' ? traag + 1 : 0
    if (traag >= 3 && scherpte > .8) { traag = 0; scherpte = Math.max(.8, scherpte * .82); app.renderer.resize(breed(), hoogte(), scherpte) }
    beelden = 0; sinds = nu
  }
  const beweeg = (e: PointerEvent) => { doelX = e.clientX / innerWidth * 2 - 1; doelY = e.clientY / innerHeight * 2 - 1 }

  await kijkBuiten(staat.uitzicht)
  try { await pop.kleed(staat.figuurtje) } catch { /* dan staat er even niemand */ }
  zetUur(); inrichten(); addEventListener('pointermove', beweeg); const klok = window.setInterval(zetUur, 60_000)
  app.ticker.add((k) => { stap(Math.min(.05, k.deltaMS / 1000)); meetVlot() })
  if (!RUST) { cam.z = 1.12; void loop(cam, thuis(), .8, uit); if (zaal === 'taken' && staat.geladen) binnenkomst(); loopBinnen() }
  void loop(iris, { a: 0 }, .35).then(() => { bezig = false }); meldPlekken()

  const losBij = (id: string): Los | undefined => (id.startsWith('deur:') ? deuren[id.slice(5) as keyof typeof deuren] : dingen.find((d) => `ding:${d.info.id}` === id && d.zaal === zaal))
  return {
    /** Nieuwe gegevens; tijdens een beweging wachten ze even. */
    zet(s: KamerStaat) { nieuw = s },
    /** Naar een andere kamer, met de camera door de deur. */
    async naar(z: Zaal) {
      if (z === zaal) return
      bezig = true; laatst = tijd; klank.hop(); const d = zaal === 'taken' && z !== 'taken' ? deuren[z] : null
      if (d) { d.sprong = 1; if (!RUST) void loop(cam, { x: d.c.x, y: d.c.y - 150, z: 1.7 }, .45, (t) => t * t); await loop(iris, { a: 1 }, .3, inuit, .14) } else await loop(iris, { a: 1 }, .24)
      pop.stil(); richtIn(z); Object.assign(cam, thuis(), RUST ? {} : { z: 1.12 }); void loop(cam, thuis(), .7, uit)
      if (!RUST) loopBinnen()
      meldPlekken(); await loop(iris, { a: 0 }, .3); bezig = false
    },
    /** Een voorwerp, deur of kaartje opent iets: de camera gaat ernaartoe en het licht gaat uit. */
    async open(id: string) {
      wekGeluid(); klank.tik(); bezig = true; const d = losBij(id), k = eigenBord.kaarten.find((x) => `spul:${x.id}` === id) ?? bord.kaarten.find((x) => `taak:${x.id}` === id), p = d ? { x: d.c.x, y: d.c.y - 100 * d.schaal } : k
      if (d) d.sprong = 1; if (k) k.sprong = 1
      if (p && !RUST) void loop(cam, { x: klem(p.x, 330, 1270), y: p.y, z: 1.6 }, .42, inuit)
      await loop(iris, { a: 1 }, .3, inuit, p ? .1 : 0)
    },
    /** Kleine reacties op een tik die niets opent. */
    tik(id: string) {
      wekGeluid(); laatst = tijd
      if (id === 'pop') { const n = pop.spring(); if (n) klank.hop(); if (n === 2) { const p = scherm(pop.x, pop.y - (pop.hoog + 45) * pop.schaal); vonk(p.x, p.y, 16, 1.1); klank.ster(5) } return }
      klank.tik()
      if (id === 'trein') trein.toet()
      if (id === 'groet') zwaai.v += 1.6
      if (id === 'eten') { pop.doe('juich', 1); }
      const t = bord.kaarten.find((x) => `taak:${x.id}` === id)
      if (t) { t.sprong = 1; if (t.stand !== 'te_doen') { pop.doe('wijs', 1.4); zegBallon(t.stand === 'wacht' ? 'Mama of papa kijkt nog' : 'Goed gedaan!', 2.4) } }
    },
    zeg: zegBallon,
    /** Het vak kreeg een andere maat. */
    maat() { if (gestopt) return; scherpte = 0; plaats(); richtIn(zaal); Object.assign(cam, thuis()); meldPlekken() },
    stop() {
      if (gestopt) return
      gestopt = true; removeEventListener('pointermove', beweeg); clearInterval(klok); beweging.stop(); vliegers.clear(); app.ticker.stop()
      leeg(wereld); app.destroy({ removeView: true }, { children: true }); kist.stop()
    },
  }
}
export type Kamers = Awaited<ReturnType<typeof maakKamers>>
