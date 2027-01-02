// Wat er in elke kamer staat voor dit kind (docs/startscherm-kamer.md): van de gegevens van de app naar wat de kamers tonen.
import { themaIllustratie } from './themaIllustraties.ts'
import type { DingInfo, KamerStaat } from '../lib/kamers/kamers.ts'
import type { KaartInfo } from '../lib/kamers/bord.ts'
import type { Maaltijd, Taak } from '../lib/bron/types.ts'
import type { TaakStatus } from '../lib/takenstatus.ts'
import { inAanbod, leegAanbod, metPrijs, type Aanbod } from './aanbod.ts'
import { bezitSleutel, figuurtjeVan } from './figuurtje.ts'
import type { Gebruiker } from './gezin.ts'
import { taakStuk } from './kamers.ts'
import { spelIsVrij, spelMenu } from './spelletjes.ts'

/** Meer kaartjes passen niet leesbaar op het bord; wat al goedgekeurd is, maakt dan eerst plaats. */
export const MAX_KAARTJES = 12

export interface KamerGegevens {
  taken: { taak: Taak; status: TaakStatus }[]
  sterren: number
  eigen: ReadonlySet<string>
  aanbod: Aanbod
  /** Oefening van vandaag (docs/oefening.md): null als ze uit staat. */
  oefening: 'te_doen' | 'gedaan' | null
  /** Minuten extra tijd waarop een ouder nog moet antwoorden. */
  tijdGevraagd: number
  eten?: Maaltijd
  berichten: number | null
  huisdier: boolean; dagboek: boolean; wensen: boolean; pot: boolean; film: boolean
}
export const leegGegevens: KamerGegevens = { taken: [], sterren: 0, oefening: null, eigen: new Set(), aanbod: leegAanbod, tijdGevraagd: 0, berichten: null, huisdier: false, dagboek: false, wensen: false, pot: false, film: false }

/** Alle taken op één bord, in een vaste volgorde: een kaartje blijft hangen waar het hangt als het klaar is. */
export function kaartjes(taken: KamerGegevens['taken'], max = MAX_KAARTJES): KaartInfo[] {
  const blijft = taken.length > max ? new Set(taken.slice(0, max).map((t) => t.taak.id)) : null
  return taken.filter((t) => !blijft || blijft.has(t.taak.id)).sort((a, b) => a.taak.titel.localeCompare(b.taak.titel, 'nl'))
    .map(({ taak, status }) => ({ id: taak.id, titel: taak.titel, prent: taakStuk(taak.prentje), sterren: taak.sterren, stand: status }))
}

/** Het kaartje van de oefening hangt achteraan: geen taak, dus het telt niet mee en rijdt niet mee met de trein. */
export const OEFENKAART = 'oefening'
function metOefening(g: KamerGegevens): KaartInfo[] {
  if (!g.oefening) return kaartjes(g.taken)
  return [...kaartjes(g.taken, MAX_KAARTJES - 1), { id: OEFENKAART, titel: 'Oefening van vandaag', prent: 'bord', sterren: 5, stand: g.oefening, geenTaak: true }]
}

const leren: DingInfo[] = [
  { id: 'rekenen', naam: 'Rekenen', prent: 'telraam', hoog: 320 }, { id: 'verhalen', naam: 'Verhalen', prent: 'boek', hoog: 270 },
  { id: 'schrijven', naam: 'Schrijven', prent: 'bord', hoog: 320 }, { id: 'kleurplaten', naam: 'Kleurplaten', prent: 'ezel', hoog: 290 },
]
/** De spelletjes die een eigen plek in de speelkamer hebben; de rest zit in de spelletjeskast. */
const spelen = [
  { id: 'springen', naam: 'Springland', prent: 'podium', hoog: 320 }, { id: 'treinrennen', naam: 'Treinrennen', prent: 'loco', hoog: 230 }, { id: 'memory', naam: 'Memory', prent: 'memory', hoog: 210 }, { id: 'puzzel', naam: 'Puzzels', prent: 'puzzel', hoog: 240 },
] as const

export function speelkamer(kind: Gebruiker, g: KamerGegevens): DingInfo[] {
  const v = { eigen: g.eigen, allesVrij: kind.figuurtje_alles_vrij, kanLezen: kind.kan_lezen }
  const spellen = spelen.flatMap((d): DingInfo[] => {
    const spel = spelMenu.find((s) => s.sleutel === d.id), sleutel = bezitSleutel('spel', d.id)
    if (!spel || !inAanbod(g.aanbod, kind.id, sleutel, g.eigen.has(sleutel))) return []
    return [{ ...d, opSlot: !spelIsVrij(metPrijs(g.aanbod, 'spel', d.id, spel), v) }]
  })
  return [...spellen, { id: 'spelen', naam: 'Alle spelletjes', prent: 'spelkast', hoog: 280 },
    ...(kind.vraagt_zelf_tijd ? [{ id: 'tijd', naam: g.tijdGevraagd ? `${g.tijdGevraagd} min gevraagd` : 'Extra tijd', prent: 'wekker', hoog: 190, bezet: g.tijdGevraagd > 0 } as const] : [])]
}

export function eigenSpullen(g: KamerGegevens): KaartInfo[] {
  return [
    { id: 'figuurtje', titel: 'Aankleden', prent: 'spiegel' }, { id: 'huis', titel: 'Mijn huis', prent: 'huis' }, { id: 'thema', titel: 'Mijn thema', prent: 'verf' },
    ...(g.huisdier ? [{ id: 'mijn-huisdier', titel: 'Mijn huisdier', prent: 'mand' } as const] : []), ...(g.dagboek ? [{ id: 'dag', titel: 'Mijn dag', prent: 'dagboek' } as const] : []),
    ...(g.film ? [{ id: 'filmstudio', titel: 'Filmstudio', prent: 'film' } as const] : []),
    ...(g.wensen ? [{ id: 'verlanglijstje', titel: 'Mijn verlanglijstje', prent: 'wensen' } as const] : []), ...(g.pot ? [{ id: 'pot', titel: 'Sterrenpot', prent: 'varken' } as const] : []),
  ]
}

export function kamerStaat(kind: Gebruiker, gegevens: KamerGegevens | null): KamerStaat {
  const g = gegevens ?? leegGegevens
  return {
    naam: kind.naam, leest: kind.kan_lezen, figuurtje: figuurtjeVan(kind), uitzicht: kind.thema ? themaIllustratie(kind.thema) : null, geladen: !!gegevens, sterren: g.sterren, taken: metOefening(g),
    leren, spelen: speelkamer(kind, g), eigen: [{ id: 'winkel', naam: 'Winkel', prent: 'kraam', hoog: 250 }], spullen: eigenSpullen(g),
    berichten: g.berichten, eten: !!g.eten,
  }
}
