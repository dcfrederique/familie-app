// Het geschilderde blokjesmannetje: welk stuk van de kleerkast (figuurtje.ts) op welk blad getekend staat.
// Maten in punten van het grote blad (2048 × 1536); de bladen in src/assets/springland/ zijn op 5/8 bewaard.
// Een nieuw geschilderd stuk toevoegen = hier een rij; wat er nog niet is, krijgt vanzelf de beste vervanger.
import { haarKleuren, huidKleuren, kledingKleuren, type Figuurtje } from './figuurtje.ts'
import { hoedVan, opdrukVan, soortVan, spulVan, type Hoed, type Kleed, type KleedBlad, type SoortVerf } from './kleren.ts'

export type BlokBlad = 'blok' | 'blokhoofden' | 'hoofden2' | 'truien2' | 'delen2' | 'handen' | KleedBlad
/** [blad, x, y, breed, hoog, draaipunt x, draaipunt y, schaal] */
export type BlokStuk = [blad: BlokBlad, x: number, y: number, breed: number, hoog: number, px: number, py: number, schaal: number]
type Vak = [x: number, y: number, breed: number, hoog: number]

export const blokDelen = {
  gewoon: ['blok', 670, 121, 312, 268, 823, 262, .87], blij: ['blok', 1088, 118, 332, 314, 1250, 262, .87], slaap: ['blok', 1555, 122, 340, 272, 1727, 262, .87],
  verbaasd: ['delen2', 110, 50, 332, 296, 268, 193, .89], schater: ['delen2', 92, 428, 372, 306, 264, 554, .8],
  heup: ['blok', 1502, 564, 426, 409, 1705, 745, .6], bovenarm: ['blok', 729, 536, 209, 417, 833, 600, .54],
  mouw: ['blok', 1113, 533, 201, 280, 1210, 595, .56], hand: ['blok', 1600, 984, 208, 216, 1698, 811, .56],
  // de onderarm met een vuist die vastgrijpt; ligt plat op het blad, met de hand naar rechts
  greep: ['delen2', 539, 1227, 459, 224, 600, 1340, .68],
  dij: ['blok', 186, 1025, 285, 463, 328, 1100, .55], scheen: ['blok', 813, 1025, 251, 462, 940, 1095, .5], schoen: ['blok', 1357, 1201, 454, 251, 1540, 1185, .58],
} satisfies Record<string, BlokStuk>
export type BlokDeel = keyof typeof blokDelen

/** Een hoofd is één stuk met het haar of de hoed erbij; het gezicht ligt er los op. */
export interface Hoofd {
  stuk: BlokStuk
  /** Wat de haarkleur krijgt: alles behalve de huid, of alleen deze vakken (haar dat onder een hoed uitkomt). */
  haar?: 'alles' | Vak[]
  /** In die vakken alleen het bruin verven; de hoed zelf houdt zijn kleuren. */
  bruin?: boolean
  /** Linten en strikjes: rood blijft rood. */
  roodBlijft?: boolean
}
const hoofd = (x: number, y: number, b: number, h: number, nx: number, ny: number): BlokStuk => ['blokhoofden', x, y, b, h, nx, ny, 1.26]

const hoofd2 = (x: number, y: number, b: number, h: number, nx: number, ny: number): BlokStuk => ['hoofden2', x, y, b, h, nx, ny, 1.27]
const metHoed = (stuk: BlokStuk, ...haar: Vak[]): Hoofd => ({ stuk, haar, bruin: true })

