// Zelfgeschilderde kleren en spullen die los op het figuurtje liggen (scripts/schilder/kleren.js): een hoed op het eigen haar,
// een opdruk op een effen shirt, iets in de hand. Eén tekening voor van voren en van opzij; lib/figuurtje/kleed.ts legt ze op hun plaats.
// Een stuk toevoegen = tekenen, `maak.cjs kleren <soort>-<id>` draaien en klaar; hieronder alleen wat afwijkt.
import { kledingmaten } from './kledingmaten.ts'

export type KleedBlad = `kleed-${string}`
export interface Kleed {
  blad: KleedBlad
  /** Waar het ligt op de maat van de lijntekening: hoofd rond (100, 80), shirt van 116 tot 200. */
  vak: [x: number, y: number, breed: number, hoog: number]
}
export interface Hoed extends Kleed {
  /** Boven deze rand verdwijnt het haar onder de hoed; zonder rand (een haarband) blijft al het haar te zien. */
  rand?: number
}
/** Een los stuk met zijn draaipunt, in de vorm van BlokStuk en VoorStuk: [blad, x, y, breed, hoog, draaipunt x, draaipunt y, schaal] */
export type KleedStuk = [blad: KleedBlad, x: number, y: number, breed: number, hoog: number, px: number, py: number, schaal: number]

const HAARBAND = ['strik', 'oorwarmers', 'koorlint', 'hoefijzerband', 'paardenoortjes', 'eekhoornoortjes', 'vlinderhaarband', 'geweitje', 'kralenkroon', 'koekjeskroon', 'vogelnestje', 'slingermuts']
/** Ligt hoger op het hoofd dan vroeger: de geschilderde haardos is groter. */
const HOGER: Record<string, number> = { vogelnestje: 10, slingermuts: 14, mijter: -6, papiermijter: -6, kralenkroon: 16, koekjeskroon: 18, strik: 20, paardenoortjes: 12, eekhoornoortjes: 8, hoefijzerband: 8 }

const maat = (soort: string, id: string) => (Object.hasOwn(kledingmaten, `${soort}-${id}`) ? kledingmaten[`${soort}-${id}`] : undefined)
export function hoedVan(id: string): Hoed | undefined {
  const m = maat('hoofd', id)
  return m && { blad: `kleed-hoofd-${id}`, vak: [m[0], m[1] - (HOGER[id] ?? 0), m[2], m[3]], rand: HAARBAND.includes(id) ? undefined : 56 }
}
export function opdrukVan(id: string): Kleed | undefined {
  const vak = maat('shirt', id)
  return vak && { blad: `kleed-shirt-${id}`, vak }
}

/** Hoe het kind iets vasthoudt: aan een steel (waar op de hoogte, 0 is boven), hangend aan de bovenkant, of in de hand (gewoon). */
const STEEL: Record<string, [hoogte: number, breedte?: number]> = {
  bezem: [.45, .6], paraplu: [.8], hamertje: [.8], handspiegel: [.85], hooivork: [.6], wuifvlag: [.85, .08], rodevlag: [.8, .08], molentje: [.82], sprankelstokje: [.8], sterrenstok: [.78],
  stokpaardje: [.75, .4], verfkwast: [.8], vergrootglas: [.85, .25], kleurpotlood: [.7], sleutel: [.12, .25], opwindsleutel: [.5, .15], trompetje: [.5, .3], toeter: [.45, .3], tekenrol: [.6], inpakrol: [.6, .35],
}
const HANGT = ['lantaarn', 'lampion', 'kerstbal', 'kastanjemand', 'wortelmandje', 'mandarijnenzak', 'pepernotenzak', 'pepernotenzakje', 'pakjeszak', 'pakjestas', 'knikkerzak', 'zakhorloge', 'lichtpotje', 'weegschaaltje']
/** Klein in het echt, dus ook kleiner in de hand. */
const KLEIN = ['chocomelk', 'kleurpotlood', 'kerstbal', 'zakhorloge', 'sneeuwvlokje', 'sneeuwbal', 'stoepkrijt', 'pepernotenzakje', 'zaadzakje', 'opwindsleutel', 'sleutel', 'snoeppotje', 'toeter', 'schuifpuzzeltje', 'draadhaspel']
const GROOT = ['bezem', 'paraplu', 'hooivork', 'stokpaardje', 'wuifvlag', 'rodevlag', 'pakjestapel', 'sterrenstok', 'molentje', 'knuffel', 'sprankelstokje']

export function spulVan(id: string): { cape: KleedStuk } | { ding: KleedStuk } | undefined {
  const m = maat('extra', id)
  if (!m) return undefined
  const [, , b, h] = m, blad: KleedBlad = `kleed-extra-${id}`
  if (id === 'mantelhelft') return { cape: [blad, 0, 0, b, h, b / 2, h * .06, 4.9] }
  const [y, x = .5] = STEEL[id] ?? (HANGT.includes(id) ? [.06] : [.9])
  return { ding: [blad, 0, 0, b, h, b * x, h * y, KLEIN.includes(id) ? 2.6 : GROOT.includes(id) ? 4.6 : 3.3] }
}

/** Een robot, katje, ridder, astronaut of draakje: het figuurtje met een eigen kop, buik, rug en vaste kleuren. */
export interface SoortVerf { hoed: Hoed; opdruk: Kleed; cape?: KleedStuk; huid?: string; shirt: string; broek: string; schoen: string }
const KLEUREN: Record<string, { huid?: string; shirt: string; broek: string; schoen: string; rug?: [hoogte: number, schaal: number, opzij?: number] }> = {
  robot: { huid: '#F0D6AE', shirt: '#E8641E', broek: '#4A63B8', schoen: '#E8641E' },
  kat: { huid: '#E59A42', shirt: '#E59A42', broek: '#E59A42', schoen: '#F3D3A0', rug: [-.3, 4.4, .12] },
  ridder: { shirt: '#AEB9C8', broek: '#8E9AAC', schoen: '#6B4A2A', rug: [.06, 4.9] },
  astronaut: { shirt: '#F1EEE6', broek: '#F1EEE6', schoen: '#F2C230', rug: [.06, 4.6] },
  draak: { huid: '#45A862', shirt: '#45A862', broek: '#45A862', schoen: '#2F8A4C', rug: [.1, 6.6] },
}
/** Iets kleiner vanaf de kin, zodat het gezicht er mooi in zit. */
const kleiner = ([x, y, b, h]: Kleed['vak']): Kleed['vak'] => [100 + (x - 100) * .88, 110 + (y - 110) * .86, b * .88, h * .86]
export function soortVan(soort: string, kant: 'voor' | 'schuin'): SoortVerf | undefined {
  if (!Object.hasOwn(KLEUREN, soort)) return undefined
  const { rug, ...kleuren } = KLEUREN[soort], zij = kant === 'schuin' ? maat('rugzij', soort) : undefined, m = zij ?? maat('rug', soort), x = rug?.[2] ?? .5
  return {
    ...kleuren, hoed: { blad: `kleed-kop-${soort}`, vak: kleiner(maat('kop', soort)!) }, opdruk: { blad: `kleed-buik-${soort}`, vak: maat('buik', soort)! },
    cape: rug && m && [`kleed-${zij ? 'rugzij' : 'rug'}-${soort}`, 0, 0, m[2], m[3], m[2] * (zij ? 1 - x : x), m[3] * rug[0], rug[1]],
  }
}
