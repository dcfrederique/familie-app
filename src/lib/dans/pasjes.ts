// De danspasjes van het figuurtje: alleen getallen, geen tekenwerk. Elk pasje is een functie van p (0 tot 1) die zegt waar
// de voeten staan en hoe armen, romp en hoofd draaien; danser.ts zet dat op het doek. Uitleg: docs/dansvloer.md.

export type PasId = 'hoog' | 'hurk' | 'spring' | 'draai' | 'heup' | 'schop'

/** Maten in punten van het figuurtje (ongeveer 95 hoog); hoeken in radialen, 0 = arm recht omlaag. */
export interface Houding {
  /** Linker- en rechtervoet: plaats naast het midden, hoogte boven de grond en draaiing. */
  lx: number; ly: number; lt: number; rx: number; ry: number; rt: number
  /** Armen: positief gaat naar buiten en omhoog. De elleboog telt daar nog bij op. */
  armL: number; elleL: number; armR: number; elleR: number
  /** Romp opzij, hoofd opzij, heupen opzij en hoe diep het door de knieën gaat. */
  lean: number; kop: number; heup: number; zak: number
  /** Hoogte van een sprong en de draai om de eigen as (1 = een hele toer). */
  op: number; tol: number
}
export type Gezicht = 'gewoon' | 'blij' | 'slaap' | 'verbaasd' | 'schater'

export const RUST: Houding = { lx: -5, ly: 0, lt: 0, rx: 5, ry: 0, rt: 0, armL: .22, elleL: .12, armR: .22, elleR: .12, lean: 0, kop: 0, heup: 0, zak: 1, op: 0, tol: 0 }

export interface Pas {
  id: PasId
  naam: string
  kleur: string
  /** Halve tonen boven de grondtoon: elke reeks klinkt zo als een liedje. */
  toon: number
  gezicht: Gezicht
  /** Het moment dat op de knop staat. */
  top: number
  beweeg: (p: number) => Partial<Houding>
}

const { sin, PI, abs, max, min } = Math
/** Loopt vlot op, blijft staan en gaat weer weg. */
export const golf = (p: number, inn = .22, uit = .8) => { const v = max(0, min(1, p < inn ? p / inn : p > uit ? (1 - p) / (1 - uit) : 1)); return v * v * (3 - 2 * v) }

export const pasjes: Record<PasId, Pas> = {
  // twee keer in de lucht reiken, op de tenen
  hoog: { id: 'hoog', naam: 'Armen omhoog', kleur: '#F2B81F', toon: 12, gezicht: 'blij', top: .3, beweeg: (p) => {
    const g = golf(p), s = sin(p * PI * 4)
    return { armL: .22 + 1.95 * g + s * .22 * g, armR: .22 + 1.95 * g - s * .22 * g, elleL: .12 + .2 * g, elleR: .12 + .2 * g, op: abs(s) * 5 * g, kop: s * .1 * g, zak: 1 - g }
  } },
  // diep door de knieën, handen op de knieën
  hurk: { id: 'hurk', naam: 'Door de knieën', kleur: '#2F7FD6', toon: 0, gezicht: 'verbaasd', top: .5, beweeg: (p) => {
    const g = golf(p, .25, .72)
    return { zak: 1 + 13 * g + sin(p * PI * 6) * 1.2 * g, lx: -5 - 7 * g, rx: 5 + 8 * g, lt: -.1 * g, armL: .22 + .75 * g, armR: .22 + .75 * g, elleL: .12 - 1.5 * g, elleR: .12 - 1.5 * g, kop: .1 * g }
  } },
  // een sterrensprong
  spring: { id: 'spring', naam: 'Sterrensprong', kleur: '#E2483D', toon: 7, gezicht: 'schater', top: .5, beweeg: (p) => {
    if (p < .2) { const g = sin(p / .2 * PI); return { zak: 1 + 8 * g, armL: .1, armR: .1 } }
    if (p > .8) { const g = sin((p - .8) / .2 * PI); return { zak: 1 + 6 * g, armL: .8, armR: .8 } }
    const q = (p - .2) / .6, g = sin(q * PI)
    return { op: 4 * q * (1 - q) * 25, lx: -5 - 13 * g, rx: 5 + 13 * g, ly: 3 * g, ry: 3 * g, lt: .5 * g, rt: -.5 * g, armL: .22 + 1.75 * g, armR: .22 + 1.75 * g, elleL: 0, elleR: 0, zak: 0 }
  } },
  // twee toeren op de tenen
  draai: { id: 'draai', naam: 'Rondje draaien', kleur: '#E36BAE', toon: 9, gezicht: 'blij', top: .5, beweeg: (p) => {
    const g = golf(p, .18, .84), e = p < .5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2
    return { tol: e * 2, op: 3 * g, armL: .22 + 1.15 * g, armR: .22 + 1.15 * g, elleL: .12 + .5 * g, elleR: .12 + .5 * g, lx: -5 + 3 * g, rx: 5 - 2 * g, ry: 6 * g }
  } },
  // handen in de zij en wiebelen met de heupen
  heup: { id: 'heup', naam: 'Heupwiegen', kleur: '#8A55C8', toon: 4, gezicht: 'blij', top: .125, beweeg: (p) => {
    const g = golf(p, .1, .9), s = sin(p * PI * 4)
    return { heup: s * 6 * g, lean: -s * .13 * g, kop: s * .17 * g, zak: 2 + 1.5 * abs(s) * g, lx: -5 - 4 * g, rx: 5 + 4 * g, armL: .22 + .7 * g, armR: .22 + .7 * g, elleL: .12 - 1.65 * g, elleR: .12 - 1.65 * g }
  } },
  // het been opzij, de armen de andere kant op
  schop: { id: 'schop', naam: 'Been opzij', kleur: '#1FA79A', toon: 14, gezicht: 'schater', top: .28, beweeg: (p) => {
    const l = p < .5, q = (l ? p : p - .5) * 2, g = sin(q * PI), k = l ? 1 : -1
    return { lean: -k * .16 * g, kop: k * .06 * g, op: 2 * g, heup: -k * 2 * g, zak: 1, ...(l
      ? { rx: 5 + 18 * g, ry: 13 * g, rt: -.55 * g, armL: .22 + 1.9 * g, armR: .22 + .7 * g }
      : { lx: -5 - 18 * g, ly: 13 * g, lt: .25 * g, armR: .22 + 1.9 * g, armL: .22 + .7 * g }) }
  } },
}
export const allePasjes: PasId[] = ['hoog', 'hurk', 'spring', 'draai', 'heup', 'schop']

export interface DansNiveau {
  pasjes: PasId[]
  /** Aantal pasjes in de eerste ronde en in het volledige eerste dansje. */
  begin: number; doel: number
  /** Een volgend dansje wordt telkens één pasje langer, tot hier. */
  langst: number
  /** Seconden per pasje; de muziek loopt mee (twee tellen per pasje). */
  duur: number
  /** Na zoveel seconden stilte wipt de juiste knop. */
  hulpNa: number
}
export type NiveauId = 'klein' | 'midden' | 'groot'
export const niveaus: Record<NiveauId, DansNiveau> = {
  klein: { pasjes: ['hoog', 'hurk', 'spring'], begin: 1, doel: 4, langst: 6, duur: 1.15, hulpNa: 4 },
  midden: { pasjes: ['hoog', 'hurk', 'spring', 'draai'], begin: 2, doel: 6, langst: 9, duur: 1, hulpNa: 7 },
  groot: { pasjes: allePasjes, begin: 3, doel: 8, langst: 14, duur: .8, hulpNa: 12 },
}
