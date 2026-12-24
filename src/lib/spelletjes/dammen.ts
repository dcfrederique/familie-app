import { damGelijkNa, damInstellingen, type DamNiveau, type DamTegenstander } from '../../data/dammen.ts'
import type { Willekeur } from './kans.ts'

/** 1 = het kind (rode ballen, onderaan, schuift omhoog), 2 = de computer (gouden ballen, bovenaan, schuift omlaag). */
export type Speler = 1 | 2
/** 0 leeg, 1 gewone bal van het kind, 2 koning van het kind, 3 gewone bal van de computer, 4 koning van de computer. */
export type Steen = 0 | 1 | 2 | 3 | 4

export interface Bord {
  n: number
  v: Steen[]
}

/** Een volledige beurt: het pad van vakjes (start, dan elke landing) en de gepakte vakjes. */
export interface Zet {
  pad: number[]
  pakt: number[]
}

const eigenaar = (x: Steen): 0 | Speler => (x === 0 ? 0 : x <= 2 ? 1 : 2)
export const isKoning = (x: Steen) => x === 2 || x === 4
const tegen = (s: Speler): Speler => (s === 1 ? 2 : 1)
const DIRS: [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]]
const vooruit = (s: Speler) => (s === 1 ? -1 : 1)
const kroonRij = (s: Speler, n: number) => (s === 1 ? 0 : n - 1)

/** Het begin: `rijen` rijen ballen per kant op de donkere vakjes (vakjes waar rij + kolom oneven is). */
export function nieuwBord(n: number, rijen: number): Bord {
  const v: Steen[] = Array(n * n).fill(0)
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if ((r + c) % 2 !== 1) continue
    if (r < rijen) v[r * n + c] = 3
    else if (r >= n - rijen) v[r * n + c] = 1
  }
  return { n, v }
}

/** Alle sprongen van één bal (een rij sprongen is één beurt; wie kroon wordt, stopt). */
function sprongenVan(bord: Bord, vak: number, speler: Speler): Zet[] {
  const { n, v } = bord
  const w = v.slice()
  const man = !isKoning(v[vak])
  w[vak] = 0
  const uit: Zet[] = []
  const gepakt: number[] = []
  const rec = (pos: number, pad: number[]) => {
    const r = Math.floor(pos / n), c = pos % n
    let verder = false
    for (const [dr, dc] of DIRS) {
      if (man && dr !== vooruit(speler)) continue
      const lr = r + 2 * dr, lc = c + 2 * dc
      if (lr < 0 || lr >= n || lc < 0 || lc >= n) continue
      const mid = (r + dr) * n + (c + dc), land = lr * n + lc
      if (eigenaar(w[mid]) === tegen(speler) && !gepakt.includes(mid) && w[land] === 0) {
        verder = true
        gepakt.push(mid)
        if (man && lr === kroonRij(speler, n)) uit.push({ pad: [...pad, land], pakt: [...gepakt] })
        else rec(land, [...pad, land])
        gepakt.pop()
      }
    }
    if (!verder && pad.length > 1) uit.push({ pad, pakt: [...gepakt] })
  }
  rec(vak, [vak])
  return uit
}

/** Alle toegelaten beurten van `speler`: kan er gesprongen worden, dan zijn alleen sprongen toegelaten. */
export function zetten(bord: Bord, speler: Speler): Zet[] {
  const { n, v } = bord
  const sprongen: Zet[] = []
  for (let i = 0; i < v.length; i++) if (eigenaar(v[i]) === speler) sprongen.push(...sprongenVan(bord, i, speler))
  if (sprongen.length) return sprongen
  const uit: Zet[] = []
  for (let i = 0; i < v.length; i++) {
    if (eigenaar(v[i]) !== speler) continue
    const r = Math.floor(i / n), c = i % n, man = !isKoning(v[i])
    for (const [dr, dc] of DIRS) {
      if (man && dr !== vooruit(speler)) continue
      const nr = r + dr, nc = c + dc
      if (nr < 0 || nr >= n || nc < 0 || nc >= n || v[nr * n + nc] !== 0) continue
      uit.push({ pad: [i, nr * n + nc], pakt: [] })
    }
  }
  return uit
}

/** Zet de beurt uit: de bal gaat naar het einde van het pad, gepakte ballen verdwijnen en wie de overkant haalt krijgt een ster. */
export function uitvoeren(bord: Bord, zet: Zet): Bord {
  const { n } = bord
  const v = bord.v.slice()
  const start = zet.pad[0], eind = zet.pad[zet.pad.length - 1]
  let x = v[start]
  v[start] = 0
  for (const p of zet.pakt) v[p] = 0
  const sp = eigenaar(x) as Speler
  if (!isKoning(x) && Math.floor(eind / n) === kroonRij(sp, n)) x = sp === 1 ? 2 : 4
  v[eind] = x
  return { n, v }
}