const kaal: Hoofd = { stuk: ['blok', 114, 48, 424, 462, 330, 500, .92] }
const haren: Record<string, Hoofd> = {
  kort: { stuk: hoofd(73, 22, 402, 457, 282, 471), haar: 'alles' },
  lang: { stuk: hoofd(559, 35, 426, 442, 793, 469), haar: 'alles' },
  knot: { stuk: hoofd(1069, 34, 419, 443, 1286, 470), haar: 'alles', roodBlijft: true },
  krullen: { stuk: hoofd(1570, 19, 413, 459, 1789, 470), haar: 'alles' },
  stekels: { stuk: hoofd2(78, 20, 393, 460, 285, 471), haar: 'alles' },
  pony: { stuk: hoofd2(576, 51, 408, 428, 792, 471), haar: 'alles' },
  staartjes: { stuk: hoofd2(1041, 46, 478, 436, 1286, 471), haar: 'alles', roodBlijft: true },
  geen: kaal,
}
const hoeden: Record<string, Hoofd> = {
  pet: { stuk: hoofd(65, 518, 421, 460, 282, 970), haar: [[65, 728, 120, 180]] },
  dino: { stuk: hoofd(560, 496, 437, 483, 800, 970) },
  kroon: { stuk: hoofd(1060, 506, 421, 473, 1283, 971), haar: [[1090, 716, 390, 150]] },
  helm: { stuk: hoofd(1579, 539, 405, 440, 1792, 971) },
  muts: metHoed(hoofd2(1587, 2, 390, 478, 1790, 472), [1587, 260, 390, 160]),
  konijn: metHoed(hoofd2(112, 476, 366, 505, 285, 972), [112, 680, 366, 150]),
  heksenhoed: metHoed(hoofd2(544, 476, 469, 505, 798, 973), [600, 690, 400, 170]),
  kerstmuts: metHoed(hoofd2(1018, 507, 475, 474, 1306, 972), [1130, 670, 360, 170]),
  piratenhoed: metHoed(hoofd2(1545, 527, 470, 455, 1793, 973), [1625, 715, 110, 120], [1905, 700, 70, 100]),
  koptelefoon: metHoed(hoofd2(59, 1018, 481, 467, 301, 1476), [140, 1060, 330, 260]),
  bouwhelm: metHoed(hoofd2(586, 1004, 420, 480, 804, 1475), [610, 1235, 110, 130], [940, 1200, 60, 110]),
  uilenmuts: metHoed(hoofd2(1080, 993, 416, 492, 1295, 1476), [1100, 1285, 105, 100]),
  robothelm: { stuk: hoofd2(1581, 985, 419, 500, 1796, 1476) },
}
export type ShirtBasis = 'blauw' | 'oranje' | 'rood' | 'turkoois' | 'paars' | 'groen' | 'grijs' | 'bruin' | 'glitter'
/** Shirts: `basis` is de geschilderde kleur die het kind zelf kiest; de rest (dino, ster) blijft zoals ze is. */
export interface Shirt {
  stuk: BlokStuk; basis: ShirtBasis
  /** Tekening in dezelfde kleur als de trui: de punten binnen deze veelhoek blijven zoals ze zijn. */
  blijf?: [x: number, y: number][]
  /** De opdruk is wit: op een wit shirt wordt hij donker. */
  witteOpdruk?: boolean
}
const shirt = (x: number, y: number, b: number, h: number): BlokStuk => ['blokhoofden', x, y, b, h, x + b / 2, y + h - 6, .86]
const shirt2 = (x: number, y: number, b: number, h: number, px: number, py: number): BlokStuk => ['truien2', x, y, b, h, px, py, .8]
const effen: Shirt = { stuk: ['blok', 94, 536, 498, 438, 345, 966, .72], basis: 'blauw' }
const shirts: Record<string, Shirt> = {
  tshirt: effen, dino: { stuk: shirt(64, 1052, 416, 447), basis: 'oranje' }, ster: { stuk: shirt(1569, 1052, 420, 448), basis: 'rood' },
  nummer8: { stuk: shirt2(73, 28, 445, 454, 295, 476), basis: 'rood', witteOpdruk: true },
  regenjas: { stuk: shirt2(567, 28, 441, 455, 787, 477), basis: 'turkoois' },
  streep: { stuk: shirt2(1058, 28, 433, 455, 1274, 477), basis: 'blauw', witteOpdruk: true },
  bliksem: { stuk: shirt2(1540, 28, 440, 455, 1760, 477), basis: 'paars' },
  kerstboom: { stuk: shirt2(73, 510, 450, 463, 298, 967), basis: 'groen', blijf: [[353, 630], [392, 672], [380, 706], [440, 846], [400, 868], [372, 868], [370, 896], [330, 896], [326, 868], [262, 850], [322, 704], [312, 672]] },
  sneeuwvlok: { stuk: shirt2(565, 510, 444, 463, 787, 967), basis: 'blauw', witteOpdruk: true },
  pompoen: { stuk: shirt2(1052, 510, 445, 463, 1274, 967), basis: 'blauw' },
  robotshirt: { stuk: shirt2(1539, 510, 451, 463, 1764, 967), basis: 'grijs' },
  werkvest: { stuk: shirt2(66, 999, 454, 479, 293, 1472), basis: 'blauw' },
  pyjama: { stuk: shirt2(561, 999, 448, 477, 785, 1470), basis: 'paars', witteOpdruk: true },
  rendiertrui: { stuk: shirt2(1043, 999, 458, 478, 1272, 1471), basis: 'bruin', blijf: [[1166, 1118], [1228, 1130], [1280, 1160], [1330, 1130], [1400, 1112], [1426, 1160], [1400, 1200], [1404, 1240], [1376, 1262], [1378, 1300], [1350, 1346], [1290, 1364], [1230, 1346], [1196, 1300], [1192, 1262], [1160, 1240], [1164, 1200], [1150, 1160]] },
  glinsterjas: { stuk: shirt2(1537, 999, 461, 478, 1767, 1471), basis: 'glitter' },
}
export interface Broek { heup?: BlokStuk; dij?: BlokStuk; scheen?: BlokStuk; slab?: BlokStuk }
const bloteScheen: BlokStuk = ['delen2', 1181, 400, 191, 354, 1277, 470, .69]
const broeken: Record<string, Broek> = {
  lang: {},
  short: { dij: ['delen2', 660, 400, 221, 354, 770, 457, .72], scheen: bloteScheen },
  rok: { heup: ['delen2', 557, 804, 422, 303, 768, 905, .84], dij: ['delen2', 1181, 400, 191, 354, 1277, 470, .74], scheen: bloteScheen },
  salopette: { slab: ['delen2', 1095, 789, 372, 338, 1281, 1121, .93] },
}
const schoenen: Record<string, BlokStuk> = {
  sport: blokDelen.schoen, laarzen: ['delen2', 1605, 421, 375, 321, 1730, 525, .7], bloot: ['delen2', 74, 857, 378, 221, 189, 841, .66],
}
/** Het gezicht van het kind als er niets gebeurt; bij springen, vallen en zweven komen er andere. */
const gezichten: Record<string, BlokStuk> = {
  lach: blokDelen.gewoon, groot: blokDelen.blij, verbaasd: blokDelen.verbaasd,
  knipoog: ['delen2', 588, 50, 352, 290, 752, 194, .87], tong: ['delen2', 1090, 50, 372, 330, 1267, 194, .81], stoer: ['delen2', 1605, 70, 368, 254, 1780, 191, .84],
}
type Extra = { bril: BlokStuk } | { cape: BlokStuk } | { ding: BlokStuk }
const extras: Record<string, Extra> = {
  bril: { bril: ['delen2', 1558, 851, 464, 218, 1814, 977, .64] }, cape: { cape: ['delen2', 51, 1155, 412, 364, 276, 1180, 1.22] },
  toverstaf: { ding: ['handen', 0, 0, 232, 432, 114, 330, .8] }, voetbal: { ding: ['handen', 232, 0, 360, 376, 409, 56, .62] },
  knuffelbeer: { ding: ['handen', 592, 0, 392, 464, 656, 282, .6] }, zaklamp: { ding: ['handen', 984, 0, 264, 464, 1115, 302, .62] },
}

