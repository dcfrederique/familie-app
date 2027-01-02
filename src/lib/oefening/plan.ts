// Oefening van vandaag: welke vragen een kind vandaag krijgt, en op welke trap het per soort zit.
import { oefenNiveaus, oefenSoorten, type OefenNiveau, type OefenSoort } from '../../data/oefening.ts'
import type { RekenNiveau } from '../../data/spelletjes.ts'
import { schud, type Willekeur } from '../spelletjes/kans.ts'
import type { Som } from '../spelletjes/rekenen.ts'
import { nieuweSleutel, vraagUit, type Oefenvraag } from './vragen.ts'

/** Per soort de trap en de laatste antwoorden op die trap. */
export type Trappen = Partial<Record<OefenSoort, { trap: number; reeks: boolean[] }>>
/** Een vraag die fout ging en terugkomt vanaf `terug_op`. */
export interface Terugkomer { sleutel: string; doos: number; terug_op: string }
export interface Antwoord { sleutel: string; trap: number; goed: boolean }

/** Na hoeveel dagen een vraag terugkomt: meteen de volgende dag, en na elk goed antwoord later. Na drie keer goed is ze geleerd. */
export const TERUG_NA = [1, 3, 7]

/** Vast toeval per kind en dag: wie de oefening opnieuw opent, krijgt dezelfde vragen. */
export function dagToeval(tekst: string): Willekeur {
  let h = 2166136261
  for (const c of tekst) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

export function trapVan(trappen: Trappen, soort: OefenSoort, niveau: OefenNiveau): number {
  const [begin, tot] = oefenNiveaus[niveau].soorten[soort] ?? [1, oefenSoorten[soort].trappen], t = trappen[soort]?.trap ?? begin
  return Math.max(1, Math.min(tot, t))
}

/** Drie keer na elkaar goed: een trap hoger. Drie van de laatste vier fout: een trap lager. Een herhaling van een andere trap telt niet mee. */
export function nieuweTrappen(oud: Trappen, antwoorden: Antwoord[], niveau: OefenNiveau): Trappen {
  const uit: Trappen = structuredClone(oud)
  for (const a of antwoorden) {
    const soort = a.sleutel.slice(0, a.sleutel.indexOf(':')) as OefenSoort, grens = oefenNiveaus[niveau].soorten[soort]
    if (!grens) continue
    const trap = trapVan(uit, soort, niveau); if (a.trap !== trap) continue
    const reeks = [...(uit[soort]?.trap === trap ? uit[soort].reeks : []), a.goed].slice(-4)
    const hoger = reeks.slice(-3).length === 3 && reeks.slice(-3).every(Boolean) && trap < grens[1], lager = reeks.filter((g) => !g).length >= 3 && trap > 1
    uit[soort] = hoger ? { trap: trap + 1, reeks: [] } : lager ? { trap: trap - 1, reeks: [] } : { trap, reeks }
  }
  return uit
}

export interface PlanVraag { sleutel: string; trap: number; herhaling: boolean }

/** De vragen van vandaag: eerst wat terugkomt (hoogstens de helft), daarna nieuwe; wat moeilijk gaat, komt vaker. */
export function maakPlan(w: { niveau: OefenNiveau; uit: string[]; trappen: Trappen; fouten: Terugkomer[]; dag: string }, rnd: Willekeur): PlanVraag[] {
  const { vragen, soorten } = oefenNiveaus[w.niveau], alle = Object.keys(soorten) as OefenSoort[], aan = alle.filter((s) => !w.uit.includes(s)), mee = aan.length ? aan : alle
  const soortVan = (s: string) => s.slice(0, s.indexOf(':')) as OefenSoort
  const terug = w.fouten.filter((f) => f.terug_op <= w.dag && !w.uit.includes(soortVan(f.sleutel)) && vraagUit(f.sleutel))
    .sort((a, b) => a.doos - b.doos || a.terug_op.localeCompare(b.terug_op)).slice(0, Math.floor(vragen / 2))
    // trap 0 telt niet mee om te klimmen: een herhaling gaat over die ene vraag
    .map((f) => ({ sleutel: f.sleutel, trap: 0, herhaling: true }))
  const moeilijk = mee.filter((s) => { const r = w.trappen[s]?.reeks ?? []; return r.length >= 2 && r.filter((g) => !g).length * 2 >= r.length })
  const beurt: OefenSoort[] = [...schud(mee, rnd), ...schud(moeilijk, rnd)]
  while (beurt.length < vragen) beurt.push(...schud(mee, rnd))
  const nieuw: PlanVraag[] = [], gehad = new Set(terug.map((t) => t.sleutel))
  // wat vandaag moeilijk gaat, staat achteraan in de beurt: haal het naar voren zodat het er zeker bij is
  for (const soort of [...moeilijk, ...beurt].slice(0, vragen - terug.length)) {
    const trap = trapVan(w.trappen, soort, w.niveau)
    let sleutel = nieuweSleutel(soort, trap, rnd); for (let i = 0; gehad.has(sleutel) && i < 40; i++) sleutel = nieuweSleutel(soort, trap, rnd)
    gehad.add(sleutel); nieuw.push({ sleutel, trap, herhaling: false })
  }
  // begin met iets nieuws, en wissel af
  return schud([...terug, ...nieuw], rnd)
}

export const vragenVan = (plan: PlanVraag[], rnd: Willekeur): (Oefenvraag & { trap: number; herhaling: boolean })[] =>
  plan.flatMap((p) => { const v = vraagUit(p.sleutel, rnd); return v ? [{ ...v, trap: p.trap, herhaling: p.herhaling }] : [] })

/** Een som uit Rekenen als sleutel, zodat ze na een fout in de oefening terugkomt. */
export function sleutelVanSom(som: Som, niveau: RekenNiveau): string | null {
  const sleutel = `${niveau}:${som.ballen ?? som.vraag}`
  return vraagUit(sleutel) ? sleutel : null
}