export function tellen(bord: Bord): { kind: number; computer: number } {
  let kind = 0, computer = 0
  for (const x of bord.v) { const e = eigenaar(x); if (e === 1) kind++; else if (e === 2) computer++ }
  return { kind, computer }
}

/* ---------- De tegenstanders ---------- */

export function kiesZwak(bord: Bord, speler: Speler, rnd: Willekeur = Math.random): Zet {
  const l = zetten(bord, speler)
  return l[Math.floor(rnd() * l.length)]
}

/** Wie pakt zoveel mogelijk, krijgt graag een ster, loopt liever langs de rand en zet geen bal waar hij meteen gepakt wordt; met kans `toeval` een willekeurige zet. */
export function kiesGulzig(bord: Bord, speler: Speler, rnd: Willekeur = Math.random, toeval = 0): Zet {
  const l = zetten(bord, speler)
  if (toeval > 0 && rnd() < toeval) return l[Math.floor(rnd() * l.length)]
  const n = bord.n
  let beste = l[0], punten = -1e9
  for (const z of l) {
    const eind = z.pad[z.pad.length - 1]
    const na = uitvoeren(bord, z)
    let p = z.pakt.length * 10 + (isKoning(na.v[eind]) && !isKoning(bord.v[z.pad[0]]) ? 4 : 0)
    const c = eind % n
    if (c === 0 || c === n - 1) p += 2
    if (zetten(na, tegen(speler)).some((o) => o.pakt.includes(eind))) p -= 8
    p += rnd() * 0.5
    if (p > punten) { punten = p; beste = z }
  }
  return beste
}

const WIN = 100000

/** Hoe goed staat het bord voor `speler`: ballen, koningen, verder gekomen ballen, een vrije achterrij en het midden. */
function stand(bord: Bord, speler: Speler): number {
  const { n, v } = bord
  let s = 0
  for (let i = 0; i < v.length; i++) {
    const x = v[i]
    if (x === 0) continue
    const e = eigenaar(x) as Speler
    const r = Math.floor(i / n), c = i % n
    let w: number
    if (isKoning(x)) w = 170 + (c > 1 && c < n - 2 && r > 1 && r < n - 2 ? 4 : 0)
    else {
      const vooruitRij = e === 1 ? n - 1 - r : r
      w = 100 + vooruitRij * 4 + (vooruitRij === 0 ? 8 : 0) + (c > 1 && c < n - 2 ? 2 : 0)
    }
    s += e === speler ? w : -w
  }
  return s
}

interface Klok { tot: number; knopen: number; uit: boolean }

/** Negamax met alfa-bèta; waarde voor `speler` die aan de beurt is. Een lopende sprong rekent hij altijd uit (geen horizon midden in een pakpartij). */
function zoek(bord: Bord, speler: Speler, diepte: number, alfa: number, beta: number, ply: number, max: number, klok: Klok): number {
  if ((++klok.knopen & 511) === 0 && klok.tot > 0 && performance.now() > klok.tot) klok.uit = true
  if (klok.uit) return 0
  const l = zetten(bord, speler)
  if (!l.length) return -(WIN - ply)
  if (diepte <= 0 && !(l[0].pakt.length > 0 && ply < max + 6)) return stand(bord, speler)
  l.sort((a, b) => b.pakt.length - a.pakt.length)
  let beste = -Infinity
  for (const z of l) {
    const x = -zoek(uitvoeren(bord, z), tegen(speler), diepte - 1, -beta, -alfa, ply + 1, max, klok)
    if (klok.uit) return 0
    if (x > beste) beste = x
    if (beste > alfa) alfa = beste
    if (alfa >= beta) break
  }
  return beste
}

/** De beste zet volgens alfa-bèta tot `diepte` zetten; met een `tijd` (ms) verdiept hij stap voor stap en neemt de laatst afgeronde diepte. */
export function kiesDiep(bord: Bord, speler: Speler, diepte: number, rnd: Willekeur = Math.random, tijd = 0): Zet {
  const l = zetten(bord, speler)
  if (l.length === 1) return l[0]
  // Gelijke zetten in willekeurige volgorde, zodat de computer niet elke keer hetzelfde speelt.
  const gemengd = l.map((z) => ({ z, k: rnd() })).sort((a, b) => b.z.pakt.length - a.z.pakt.length || a.k - b.k).map((x) => x.z)
  const klok: Klok = { tot: tijd > 0 ? performance.now() + tijd : 0, knopen: 0, uit: false }
  let beste = gemengd[0]
  for (let d = tijd > 0 ? 2 : diepte; d <= diepte; d++) {
    let alfa = -Infinity, rondeBeste = gemengd[0]
    for (const z of gemengd) {
      const x = -zoek(uitvoeren(bord, z), tegen(speler), d - 1, -Infinity, -alfa, 1, d, klok)
      if (klok.uit) break
      if (x > alfa) { alfa = x; rondeBeste = z }
    }
    if (klok.uit) break
    beste = rondeBeste
    // Een afgedwongen winst of verlies hoeft niet dieper.
    if (Math.abs(alfa) > WIN - 100) break
  }
  return beste
}

