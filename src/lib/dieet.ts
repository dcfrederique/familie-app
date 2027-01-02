import { maaltijdPrentje, type MaaltijdSoort } from '../data/maaltijden.ts'
import { bordTips, nietTeVaak } from '../data/dieet.ts'
import { leeftijd } from './datum.ts'
import { bmi, gezondeBmi, kgTekst, opDatum, verschilSinds, type Weging } from './gewicht.ts'
import type { Activiteitsniveau, GezondheidProfiel, Maaltijd } from './bron/types.ts'

// Rekenwerk van de Dieetassistent (docs/dieetassistent.md): alles op het toestel, zonder AI of externe dienst.

/** Verbruik in rust x activiteit (PAL) = wat je per dag verbruikt. */
const activiteitFactor: Record<Activiteitsniveau, number> = { weinig: 1.4, gewoon: 1.6, veel: 1.8 }
/** Hoogstens zoveel minder per dag: ongeveer een halve kilo per week. */
const MAX_MINDER = 500
const MEER_BIJ_AANKOMEN = 300
const KCAL_PER_KG = 7700
/** Nooit onder deze grens (en nooit onder het verbruik in rust) zonder arts of diëtist. */
const ONDERGRENS = { vrouw: 1200, man: 1500 }

export type Ontbreekt = 'geboortedatum' | 'lengte' | 'geslacht' | 'activiteit' | 'weging'
export type Richting = 'afvallen' | 'aankomen' | 'behouden'
/** Waarom de assistent geen vermageradvies geeft. */
export type Reden = 'minderjarig' | 'ondergewicht' | 'doel_te_laag'

export type Advies =
  | { soort: 'onvolledig'; ontbreekt: Ontbreekt[] }
  | { soort: 'geen'; reden: Reden }
  | { soort: 'advies'; richting: Richting; rust: number; verbruik: number; streef: number; kgPerWeek: number; weken: number | null }

const op50 = (n: number) => Math.round(n / 50) * 50

export function dieetAdvies(profiel: GezondheidProfiel | null, wegingen: Weging[]): Advies {
  const kg = opDatum(wegingen).at(-1)?.gewicht_kg
  const { geboortedatum, lengte_cm: lengte, geslacht, activiteit, doelgewicht_kg: doel } = profiel
    ?? { geboortedatum: null, lengte_cm: null, geslacht: null, activiteit: null, doelgewicht_kg: null }
  const jaren = geboortedatum ? leeftijd(geboortedatum) : null
  if (jaren !== null && jaren < 18) return { soort: 'geen', reden: 'minderjarig' }
  if (jaren === null || !lengte || !geslacht || !activiteit || kg === undefined) {
    const ontbreekt: Ontbreekt[] = []
    if (jaren === null) ontbreekt.push('geboortedatum')
    if (!lengte) ontbreekt.push('lengte')
    if (!geslacht) ontbreekt.push('geslacht')
    if (!activiteit) ontbreekt.push('activiteit')
    if (kg === undefined) ontbreekt.push('weging')
    return { soort: 'onvolledig', ontbreekt }
  }
  const [gezondVan] = gezondeBmi(jaren)
  if (bmi(kg, lengte) < gezondVan && (doel === null || doel <= kg)) return { soort: 'geen', reden: 'ondergewicht' }
  if (doel !== null && doel < kg && bmi(doel, lengte) < gezondVan) return { soort: 'geen', reden: 'doel_te_laag' }

  // Mifflin-St Jeor: geschat verbruik in rust.
  const rust = 10 * kg + 6.25 * lengte - 5 * jaren + (geslacht === 'man' ? 5 : -161)
  const verbruik = rust * activiteitFactor[activiteit]
  // Binnen een halve kilo van het doel: behouden.
  const richting: Richting = doel === null || Math.abs(kg - doel) < 0.5 ? 'behouden' : kg > doel ? 'afvallen' : 'aankomen'
  const bodem = Math.max(ONDERGRENS[geslacht], rust)
  // Afronden naar boven bij afvallen, zodat het nooit onder de bodem komt.
  const streef = richting === 'afvallen' ? Math.ceil(Math.max(verbruik - MAX_MINDER, bodem) / 50) * 50
    : op50(verbruik + (richting === 'aankomen' ? MEER_BIJ_AANKOMEN : 0))
  const kgPerWeek = richting === 'behouden' ? 0 : Math.abs(verbruik - streef) * 7 / KCAL_PER_KG
  return {
    soort: 'advies', richting, rust: op50(rust), verbruik: op50(verbruik), streef, kgPerWeek,
    weken: doel !== null && kgPerWeek >= 0.05 ? Math.ceil(Math.abs(kg - doel) / kgPerWeek) : null,
  }
}

