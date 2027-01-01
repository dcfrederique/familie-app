// Het geschilderde blokjesmannetje recht van voren (kleerkast, rondjes, winkel). Zelfde stukken en id's als blokfiguur.ts,
// maar op eigen bladen in src/assets/figuurtje/. Maten in punten van het grote blad (2048 × 1536), de bladen zijn op 5/8 bewaard.
// Een nieuw geschilderd stuk krijgt een rij in blokfiguur.ts (schuin) en hier (van voren); blokvoor.test.ts houdt ze gelijk.
import { huidVerf, soortKleuren, type Hoofd, type Shirt, type ShirtBasis } from './blokfiguur.ts'
import { haarKleuren, kledingKleuren, type Figuurtje } from './figuurtje.ts'
import { kledingmaten } from './kledingmaten.ts'
import { hoedVan, opdrukVan, soortVan, spulVan, type Hoed, type Kleed, type KleedBlad } from './kleren.ts'

export type VoorBlad = 'blok' | 'delen2' | 'blokvoor' | 'hoofden2voor' | 'truien2voor' | 'delen2voor' | KleedBlad
/** [blad, x, y, breed, hoog, draaipunt x, draaipunt y, schaal] */
export type VoorStuk = [blad: VoorBlad, x: number, y: number, breed: number, hoog: number, px: number, py: number, schaal: number]
type Vak = [x: number, y: number, breed: number, hoog: number]
export type VoorHoofd = Omit<Hoofd, 'stuk'> & { stuk: VoorStuk }
export type VoorShirt = Omit<Shirt, 'stuk'> & { stuk: VoorStuk }
/** `effen`: alles op het stuk is stof; anders is het geel blote huid. */
export interface VoorBroek { benen: VoorStuk; slab?: VoorStuk; effen?: boolean }

export const voorDelen = {
  mouw: ['blokvoor', 706, 1190, 141, 210, 776, 1228, 1.08], hand: ['blokvoor', 904, 1304, 144, 160, 976, 1164, 1.08],
} satisfies Record<string, VoorStuk>

const kop1 = (x: number, y: number, b: number, h: number, nx: number, ny: number): VoorStuk => ['blokvoor', x, y, b, h, nx, ny, 1.68]
const kop2 = (x: number, y: number, b: number, h: number, nx: number, ny: number): VoorStuk => ['hoofden2voor', x, y, b, h, nx, ny, 1.45]
const metHoed = (stuk: VoorStuk, ...haar: Vak[]): VoorHoofd => ({ stuk, haar, bruin: true })

const haren: Record<string, VoorHoofd> = {
  kort: { stuk: kop1(130, 15, 333, 362, 296, 369), haar: 'alles' }, lang: { stuk: kop1(592, 27, 360, 349, 774, 369), haar: 'alles' },
  knot: { stuk: kop1(1095, 20, 357, 357, 1274, 370), haar: 'alles', roodBlijft: true }, krullen: { stuk: kop1(1593, 14, 355, 363, 1768, 369), haar: 'alles' },
  stekels: { stuk: kop2(77, 28, 410, 451, 283, 471), haar: 'alles' }, pony: { stuk: kop2(565, 59, 408, 420, 771, 471), haar: 'alles' },
  staartjes: { stuk: kop2(1036, 59, 476, 421, 1277, 471), haar: 'alles', roodBlijft: true },
  // een kaal hoofd is er alleen schuin; van voren valt dat nauwelijks op
  geen: { stuk: ['blok', 114, 48, 424, 462, 330, 500, 1.16] },
}
const hoeden: Record<string, VoorHoofd> = {
  pet: metHoed(kop1(120, 392, 351, 382, 296, 767), [120, 585, 80, 130], [395, 585, 80, 130]), dino: { stuk: kop1(592, 391, 363, 388, 775, 766) },
  kroon: metHoed(kop1(1092, 391, 370, 383, 1275, 767), [1100, 596, 350, 130]), helm: { stuk: kop1(1578, 407, 379, 367, 1767, 767) },
  muts: metHoed(kop2(1568, 11, 401, 468, 1768, 472), [1568, 262, 401, 150]), konijn: metHoed(kop2(105, 483, 351, 498, 283, 973), [105, 700, 351, 150]),
  heksenhoed: metHoed(kop2(529, 482, 465, 499, 769, 973), [529, 700, 465, 150]), kerstmuts: metHoed(kop2(1012, 507, 468, 474, 1284, 973), [1110, 690, 370, 160]),
  piratenhoed: metHoed(kop2(1534, 531, 460, 450, 1767, 973), [1598, 706, 50, 130], [1884, 706, 56, 130]),
  koptelefoon: metHoed(kop2(43, 1017, 475, 467, 283, 1476), [150, 1050, 270, 190]),
  bouwhelm: metHoed(kop2(558, 1002, 422, 482, 772, 1476), [600, 1215, 62, 125], [882, 1215, 60, 125]),
  uilenmuts: metHoed(kop2(1058, 1001, 431, 483, 1279, 1476), [1110, 1236, 46, 110], [1392, 1236, 52, 110]), robothelm: { stuk: kop2(1550, 983, 440, 501, 1768, 1476) },
}