export function kiesZet(bord: Bord, speler: Speler, t: DamTegenstander, rnd: Willekeur = Math.random, toeval = 0, tijd = 0): Zet {
  switch (t) {
    case 'zwak': return kiesZwak(bord, speler, rnd)
    case 'gulzig': return kiesGulzig(bord, speler, rnd, toeval)
    case 'diep4': return kiesDiep(bord, speler, 4, rnd, tijd)
    case 'diep6': return kiesDiep(bord, speler, 6, rnd, tijd)
    case 'diep8': return kiesDiep(bord, speler, 8, rnd, tijd)
  }
}

/* ---------- Het spel met meerdere rondes ---------- */

export type Uitslag = 'kind' | 'computer' | 'gelijk'

export interface DamSpel {
  niveau: DamNiveau
  ronde: number
  bord: Bord
  beurt: Speler
  /** Zetten sinds het laatste pakken of de laatste verschoven gewone bal. */
  stil: number
  /** Is deze ronde gespeeld? */
  einde: boolean
  uitslag: Uitslag | null
  pluimen: number[]
  /** Alle rondes gespeeld. */
  klaar: boolean
}

export function nieuwSpel(niveau: DamNiveau): DamSpel {
  const r = damInstellingen[niveau].rondes[0]
  return { niveau, ronde: 0, bord: nieuwBord(r.n, r.rijen), beurt: 1, stil: 0, einde: false, uitslag: null, pluimen: [], klaar: false }
}

/** Na een zet van `speler`: is de ronde afgelopen, of is de ander aan de beurt? */
function na(spel: DamSpel, zet: Zet, speler: Speler): DamSpel {
  const bord = uitvoeren(spel.bord, zet)
  const gewoon = !isKoning(spel.bord.v[zet.pad[0]])
  const stil = zet.pakt.length > 0 || gewoon ? 0 : spel.stil + 1
  const ander = tegen(speler)
  if (!zetten(bord, ander).length) return { ...spel, bord, stil, beurt: ander, einde: true, uitslag: speler === 1 ? 'kind' : 'computer' }
  if (stil >= damGelijkNa) return { ...spel, bord, stil, beurt: ander, einde: true, uitslag: 'gelijk' }
  return { ...spel, bord, stil, beurt: ander }
}

const zelfde = (a: Zet, b: Zet) => a.pad.length === b.pad.length && a.pad.every((x, i) => x === b.pad[i])

/** Het kind speelt een zet uit `zetten(bord, 1)`; `null` als die zet niet mag of het niet de beurt van het kind is. */
export function kindZet(spel: DamSpel, zet: Zet): DamSpel | null {
  if (spel.einde || spel.klaar || spel.beurt !== 1) return null
  const echt = zetten(spel.bord, 1).find((z) => zelfde(z, zet))
  return echt ? na(spel, echt, 1) : null
}

/** De computer speelt een zet (volgens de tegenstander van deze ronde); geeft ook de gespeelde zet. */
export function computerZet(spel: DamSpel, rnd: Willekeur = Math.random): { spel: DamSpel; zet: Zet } | null {
  if (spel.einde || spel.klaar || spel.beurt !== 2) return null
  const inst = damInstellingen[spel.niveau]
  const zet = kiesZet(spel.bord, 2, inst.rondes[spel.ronde].tegenstander, rnd, inst.toeval, inst.denktijd)
  return { spel: na(spel, zet, 2), zet }
}

/** Pluimen per ronde (moeilijk): winst met minstens 4 ballen meer over 3, winst 2, gelijkspel 1, verlies 0. */
export function bordPluimen(uitslag: Uitslag, verschil: number): number {
  return uitslag === 'kind' ? (verschil >= 4 ? 3 : 2) : uitslag === 'gelijk' ? 1 : 0
}

/** Na een afgelopen ronde: de pluimen tellen en het volgende bord klaarzetten, of het spel afsluiten. */
export function volgendeRonde(spel: DamSpel): DamSpel {
  if (!spel.einde || !spel.uitslag) return spel
  const inst = damInstellingen[spel.niveau]
  const t = tellen(spel.bord)
  const pluimen = [...spel.pluimen, inst.pluimen ? bordPluimen(spel.uitslag, t.kind - t.computer) : 0]
  if (spel.ronde + 1 >= inst.rondes.length) return { ...spel, pluimen, klaar: true }
  const r = inst.rondes[spel.ronde + 1]
  return { ...spel, ronde: spel.ronde + 1, bord: nieuwBord(r.n, r.rijen), beurt: 1, stil: 0, einde: false, uitslag: null, pluimen }
}
