// Middernachtlampjes: zuivere logica (bord, tikken, kortste oplossing en score). Het scherm staat in `schermen/Middernacht.tsx`.
import { middernachtInstellingen, type MiddernachtNiveau, type MiddernachtRegel, type MiddernachtRonde } from '../../data/middernacht.ts'
import { geheelGetal, schud, type Willekeur } from './kans.ts'

export interface Bord {
  n: number
  regel: MiddernachtRegel
  /** Brandt het lampje? */
  aan: boolean[]
  /** Kapot: wisselt nooit en hoeft niet te branden. */
  kapot: boolean[]
}

/** De vakjes die wisselen als je op `v` tikt (ook kapotte vakjes, die wisselen zelf niet maar je kan erop tikken). */
export function buren(n: number, regel: MiddernachtRegel, v: number): number[] {
  const r = Math.floor(v / n), c = v % n
  const verschil = regel === 'plus' ? [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]] : [[0, 0], [-1, -1], [-1, 1], [1, -1], [1, 1]]
  const uit: number[] = []
  for (const [dr, dc] of verschil) {
    const rr = r + dr, cc = c + dc
    if (rr >= 0 && rr < n && cc >= 0 && cc < n) uit.push(rr * n + cc)
  }
  return uit
}

/** Een bord waar alle lampjes branden. */
export function nieuwBord(n: number, regel: MiddernachtRegel, kapot: number[] = []): Bord {
  const k = Array.from({ length: n * n }, () => false)
  kapot.forEach((v) => { k[v] = true })
  return { n, regel, aan: Array.from({ length: n * n }, () => true), kapot: k }
}

/** Tik op een vakje: het lampje en zijn buren wisselen (kapotte lampjes blijven zoals ze zijn). */
export function tik(bord: Bord, v: number): Bord {
  const aan = bord.aan.slice()
  for (const b of buren(bord.n, bord.regel, v)) if (!bord.kapot[b]) aan[b] = !aan[b]
  return { ...bord, aan }
}

/** Alle lampjes (behalve de kapotte) branden. */
export function opgelost(bord: Bord): boolean {
  return bord.aan.every((a, v) => a || bord.kapot[v])
}

/** De kortste reeks tikken die het bord oplost (GF(2): één oplossing plus alle combinaties uit de nulruimte). `null` als het niet kan. */
export function oplossing(bord: Bord): number[] | null {
  const m = bord.n * bord.n
  const rijen: number[][] = []
  for (let i = 0; i < m; i++) {
    if (bord.kapot[i]) continue
    const rij = Array.from({ length: m + 1 }, () => 0)
    for (let j = 0; j < m; j++) if (buren(bord.n, bord.regel, j).includes(i)) rij[j] = 1
    rij[m] = bord.aan[i] ? 0 : 1
    rijen.push(rij)
  }
  // Gauss-eliminatie.
  const draaipunt: number[] = []
  let r = 0
  for (let c = 0; c < m && r < rijen.length; c++) {
    let p = r
    while (p < rijen.length && !rijen[p][c]) p++
    if (p === rijen.length) continue
    ;[rijen[r], rijen[p]] = [rijen[p], rijen[r]]
    for (let i = 0; i < rijen.length; i++) {
      if (i !== r && rijen[i][c]) for (let k = c; k <= m; k++) rijen[i][k] ^= rijen[r][k]
    }
    draaipunt.push(c)
    r++
  }
  for (let i = r; i < rijen.length; i++) if (rijen[i][m]) return null
  const vrij: number[] = []
  for (let c = 0; c < m; c++) if (!draaipunt.includes(c)) vrij.push(c)
  if (vrij.length > 14) return null
  let beste: number[] | null = null
  for (let mask = 0; mask < 1 << vrij.length; mask++) {
    const x = Array.from({ length: m }, () => 0)
    vrij.forEach((c, i) => { x[c] = (mask >> i) & 1 })
    draaipunt.forEach((c, i) => {
      let w = rijen[i][m]
      vrij.forEach((f, k) => { if ((mask >> k) & 1) w ^= rijen[i][f] })
      x[c] = w
    })
    const lijst = x.map((w, v) => (w ? v : -1)).filter((v) => v >= 0)
    if (!beste || lijst.length < beste.length) beste = lijst
  }
  return beste
}

