// De speelgoedkamers (docs/startscherm-kamer.md): welk stuk waar op de geschilderde bladen staat, hoe elke kamer eruitziet
// en welk licht bij welk uur hoort. Maten in punten van het grote blad (2048 × 1536); src/assets/kamers/ is op 5/8 bewaard.
export type Zaal = 'taken' | 'leren' | 'spelen' | 'eigen'
export type KamerBlad = 'taken' | 'trein' | 'leren' | 'knoppen' | 'prikbord' | 'dingen'
type Uitsnede = [blad: KamerBlad, x: number, y: number, breed: number, hoog: number]

export const kamerStukken = {
  tafel: ['taken', 37, 33, 606, 484], speelgoed: ['taken', 733, 0, 555, 532], huiswerk: ['taken', 1379, 96, 635, 391], boeken: ['taken', 66, 544, 564, 480],
  tanden: ['taken', 824, 546, 346, 475], plant: ['taken', 1377, 514, 616, 515], fiets: ['taken', 31, 1039, 621, 476], afwas: ['taken', 700, 1051, 626, 456], pyjama: ['taken', 1404, 1038, 569, 475],
  bed: ['dingen', 95, 8, 387, 380], hond: ['dingen', 545, 12, 440, 373], was: ['dingen', 1048, 8, 448, 373], schoenen: ['dingen', 1546, 47, 479, 329],
  ezel: ['dingen', 25, 384, 470, 427], spelkast: ['dingen', 549, 384, 437, 425], wekker: ['dingen', 1093, 392, 354, 420], huis: ['dingen', 1537, 390, 497, 419],
  verf: ['dingen', 39, 817, 462, 338], dagboek: ['dingen', 569, 819, 380, 352], wensen: ['dingen', 1027, 821, 467, 336], mand: ['dingen', 1537, 830, 482, 319],
  varken: ['dingen', 66, 1176, 405, 348], sleutel: ['dingen', 518, 1173, 435, 351], spiegel: ['dingen', 1022, 1148, 432, 375], bordEten: ['dingen', 1527, 1155, 496, 356],
  loco: ['trein', 126, 34, 1086, 677], wiel: ['trein', 1398, 248, 446, 464], wagon: ['trein', 50, 869, 1032, 370], stoom: ['trein', 1136, 852, 438, 332], rail: ['trein', 0, 1328, 2048, 179],
  telraam: ['leren', 1, 88, 512, 649], boek: ['leren', 503, 124, 554, 592], bord: ['leren', 1064, 85, 442, 651], podium: ['leren', 1515, 104, 530, 620],
  memory: ['leren', 1, 915, 486, 443], puzzel: ['leren', 504, 845, 505, 590], pot: ['leren', 1019, 835, 469, 600], kraam: ['leren', 1506, 843, 539, 584],
  plank: ['knoppen', 922, 26, 1104, 527], creme: ['knoppen', 658, 671, 634, 295], zandloper: ['knoppen', 463, 1034, 331, 461], brief: ['knoppen', 831, 1086, 450, 352],
  prikbord: ['prikbord', 59, 56, 1022, 595], blaadje: ['prikbord', 1139, 74, 436, 569], punaise: ['prikbord', 1688, 207, 244, 379],
  deurLeren: ['prikbord', 37, 719, 469, 766], deurSpelen: ['prikbord', 527, 717, 468, 769], deurEigen: ['prikbord', 1016, 717, 471, 768], goedgekeurd: ['prikbord', 1528, 824, 472, 471],
} satisfies Record<string, Uitsnede>
export type KamerStuk = keyof typeof kamerStukken

/** Welke tekening hoort bij het prentje dat een ouder voor een taak koos (sleutels van prentjes.tsx). */
const taakStukken: Record<string, KamerStuk | 'ster'> = {
  tafel: 'tafel', kamer: 'bed', huiswerk: 'huiswerk', vaatwasser: 'afwas', boek: 'boeken', tanden: 'tanden', speelgoed: 'speelgoed', plant: 'plant',
  fiets: 'fiets', pyjama: 'pyjama', ster: 'ster', hond: 'hond', was: 'was', schoenen: 'schoenen',
}
export const taakStuk = (prentje: string | null): KamerStuk | 'ster' => taakStukken[prentje ?? ''] ?? 'ster'