const shirt1 = (x: number, y: number, b: number, h: number, basis: ShirtBasis): VoorShirt => ({ stuk: ['blokvoor', x, y, b, h, x + b / 2, y + h - 6, 1], basis })
const shirt2 = (x: number, y: number, b: number, h: number, basis: ShirtBasis, meer: Partial<VoorShirt> = {}): VoorShirt => ({ stuk: ['truien2voor', x, y, b, h, x + b / 2, y + h - 6, .86], basis, ...meer })
const shirts: Record<string, VoorShirt> = {
  tshirt: { stuk: ['blokvoor', 109, 1209, 360, 294, 289, 1497, 1], basis: 'blauw' }, dino: shirt1(110, 799, 358, 355, 'oranje'), ster: shirt1(1580, 798, 376, 356, 'rood'),
  nummer8: shirt2(67, 49, 417, 418, 'rood', { witteOpdruk: true }), regenjas: shirt2(566, 50, 415, 418, 'turkoois'),
  streep: shirt2(1066, 50, 418, 417, 'blauw', { witteOpdruk: true }), bliksem: shirt2(1562, 49, 422, 419, 'paars'),
  kerstboom: shirt2(63, 540, 424, 424, 'groen', { blijf: [[281, 660], [318, 700], [304, 736], [356, 846], [330, 868], [296, 868], [294, 896], [262, 896], [260, 868], [215, 862], [205, 846], [254, 736], [240, 700]] }),
  sneeuwvlok: shirt2(560, 540, 427, 425, 'blauw', { witteOpdruk: true }), pompoen: shirt2(1057, 541, 426, 423, 'blauw'), robotshirt: shirt2(1557, 541, 431, 423, 'grijs'),
  werkvest: shirt2(60, 1032, 430, 448, 'blauw'), pyjama: shirt2(557, 1032, 434, 448, 'paars', { witteOpdruk: true }),
  rendiertrui: shirt2(1050, 1032, 438, 448, 'bruin', { blijf: [[1152, 1140], [1200, 1136], [1274, 1180], [1350, 1136], [1396, 1140], [1400, 1190], [1380, 1220], [1404, 1240], [1370, 1280], [1360, 1340], [1310, 1388], [1240, 1388], [1190, 1340], [1180, 1280], [1144, 1240], [1170, 1220], [1148, 1190]] }),
  glinsterjas: shirt2(1548, 1032, 447, 448, 'glitter'),
}
const langeBenen: VoorStuk = ['blokvoor', 1129, 1205, 292, 305, 1275, 1215, 1.15]
const broeken: Record<string, VoorBroek> = {
  lang: { benen: langeBenen, effen: true }, short: { benen: ['delen2voor', 107, 71, 369, 391, 291, 83, .9] }, rok: { benen: ['delen2voor', 559, 73, 451, 389, 784, 85, .9] },
  salopette: { benen: langeBenen, effen: true, slab: ['delen2voor', 1108, 75, 358, 360, 1287, 429, 1] },
}
const schoenen: Record<string, VoorStuk> = {
  sport: ['blokvoor', 1580, 1323, 380, 153, 1770, 1470, .95], laarzen: ['delen2voor', 60, 601, 452, 320, 285, 915, .85], bloot: ['delen2voor', 572, 643, 428, 246, 786, 883, .85],
}
const gezichten: Record<string, VoorStuk> = {
  lach: ['blok', 670, 121, 312, 268, 823, 262, .87], groot: ['blok', 1088, 118, 332, 314, 1250, 262, .87], verbaasd: ['delen2', 110, 50, 332, 296, 268, 193, .89],
  knipoog: ['delen2', 588, 50, 352, 290, 752, 194, .87], tong: ['delen2', 1090, 50, 372, 330, 1267, 194, .81], stoer: ['delen2', 1605, 70, 368, 254, 1780, 191, .84],
}
const extras: Record<string, { bril?: VoorStuk; cape?: VoorStuk; ding?: VoorStuk }> = {
  bril: { bril: ['delen2voor', 1536, 160, 467, 214, 1758, 280, .665] }, cape: { cape: ['delen2voor', 1046, 538, 487, 407, 1287, 560, 1.2] },
  toverstaf: { ding: ['delen2voor', 1667, 521, 223, 425, 1778, 850, .8] }, voetbal: { ding: ['delen2voor', 106, 1071, 351, 362, 281, 1120, .62] },
  verrekijker: { ding: ['delen2voor', 1046, 1077, 471, 345, 1281, 1130, .5] },
  knuffelbeer: { ding: ['delen2voor', 579, 1010, 384, 464, 640, 1290, .6] }, zaklamp: { ding: ['delen2voor', 1635, 1012, 258, 461, 1763, 1310, .62] },
}