/** Het kortste aantal tikken (of `Infinity` als het bord niet op te lossen is). */
export function par(bord: Bord): number {
  return oplossing(bord)?.length ?? Infinity
}

/** Een vakje uit de kortste oplossing (voor de Tip en het hulplampje), of `null` als alles al brandt. */
export function tipVakje(bord: Bord, rnd: Willekeur = Math.random): number | null {
  const o = oplossing(bord)
  if (!o || !o.length) return null
  return o[geheelGetal(0, o.length - 1, rnd)]
}

/** 3 pluimen in het kortste aantal tikken, 2 tot twee extra, 1 tot vijf extra, daarna 0. */
export function pluimen(tikken: number, kortst: number): number {
  if (tikken <= kortst) return 3
  if (tikken <= kortst + 2) return 2
  if (tikken <= kortst + 5) return 1
  return 0
}

export interface Puzzel { bord: Bord; start: Bord; par: number }

/** Maakt een oplosbare puzzel: vanuit het volle bord een aantal verschillende tikken doen, tot de kortste oplossing lang genoeg is. */
export function maakPuzzel(ronde: MiddernachtRonde, rnd: Willekeur = Math.random): Puzzel {
  const m = ronde.n * ronde.n
  let beste: Puzzel | null = null
  for (let poging = 0; poging < 60; poging++) {
    const kapot = ronde.kapot ? schud([...Array(m).keys()], rnd).slice(0, ronde.kapot) : []
    let bord = nieuwBord(ronde.n, ronde.regel, kapot)
    for (const v of schud([...Array(m).keys()], rnd).slice(0, ronde.tikken)) bord = tik(bord, v)
    if (opgelost(bord)) continue
    const p = par(bord)
    if (!beste || p > beste.par) beste = { bord, start: bord, par: p }
    if (p >= ronde.minPar) break
  }
  if (!beste) { // vrijwel onmogelijk: één tik op het midden
    const bord = tik(nieuwBord(ronde.n, ronde.regel), Math.floor(m / 2))
    beste = { bord, start: bord, par: par(bord) }
  }
  return beste
}

export interface MiddernachtSpel {
  niveau: MiddernachtNiveau
  ronde: number
  bord: Bord
  start: Bord
  par: number
  /** Aantal tikken in deze puzzel. */
  tikken: number
  /** De puzzel is opgelost (wacht op de volgende). */
  opgelost: boolean
  /** Pluimen per afgeronde puzzel. */
  pluimen: number[]
  klaar: boolean
}

export function nieuwSpel(niveau: MiddernachtNiveau, rnd: Willekeur = Math.random): MiddernachtSpel {
  const p = maakPuzzel(middernachtInstellingen[niveau].rondes[0], rnd)
  return { niveau, ronde: 0, bord: p.bord, start: p.start, par: p.par, tikken: 0, opgelost: false, pluimen: [], klaar: false }
}

/** Een tik in het spel: telt de tik mee en bewaart de pluimen als het bord oplost. */
export function tikSpel(s: MiddernachtSpel, v: number): MiddernachtSpel {
  if (s.klaar || s.opgelost) return s
  const bord = tik(s.bord, v)
  const tikken = s.tikken + 1
  if (!opgelost(bord)) return { ...s, bord, tikken }
  return { ...s, bord, tikken, opgelost: true, pluimen: [...s.pluimen, pluimen(tikken, s.par)] }
}

/** Dezelfde puzzel nog eens van voren af (de tikken tellen weer vanaf nul). */
export function herstart(s: MiddernachtSpel): MiddernachtSpel {
  if (s.klaar || s.opgelost) return s
  return { ...s, bord: s.start, tikken: 0 }
}

/** Na een opgeloste puzzel: de volgende, of het spel is klaar. */
export function volgendeRonde(s: MiddernachtSpel, rnd: Willekeur = Math.random): MiddernachtSpel {
  if (!s.opgelost) return s
  const rondes = middernachtInstellingen[s.niveau].rondes
  if (s.ronde + 1 >= rondes.length) return { ...s, klaar: true }
  const p = maakPuzzel(rondes[s.ronde + 1], rnd)
  return { ...s, ronde: s.ronde + 1, bord: p.bord, start: p.start, par: p.par, tikken: 0, opgelost: false }
}