/** Elke kamer: de muur, gespiegeld of niet, de plaats van het raam [x, y, schaal] en de slinger. */
export const zalen: Record<Zaal, { wand: 'kamer' | 'taakkamer'; spiegel?: boolean; raam: [number, number, number]; slinger: 'klein' | 'groot'; naam: string; pad: string }> = {
  taken: { wand: 'taakkamer', raam: [284, 246, .56], slinger: 'klein', naam: 'Mijn taken', pad: '' },
  leren: { wand: 'kamer', raam: [798, 331, 1], slinger: 'groot', naam: 'Leren', pad: '/leren' },
  spelen: { wand: 'kamer', spiegel: true, raam: [802, 331, 1], slinger: 'groot', naam: 'Spelen', pad: '/kiezen' },
  eigen: { wand: 'taakkamer', spiegel: true, raam: [1316, 246, .56], slinger: 'klein', naam: 'Mijn kamer', pad: '/ik' },
}
/** Welke kamer hoort bij het laatste stuk van het adres (/kind/:id/…). */
export const zaalVanPad = (deel: string | undefined): Zaal => (deel === 'leren' ? 'leren' : deel === 'kiezen' ? 'spelen' : deel === 'ik' ? 'eigen' : 'taken')

/** De peertjes van de slinger per muur, in punten van de kamer (1600 × 900). */
export const peertjes: Record<'klein' | 'groot', [number, number][]> = {
  groot: [[167, 88], [324, 108], [413, 110], [545, 102], [632, 85], [726, 55], [877, 55], [967, 86], [1056, 103], [1198, 110], [1295, 108], [1430, 84]],
  klein: [[336, 84], [445, 108], [563, 127], [689, 132], [809, 136], [936, 132], [1057, 122], [1169, 119], [1280, 98], [1377, 80]],
}
/** Licht per uur: [uur, kamer, buiten, zonnestraal, sterkte van de straal, lampen, nacht]. */
export type Licht = [uur: number, kamer: number, buiten: number, straal: number, sterkte: number, lampen: number, nacht: number]
export const lichtPerUur: Licht[] = [
  [6, 0xb9a0c4, 0xc79bb8, 0xffb27a, .25, .35, .35], [8, 0xffe9cf, 0xffe3c8, 0xffcf8a, .5, 0, 0], [12, 0xffffff, 0xffffff, 0xfff0c4, .36, 0, 0], [16, 0xfff4e0, 0xfff2dc, 0xffe0a0, .4, 0, 0],
  [18.5, 0xf2b98f, 0xff9d6b, 0xff9a4e, .5, .3, 0], [20, 0x8a78ae, 0x6a5aa8, 0x8a7dff, .16, .8, .7], [22, 0x5f5a9a, 0x2f3a86, 0x7f9cff, .2, 1, 1],
]

/** Verdeelt n kaartjes over een vlak zodat ze zo groot mogelijk zijn; `breder` als er tekst naast het prentje mag staan. */
export function verdeel(n: number, breed: number, hoog: number, tussen: number, breder: boolean) {
  let kol = 1, best = -Infinity
  for (let k = 1; k <= n; k++) {
    const r = Math.ceil(n / k), w = (breed - (k - 1) * tussen) / k, h = (hoog - (r - 1) * tussen) / r
    const q = Math.max(Math.min(w / 1.02, h), breder ? Math.min(w / 1.75, h) * 1.12 : 0) - (k * r - n) * 6
    if (q > best) { best = q; kol = k }
  }
  const rijen = Math.max(1, Math.ceil(n / kol))
  return { kol, rijen, w: (breed - (kol - 1) * tussen) / kol, h: (hoog - (rijen - 1) * tussen) / rijen }
}