/** Welk stuk van welke categorie van voren geschilderd is, voor de test die blokfiguur.ts en dit bestand gelijk houdt. */
export const voorStukken = { haar: haren, hoofd: hoeden, shirt: shirts, broek: broeken, schoenen, gezicht: gezichten, extra: extras }

export interface VoorUiterlijk {
  hoofd: VoorHoofd; shirt: VoorShirt; broek: VoorBroek; schoen: VoorStuk; gezicht: VoorStuk; bril?: VoorStuk; cape?: VoorStuk; ding?: VoorStuk
  hoed?: Hoed; opdruk?: Kleed
  huid: string; haarKleur: string; shirtKleur: string; broekKleur: string; schoenKleur: string; blootsvoets: boolean
}
/** De stukken van voren voor dit kind; wat nog niet geschilderd is krijgt dezelfde vervanger als in blokfiguur.ts. */
export function voorUiterlijk(f: Figuurtje): VoorUiterlijk {
  const ander = soortVan(f.soort, 'voor')
  if (ander) {
    const u = voorUiterlijk({ ...f, soort: 'kind', haar: 'geen', hoofd: 'geen', shirt: 'tshirt', broek: 'lang', schoenen: 'sport', gezicht: 'lach' })
    return { ...u, ...soortKleuren(ander, u), hoed: ander.hoed, opdruk: ander.opdruk, cape: u.cape ?? ander.cape }
  }
  return {
    hoofd: hoeden[f.hoofd] ?? haren[f.haar] ?? haren.kort, shirt: shirts[f.shirt] ?? shirts.tshirt, broek: broeken[f.broek] ?? broeken.lang,
    schoen: schoenen[f.schoenen] ?? schoenen.sport, gezicht: gezichten[f.gezicht] ?? gezichten.lach, ...(extras[f.extra] ?? spulVan(f.extra)),
    hoed: hoeden[f.hoofd] ? undefined : hoedVan(f.hoofd), opdruk: shirts[f.shirt] ? undefined : opdrukVan(f.shirt),
    ...voorKleuren(f),
  }
}

const kleur = (palet: Record<string, string>, k: string, anders: string) => palet[k] ?? anders
const voorKleuren = (f: Figuurtje) => ({
  huid: huidVerf(f.huid), haarKleur: kleur(haarKleuren, f.haarKleur, haarKleuren.bruin),
  shirtKleur: kleur(kledingKleuren, f.shirtKleur, kledingKleuren.blauw), broekKleur: kleur(kledingKleuren, f.broekKleur, kledingKleuren.jeans),
  schoenKleur: kleur(kledingKleuren, f.schoenKleur, kledingKleuren.wit), blootsvoets: f.schoenen === 'bloot',
})

/** Alleen de bladen die dit figuurtje nodig heeft. */
export function voorBladen(f: Figuurtje): VoorBlad[] {
  const u = voorUiterlijk(f)
  return [...new Set([...[u.hoed, u.opdruk].flatMap((k) => (k ? [k.blad] : [])), ...[...Object.values(voorDelen), u.hoofd.stuk, u.shirt.stuk, u.broek.benen, u.broek.slab, u.schoen, u.gezicht, u.bril, u.cape, u.ding].flatMap((s) => (s ? [s[0] as VoorBlad] : []))])]
}

/** Is dit stuk van de kleerkast al geschilderd? Zo niet, dan ligt het niet te koop en draagt het figuurtje iets anders. */
export function isGeschilderd(categorie: string, id: string): boolean {
  if (categorie === 'soort') return id === 'kind' || !!soortVan(id, 'voor')
  if (id === 'geen' || !(categorie in voorStukken)) return true
  return id in voorStukken[categorie as keyof typeof voorStukken] || Object.hasOwn(kledingmaten, `${categorie}-${id}`)
}
