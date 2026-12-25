// Treinrennen: de spelregels van één rit. De trein staat stil in de wereld en het landschap schuift voorbij, zodat het
// figuurtje met de motor van Springland kan lopen en springen. Geen DOM en geen tekenwerk; tekenen.ts tekent.
import type { SpringlandLevel } from '../../data/springland.ts'
import { FYS, klem, lerp, maakMotor, T, type KlankNaam } from '../springland/motor.ts'
import type { Vraag } from './vragen.ts'

/** Hoogte van de daken, in wereldpunten. */
export const DAK = 8 * T
/** Het dak van de locomotief ligt wat hoger. */
export const LOCO_HOOG = 1.2 * T
/** Hoe breed een wagon met een antwoord is en hoe ver ze uit elkaar staan. */
const ANTWOORD = 2.4 * T, KIER = .9 * T
/** Voorsprong op Krokoniet: verder dan dit valt hij nooit achterop. */
const VOORSPRONG = 11 * T

export type RitKlank = KlankNaam | 'fluit' | 'goed' | 'fout' | 'hap'
export type RitGebeurtenis = 'vraag' | 'goed' | 'fout' | 'kroko' | 'hap' | 'klaar' | 'op'
export interface RitOpties {
  vragen: Vraag[]
  /** Tikken op een wagon in plaats van zelf lopen en springen. */
  tikken: boolean
  /** Krokoniet zit achter je aan. */
  kroko: boolean
  zaad?: number
  klank?: (naam: RitKlank, kracht?: number) => void
  opGebeurtenis?: (g: RitGebeurtenis) => void
}
export interface Wagon {
  soort: 'gewoon' | 'antwoord' | 'loco'
  x: number; b: number; y: number
  /** Bij welke vraag, en welk antwoord. */
  vraag: number; keuze: number
  staat: 'open' | 'goed' | 'fout' | 'vrij'
  verf: number
  /** Doorveren als er iemand op landt. */
  zak: number; zakv: number
  /** Seconden sinds het antwoord bekend werd. */
  t: number
}
export type Rit = ReturnType<typeof maakRit>

