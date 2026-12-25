// Het geschilderde blokjesmannetje: welk stuk van de kleerkast (figuurtje.ts) op welk blad getekend staat.
// Maten in punten van het grote blad (2048 × 1536); de bladen in src/assets/springland/ zijn op 5/8 bewaard.
// Een nieuw geschilderd stuk toevoegen = hier een rij; wat er nog niet is, krijgt vanzelf de beste vervanger.
import { haarKleuren, huidKleuren, kledingKleuren, type Figuurtje } from './figuurtje.ts'

export type BlokBlad = 'blok' | 'blokhoofden'
/** [blad, x, y, breed, hoog, draaipunt x, draaipunt y, schaal] */
export type BlokStuk = [blad: BlokBlad, x: number, y: number, breed: number, hoog: number, px: number, py: number, schaal: number]
type Vak = [x: number, y: number, breed: number, hoog: number]

export const blokDelen = {
  gewoon: ['blok', 670, 121, 312, 268, 823, 262, .87], blij: ['blok', 1088, 118, 332, 314, 1250, 262, .87], slaap: ['blok', 1555, 122, 340, 272, 1727, 262, .87],
  heup: ['blok', 1502, 564, 426, 409, 1705, 745, .6], bovenarm: ['blok', 729, 536, 209, 417, 833, 600, .54],
  mouw: ['blok', 1113, 533, 201, 280, 1210, 595, .56], hand: ['blok', 1113, 800, 201, 189, 1210, 595, .56],
  dij: ['blok', 186, 1025, 285, 463, 328, 1100, .55], scheen: ['blok', 813, 1025, 251, 462, 940, 1095, .5], schoen: ['blok', 1357, 1201, 454, 251, 1540, 1185, .58],
} satisfies Record<string, BlokStuk>
export type BlokDeel = keyof typeof blokDelen

/** Een hoofd is één stuk met het haar of de hoed erbij; het gezicht ligt er los op. */
interface Hoofd {
  stuk: BlokStuk
  /** Wat de haarkleur krijgt: alles behalve de huid, of alleen deze vakken (haar dat onder een hoed uitkomt). */
  haar?: 'alles' | Vak[]
  /** Linten en strikjes: rood blijft rood. */
  roodBlijft?: boolean
}
const hoofd = (x: number, y: number, b: number, h: number, nx: number, ny: number): BlokStuk => ['blokhoofden', x, y, b, h, nx, ny, 1.26]

const kaal: Hoofd = { stuk: ['blok', 114, 48, 424, 462, 330, 500, .92] }
const haren: Record<string, Hoofd> = {
  kort: { stuk: hoofd(73, 22, 402, 457, 282, 471), haar: 'alles' },
  lang: { stuk: hoofd(559, 35, 426, 442, 793, 469), haar: 'alles' },
  knot: { stuk: hoofd(1069, 34, 419, 443, 1286, 470), haar: 'alles', roodBlijft: true },
  krullen: { stuk: hoofd(1570, 19, 413, 459, 1789, 470), haar: 'alles' },
  geen: kaal,
}
const hoeden: Record<string, Hoofd> = {
  pet: { stuk: hoofd(65, 518, 421, 460, 282, 970), haar: [[65, 728, 120, 180]] },
  dino: { stuk: hoofd(560, 496, 437, 483, 800, 970) },
  kroon: { stuk: hoofd(1060, 506, 421, 473, 1283, 971), haar: [[1090, 716, 390, 150]] },
  helm: { stuk: hoofd(1579, 539, 405, 440, 1792, 971) },
}
/** Shirts: `basis` is de geschilderde kleur die het kind zelf kiest; de rest (dino, ster) blijft zoals ze is. */
interface Shirt { stuk: BlokStuk; basis: 'blauw' | 'oranje' | 'rood' }
const shirt = (x: number, y: number, b: number, h: number): BlokStuk => ['blokhoofden', x, y, b, h, x + b / 2, y + h - 6, .86]
const effen: Shirt = { stuk: ['blok', 94, 536, 498, 438, 345, 966, .72], basis: 'blauw' }
const shirts: Record<string, Shirt> = {
  tshirt: effen, dino: { stuk: shirt(64, 1052, 416, 447), basis: 'oranje' }, ster: { stuk: shirt(1569, 1052, 420, 448), basis: 'rood' },
}
/** Beste vervanger zolang een kapsel nog niet geschilderd is. */
const lijktOp: Record<string, string> = { stekels: 'kort', pony: 'kort', staartjes: 'knot' }

/** Alles wat het tekenwerk nodig heeft om het figuurtje van dit kind te schilderen. */
export interface BlokUiterlijk {
  hoofd: Hoofd; shirt: Shirt
  huid: string; haarKleur: string; shirtKleur: string; broekKleur: string; schoenKleur: string
  korteBroek: boolean; blootsvoets: boolean
  /** Gekozen stukken die nog niet geschilderd zijn, als 'hoofd:heksenhoed'. */
  ontbreekt: string[]
}
const kleur = (palet: Record<string, string>, k: string, anders: string) => palet[k] ?? anders

export function blokUiterlijk(f: Figuurtje): BlokUiterlijk {
  const ontbreekt: string[] = []
  const mist = (soort: string, id: string) => { ontbreekt.push(`${soort}:${id}`) }
  if (f.soort !== 'kind') mist('soort', f.soort)
  let kop = f.hoofd === 'geen' ? undefined : hoeden[f.hoofd]
  if (f.hoofd !== 'geen' && !kop) mist('hoofd', f.hoofd)
  if (!kop) {
    if (!haren[f.haar]) mist('haar', f.haar)
    kop = haren[f.haar] ?? haren[lijktOp[f.haar]] ?? haren.kort
  }
  if (!shirts[f.shirt]) mist('shirt', f.shirt)
  if (f.extra !== 'geen') mist('extra', f.extra)
  return {
    hoofd: kop, shirt: shirts[f.shirt] ?? effen, ontbreekt,
    huid: kleur(huidKleuren, f.huid, huidKleuren.licht), haarKleur: kleur(haarKleuren, f.haarKleur, haarKleuren.bruin),
    shirtKleur: kleur(kledingKleuren, f.shirtKleur, kledingKleuren.blauw), broekKleur: kleur(kledingKleuren, f.broekKleur, kledingKleuren.jeans),
    schoenKleur: kleur(kledingKleuren, f.schoenKleur, kledingKleuren.wit), korteBroek: f.broek === 'short', blootsvoets: f.schoenen === 'bloot',
  }
}