/** Alles wat het tekenwerk nodig heeft om het figuurtje van dit kind te schilderen. */
export interface BlokUiterlijk {
  hoofd: Hoofd; shirt: Shirt; broek: Broek; schoen: BlokStuk; gezicht: BlokStuk
  /** Zelfgeschilderde hoed op het eigen haar en opdruk op een effen shirt (kleren.ts). */
  hoed?: Hoed; opdruk?: Kleed
  bril?: BlokStuk; cape?: BlokStuk
  /** Wat het kind in zijn hand houdt. */
  ding?: BlokStuk
  huid: string; haarKleur: string; shirtKleur: string; broekKleur: string; schoenKleur: string
  blootsvoets: boolean
  /** Gekozen stukken die nog niet geschilderd zijn, als 'hoofd:heksenhoed'. */
  ontbreekt: string[]
}
/** Op het geschilderde figuurtje oogt de lichtste huid snel wit; daar krijgt ze een warmere verf. */
export const huidVerf = (huid: string) => (huid === 'licht' ? '#F2C7A6' : kleur(huidKleuren, huid, huidKleuren.licht))
const kleur = (palet: Record<string, string>, k: string, anders: string) => palet[k] ?? anders

export function blokUiterlijk(f: Figuurtje): BlokUiterlijk {
  const ander = soortVan(f.soort, 'schuin')
  if (ander) {
    // de kop gaat over een kaal hoofd; een cape van het kind zelf komt in de plaats van de staart of vleugels
    const u = blokUiterlijk({ ...f, soort: 'kind', haar: 'geen', hoofd: 'geen', shirt: 'tshirt', broek: 'lang', schoenen: 'sport', gezicht: 'lach' })
    return { ...u, ...soortKleuren(ander, u), hoed: ander.hoed, opdruk: ander.opdruk, cape: u.cape ?? ander.cape }
  }
  const ontbreekt: string[] = []
  const mist = (soort: string, id: string) => { ontbreekt.push(`${soort}:${id}`) }
  if (f.soort !== 'kind') mist('soort', f.soort)
  let kop = f.hoofd === 'geen' ? undefined : hoeden[f.hoofd]
  const hoed = kop ? undefined : hoedVan(f.hoofd), opdruk = shirts[f.shirt] ? undefined : opdrukVan(f.shirt), spul = extras[f.extra] ?? spulVan(f.extra)
  if (f.hoofd !== 'geen' && !kop && !hoed) mist('hoofd', f.hoofd)
  if (!kop) {
    if (!haren[f.haar]) mist('haar', f.haar)
    kop = haren[f.haar] ?? haren.kort
  }
  if (!shirts[f.shirt] && !opdruk) mist('shirt', f.shirt)
  if (!broeken[f.broek]) mist('broek', f.broek)
  if (!schoenen[f.schoenen]) mist('schoenen', f.schoenen)
  if (!gezichten[f.gezicht]) mist('gezicht', f.gezicht)
  if (f.extra !== 'geen' && !spul) mist('extra', f.extra)
  return {
    hoofd: kop, shirt: shirts[f.shirt] ?? effen, broek: broeken[f.broek] ?? broeken.lang, schoen: schoenen[f.schoenen] ?? schoenen.sport,
    gezicht: gezichten[f.gezicht] ?? gezichten.lach, ...spul, hoed, opdruk, ontbreekt,
    huid: huidVerf(f.huid), haarKleur: kleur(haarKleuren, f.haarKleur, haarKleuren.bruin),
    shirtKleur: kleur(kledingKleuren, f.shirtKleur, kledingKleuren.blauw), broekKleur: kleur(kledingKleuren, f.broekKleur, kledingKleuren.jeans),
    schoenKleur: kleur(kledingKleuren, f.schoenKleur, kledingKleuren.wit), blootsvoets: f.schoenen === 'bloot',
  }
}

/** Een andere soort heeft vaste kleuren; zonder eigen vel (ridder, astronaut) houdt het kind zijn huid. */
export const soortKleuren = (s: SoortVerf, u: { huid: string }) => ({ huid: s.huid ?? u.huid, shirtKleur: s.shirt, broekKleur: s.broek, schoenKleur: s.schoen })

/** Alleen de bladen die dit kind nodig heeft, zodat een tablet niet alles hoeft te laden. */
export function blokBladen(f: Figuurtje): BlokBlad[] {
  const u = blokUiterlijk(f), stukken = [...Object.values(blokDelen), u.hoofd.stuk, u.shirt.stuk, u.schoen, u.gezicht, u.bril, u.cape, u.ding, ...Object.values(u.broek) as BlokStuk[]]
  return [...new Set([...stukken.flatMap((s) => (s ? [s[0] as BlokBlad] : [])), ...[u.hoed, u.opdruk].flatMap((k) => (k ? [k.blad] : []))])]
}