export function maakRit(opt: RitOpties) {
  const { vragen, tikken } = opt
  let zaad = opt.zaad ?? 20261225
  const kans = () => (zaad = (zaad * 48271) % 2147483647) / 2147483647
  const klank = (n: RitKlank, k?: number) => opt.klank?.(n, k)
  const meld = (g: RitGebeurtenis) => opt.opGebeurtenis?.(g)

  // ---------- De trein samenstellen ----------
  const wagons: Wagon[] = [], sterren: [number, number][] = [], hommels: SpringlandLevel['hommels'] = [], veren: [number, number][] = []
  let x = T
  const zet = (soort: Wagon['soort'], b: number, vraag: number, keuze = -1, y = DAK) => {
    wagons.push({ soort, x, b, y, vraag, keuze, staat: 'open', verf: wagons.length, zak: 0, zakv: 0, t: 0 }); x += b
  }
  /** Een boog van sterren boven een kier. */
  const boog = (midden: number, hoog: number) => { for (const [dx, dy] of [[-1.1, .5], [0, 0], [1.1, .5]]) sterren.push([midden / T + dx, 8 - hoog + dy]) }
  vragen.forEach((v, i) => {
    if (i) { zet('gewoon', (3.4 + kans() * .8) * T, i); const kier = tikken ? 1.1 : 1.3 + kans() * .9; boog(x + kier * T / 2, 2.5); x += kier * T }
    // vanaf de derde vraag wat extra's onderweg: een paddenstoel om hoog te springen of een hommel in de weg
    if (!tikken && i >= 2) {
      const w = wagons[wagons.length - 1], m = (w.x + w.b * .45) / T
      if (i % 2 === 0) { veren.push([m, 8]); for (const d of [0, 1.1, 2.2]) sterren.push([m + 1.4 + d, 3.6 + Math.abs(d - 1.1) * .4]) }
      else hommels.push([m + 1.2, 5.9, .5, 1, 2.6])
    }
    zet('gewoon', (i ? 5.4 : 5.6) * T, i); x += KIER
    v.keuzes.forEach((_, j) => { zet('antwoord', ANTWOORD, i, j); x += KIER })
  })
  zet('gewoon', 5 * T, vragen.length); x += T
  const LOCO = wagons.length
  zet('loco', 3.2 * T, vragen.length, -1, DAK - LOCO_HOOG)
  const EINDE = x

  const level: SpringlandLevel = {
    id: 'weide', wereld: 'knutselland', naam: '', omgeving: 'bos', breed: Math.ceil(EINDE / T) + 12, rijen: 14, vloer: 12, start: [2.4, 8], grond: [], planken: [], kratten: [], veren,
    platen: wagons.map((w) => ({ soort: 'heen', x: w.x / T, y: w.y / T, n: w.b / T })), wolbollen: [], hommels, doornen: [], vlaggen: [], tandwielen: [], sterren,
  }
  const M = maakMotor(level, { tegenwind: 260, klank, opKlaar: () => meld('klaar') }), { h, inv, platen, spel, scherm, zicht, cam } = M

  // ---------- Toestand ----------
  const rit = {
    nr: 0, goedMeteen: 0, uitslagen: [] as boolean[], fouten: 0, reeks: 0, harten: 3, maxHarten: 3, op: false,
    /** Hoe snel het landschap voorbijschuift en hoe ver de trein al is. */
    snel: 150, afstand: 0, turbo: 0,
    /** Het bord: welke vraag en of het antwoord er al op staat. */
    bord: 0, bordT: 0, opgelost: false,
    wacht: false, gekozen: -1, juich: 0,
  }
  const kroko = { aan: false, x: 0, y: DAK, vy: 0, keer: 1, flits: 0, fase: 'rol' as 'rol' | 'klem', bek: .3, zak: 0, wiel: 0, duizel: 0, hap: 0, dreig: 0, wijkt: false }
  let vlucht: { x: number; y: number; t: number } | null = null, veilig = 0, veiligX = h.x, vorigePlaat = 0

  const wachtWagon = (nr: number) => wagons.findLastIndex((w) => w.soort === 'gewoon' && w.vraag === nr)
  const antwoord = (nr: number, j: number) => wagons.findIndex((w) => w.soort === 'antwoord' && w.vraag === nr && w.keuze === j)
  const snipper = (px: number, py: number, kleuren: string[], n: number) => {
    for (let i = 0; i < n; i++) { const a = kans() * Math.PI * 2, v = 80 + kans() * 220; M.deeltjes.push({ s: 'snipper', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, r: 4 + kans() * 4, leven: 0, duur: .9, kl: kleuren[Math.floor(kans() * kleuren.length)], h: a }) }
  }
  const stoom = (px: number, py: number, n: number) => {
    for (let i = 0; i < n; i++) M.deeltjes.push({ s: 'stof', x: px + (kans() - .5) * 60, y: py - 4, vx: (kans() - .5) * 160 - 60, vy: -120 - kans() * 260, r: 8 + kans() * 10, leven: 0, duur: .5 + kans() * .4 })
  }

  // ---------- Vliegen: in een boog precies op een plek landen ----------
  function vlieg(naarX: number, naarY: number, hoog: number, salto: boolean) {
    const top = Math.min(h.y, naarY) - hoog
    Object.assign(h, { vy: -Math.sqrt(2 * FYS.zwOp * (h.y - top)), grond: false, plaat: -1, coyote: 0, buffer: 0, sprongen: 2, gesneden: true, veer: true, spint: salto, spin: 0, stun: 0, druk: false, sq: -.24, sqv: 0 })
    vlucht = { x: naarX, y: naarY, t: 0 }
  }
  function vliegTijd(naarY: number) {
    const v = h.vy
    if (v < 0) return -v / FYS.zwOp + Math.sqrt(2 * Math.max(0, naarY - (h.y - v * v / (2 * FYS.zwOp))) / FYS.zwNeer)
    return (-v + Math.sqrt(Math.max(0, v * v + 2 * FYS.zwNeer * (naarY - h.y)))) / FYS.zwNeer
  }
  /** Terug naar de laatste gewone wagon, op een wolk stoom. */
  function terug() {
    const w = wagons[veilig]
    stoom(h.x, h.y, 14); klank('poef'); h.knipper = 1; rit.gekozen = -1
    vlieg(klem(veiligX, w.x + 40, w.x + w.b - 70), w.y, 130, true)
  }

  // ---------- Antwoorden ----------
  function juist(w: Wagon) {
    const meteen = rit.fouten === 0
    w.staat = 'goed'; w.t = 0
    for (const o of wagons) if (o !== w && o.soort === 'antwoord' && o.vraag === rit.nr) { if (o.staat === 'open') o.staat = 'vrij'; o.t = 0 }
    rit.uitslagen.push(meteen); if (meteen) { rit.goedMeteen++; rit.reeks++; spel.sterren += 3 } else { rit.reeks = 0; spel.sterren++ }
    rit.fouten = 0; rit.juich = .9; rit.opgelost = true; rit.bordT = 0; rit.gekozen = -1; rit.turbo = meteen ? 1 : .4
    h.blij = 1.4; M.cam.schok = .25; klank('goed'); snipper(w.x + w.b / 2, w.y - 30, ['#ffd23e', '#e8455a', '#35b5a6', '#8f6bd8', '#ff8a3d'], 22)
    rit.nr++; veilig = wagons.indexOf(w); veiligX = w.x + w.b / 2
    if (kroko.aan) kroko.duizel = Math.max(kroko.duizel, meteen ? 1.3 : .5)
    if (opt.kroko && !kroko.aan && rit.nr === 2) { Object.assign(kroko, { aan: true, x: h.x - 6.5 * T, y: -120, vy: 0, duizel: 1.2 }); klank('grom'); meld('kroko') }
    meld('goed')
  }
  function fout(w: Wagon) {
    if (w.staat === 'open') { rit.fouten++; rit.reeks = 0; meld('fout') }
    w.staat = 'fout'; w.t = 0; w.zakv = 260; M.cam.schok = .45; klank('fout')
    veilig = wachtWagon(rit.nr); veiligX = wagons[veilig].x + wagons[veilig].b - 80
    terug()
  }

  // ---------- Krokoniet ----------
  function hap() {
    kroko.hap = .5; kroko.duizel = 2.2; rit.harten--; klank('hap'); M.cam.schok = .8
    snipper(h.x, h.y - 40, ['#6fae3a', '#fff4e2', '#e8455a'], 12); meld('hap')
    if (rit.harten <= 0) { rit.op = true; meld('op'); return }
    // het kind vliegt een stuk vooruit en Krokoniet deinst kauwend achteruit
    const w = wagons[veilig]; h.knipper = 1.6; vlieg(klem(h.x + 90, w.x + 40, w.x + w.b - 50), w.y, 150, true); kroko.wijkt = true
  }
  function krokoStap(dt: number) {
    const k = kroko; if (!k.aan || rit.op) return
    k.vy += 2300 * dt; k.y += k.vy * dt
    if (k.y >= DAK) { if (k.vy > 500) { M.cam.schok = .9; klank('dreun'); stoom(k.x, DAK, 12) } k.y = DAK; k.vy = 0 }
    k.duizel = Math.max(0, k.duizel - dt); k.hap = Math.max(0, k.hap - dt); k.flits = Math.max(0, k.flits - dt)
    const ver = h.x - k.x, tempo = (22 + 2.3 * Math.min(rit.nr, 9)) * (vragen[rit.nr]?.zwaar ? .75 : 1)
    k.fase = k.duizel > 0 && k.hap <= 0 && !k.wijkt ? 'klem' : 'rol'
    if (k.duizel <= 0 || ver > 8 * T) k.wijkt = false
    const v = spel.klaar ? -60 : k.wijkt ? -420 : k.duizel > 0 ? 0 : tempo
    k.x = Math.max(k.x + v * dt, h.x - VOORSPRONG); k.wiel += Math.max(v, k.x > h.x - VOORSPRONG ? v : 300) * dt / 20
    k.dreig = klem(1 - (ver - 130) / (6 * T), 0, 1)
    k.bek = lerp(k.bek, k.hap > 0 ? .9 : k.duizel > 0 ? .15 : .28 + (.25 + k.dreig * .3) * (.5 + .5 * Math.sin(M.klok.t * (7 + k.dreig * 9))), 1 - Math.exp(-dt * 20))
    k.zak = lerp(k.zak, k.duizel > 0 ? .5 : 0, 1 - Math.exp(-dt * 12))
    if (vlucht || spel.klaar || h.knipper > 0 || k.y < DAK - 20) return
    const dx = h.x - k.x
    // op zijn kop springen mag: dan ziet hij sterretjes
    if (h.vy > 0 && !h.grond && Math.abs(dx) < 120 && h.y > k.y - 112 && h.y < k.y - 50) {
      Object.assign(h, { vy: -900, vx: 300, sprongen: 1, veer: true, gesneden: true, spint: true, spin: 0, blij: 1 }); k.duizel = 2.6; k.flits = .3; klank('plof'); snipper(k.x, k.y - 100, ['#ffd23e', '#fff4e2', '#6fae3a'], 10); spel.sterren++
    } else if (dx > -60 && dx < 118 && h.y > k.y - 60 && k.duizel <= 0) hap()
  }

  // ---------- Vanzelf lopen: tikken op een wagon ----------
  function autoStap() {
    inv.l = false; rit.wacht = false
    if (vlucht || !h.grond || h.plaat < 0 || rit.juich > 0) { inv.r = false; return }
    const i = h.plaat, w = wagons[i], volgende = wagons[i + 1]
    if (!volgende) { inv.r = false; return }
    const vraagt = volgende.soort === 'antwoord' && volgende.vraag === rit.nr, stop = w.x + w.b - (vraagt ? 84 : 26)
    inv.r = h.x < stop
    if (inv.r) return
    if (vraagt) {
      rit.wacht = true
      if (rit.gekozen >= 0 && Math.abs(h.vx) < 60) { const d = wagons[antwoord(rit.nr, rit.gekozen)]; rit.gekozen = -1; vlieg(d.x + d.b / 2, d.y, 120, true); klank('sprong') }
    } else { vlieg(volgende.x + Math.min(70, volgende.b / 2), volgende.y, 96, false); klank('sprong') }
  }
  /** Een tik op de trein (wereldpunten): spring naar die wagon als hij bij de vraag hoort. */
  function kies(wx: number): boolean {
    if (!tikken || rit.nr >= vragen.length || rit.op) return false
    const w = wagons.find((q) => q.soort === 'antwoord' && q.vraag === rit.nr && wx > q.x - KIER / 2 && wx < q.x + q.b + KIER / 2)
    if (!w || w.staat === 'fout' || vlucht) return false
    rit.gekozen = w.keuze; w.zakv = 90; return true
  }

  // ---------- Eén stap ----------
  function stap(dt: number) {
    if (rit.op) { rit.snel = lerp(rit.snel, 0, 1 - Math.exp(-dt * 1.2)); rit.afstand += rit.snel * dt; kroko.bek = .3 + .3 * Math.sin((rit.bordT += dt) * 12); return }
    rit.juich -= dt
    if (tikken && !spel.klaar) autoStap()
    if (vlucht) { vlucht.t += dt; inv.l = inv.r = false; h.druk = false; h.vx = (vlucht.x - h.x) / Math.max(.02, vliegTijd(vlucht.y)); if (vlucht.t < .3) h.sprongen = 2 }
    const facing = h.facing, t = M.klok.t
    wagons.forEach((w, i) => {
      w.t += dt; w.zakv += (-260 * w.zak - 13 * w.zakv) * dt; w.zak += w.zakv * dt
      platen[i].y0 = w.y + w.zak + Math.sin(t * 5.2 + i * 1.3) * .8
    })
    const grond = h.grond, vy = h.vy
    M.stap(dt); spel.harten = 99
    if (vlucht) h.facing = facing
    if (h.grond && h.plaat >= 0) {
      const w = wagons[h.plaat]
      if (!grond || h.plaat !== vorigePlaat) { w.zakv += Math.min(120, 24 + vy * .1) }
      vorigePlaat = h.plaat; if (vlucht && vlucht.t > .05) vlucht = null
      if (!vlucht && !spel.klaar) {
        if (w.soort === 'antwoord' && w.vraag === rit.nr) { if (w.keuze === vragen[rit.nr].goed) juist(w); else fout(w) }
        else if (w.vraag > rit.nr) { veilig = wachtWagon(rit.nr); veiligX = wagons[veilig].x + wagons[veilig].b - 80; terug() }       // over de vraag heen gesprongen
        else if (w.soort === 'loco') { spel.klaar = true; klank('feest'); klank('fluit'); rit.turbo = 1; h.blij = 3 }
        else { veilig = h.plaat; veiligX = h.x }
      }
    } else if (!vlucht && h.y > DAK + 92) terug()                                        // tussen twee wagons gevallen

    // het bord: na een goed antwoord eerst de oplossing, dan de volgende vraag
    rit.bordT += dt
    if (rit.opgelost && rit.bordT > (tikken ? 1.9 : 1.35) && rit.nr < vragen.length) { rit.opgelost = false; rit.bord = rit.nr; rit.bordT = 0; meld('vraag') }
    krokoStap(dt)

    // elk juist antwoord geeft vaart
    rit.turbo = Math.max(0, rit.turbo - dt * .5)
    rit.snel = lerp(rit.snel, 250 + Math.min(rit.reeks, 6) * 55 + rit.turbo * 320, 1 - Math.exp(-dt * 1.4)); rit.afstand += rit.snel * dt
    cameraStap(dt)
  }

  // ---------- Camera ----------
  const deel = .36
  let camX = -T, camY = 0
  function kader() {
    const { w, h: hh } = scherm
    scherm.S = Math.min(w / (16 * T), hh / (8.8 * T)); zicht.w = w / scherm.S; zicht.h = hh / scherm.S
  }
  /** Hoe hoog de daken in beeld staan: de bordjes blijven boven de knoppen voor lopen en springen. */
  const dakPlek = () => tikken ? zicht.h * .6 : Math.min(zicht.h * .6, zicht.h - 116 - (scherm.h < 520 ? 104 : 152) / scherm.S)
  function cameraStap(dt: number) {
    kader()
    const vraagt = !rit.opgelost && rit.nr < vragen.length && h.plaat === wachtWagon(rit.nr)
    // bij een vraag staan altijd alle drie de antwoorden in beeld
    const laatste = vraagt ? wagons[antwoord(rit.nr, 2)] : null
    const doel = laatste ? klem(laatste.x + laatste.b + 16 - zicht.w, h.x - zicht.w * .6, h.x - 60) : h.x - zicht.w * deel
    camX = lerp(camX, klem(doel, -2 * T, EINDE + 3 * T - zicht.w), 1 - Math.exp(-dt * 6))
    const voet = DAK - dakPlek()
    camY = lerp(camY, Math.min(voet, h.y - 150 - zicht.h * .1), 1 - Math.exp(-dt * 6))
    cam.x = camX; cam.y = camY
  }
  kader(); camX = cam.x = klem(h.x - zicht.w * .4, -2 * T, 1e9); camY = cam.y = DAK - dakPlek()

  return {
    M, wagons, vragen, rit, kroko, stap, kies, kader, tikken, LOCO, EINDE, wachtWagon, antwoord,
    metKroko: opt.kroko, bezig: () => !!vlucht,
    loop(l: boolean, r: boolean) { if (!tikken) { inv.l = l; inv.r = r } },
    spring() { if (!vlucht && !rit.op) M.druk() }, los() { M.los() },
  }
}