/** Antwoord op "Gaat het snel genoeg?", uit de wegingen van de laatste 30 dagen. */
export function tempoAntwoord(advies: Advies, wegingen: Weging[], vandaag: string): string[] {
  const maand = verschilSinds(wegingen, 30, vandaag)
  const recent = opDatum(wegingen).at(-1)
  const oud = recent && (Date.parse(vandaag) - Date.parse(recent.dag)) / 86400_000 > 14
  if (maand === null || oud) return ['Dat weet ik nog niet. Weeg je elke week één keer, dan zie ik na een maand hoe het loopt.']
  const perWeek = maand / (30 / 7)
  const feit = Math.abs(maand) < 0.05 ? 'De laatste 30 dagen bleef je gewicht gelijk.'
    : `De laatste 30 dagen ging er ${kgTekst(Math.abs(maand))} kg ${maand < 0 ? 'af' : 'bij'}.`
  if (perWeek < -1) return [feit, 'Dat is snel. Een halve kilo per week is genoeg. Eet wat meer, en ga langs bij je huisarts als je dit niet wilde of als het zo blijft gaan.']
  if (advies.soort !== 'advies') return [feit]
  if (advies.richting === 'afvallen') {
    if (perWeek <= -0.2) return [feit, 'Dat is een goed tempo. Doe zo verder.']
    return [feit, 'Dat is traag, maar trager mag. Wil je het vlotter, begin dan met één ding: grotere portie groenten, water in plaats van frisdrank, of een half uur meer stappen per dag.']
  }
  if (advies.richting === 'aankomen') {
    return [feit, perWeek >= 0.1 ? 'Dat gaat de goede kant op.' : 'Neem er elke dag een tussendoortje met noten, yoghurt of een boterham met kaas bij.']
  }
  return [feit, Math.abs(maand) <= 1 ? 'Je gewicht is stabiel. Goed zo.' : 'Dat is meer dan een gewone schommeling. Hou het de komende weken in het oog.']
}

export interface DagTip { dag: string; gerecht: string; prentje: MaaltijdSoort; tip: string }

/** De avondmaaltijden van het weekmenu met een tip voor je eigen bord, op datum. */
export function menuTips(menu: Maaltijd[]): DagTip[] {
  return menu.filter((m) => m.moment === 'avond' && m.gerecht.trim())
    .sort((a, b) => a.dag.localeCompare(b.dag))
    .map((m) => { const prentje = maaltijdPrentje(m.gerecht, m.prentje); return { dag: m.dag, gerecht: m.gerecht, prentje, tip: bordTips[prentje] } })
}

/** Wat opvalt aan de hele week; pas vanaf 4 ingevulde dagen, anders zegt het niets. */
export function weekOpmerkingen(tips: DagTip[]): string[] {
  if (tips.length < 4) return []
  const uit: string[] = []
  const zwaar = tips.filter((t) => nietTeVaak.includes(t.prentje))
  if (zwaar.length >= 3) uit.push(`Er staan ${zwaar.length} zwaardere gerechten op het menu (${zwaar.map((t) => t.gerecht).join(', ')}). Ruil er één voor soep, vis of een wok.`)
  if (!tips.some((t) => t.prentje === 'vis')) uit.push('Ik zie geen vis op het menu. Eén keer per week is een goed streefdoel.')
  return uit
}
