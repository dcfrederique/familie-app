// Treinrennen: de inhoud van de vragen, alleen gegevens (docs/treinrennen.md). Het spel zelf staat in src/lib/treinrennen/.
import type { Gebruiker } from './gezin.ts'

/** Prentjes die al bestaan: [blad, x, y, breed, hoog] in punten van dat blad zoals het bewaard is. */
export type TreinBlad = 'trein' | 'knoppen' | 'kdingen' | 'taken' | 'prikbord' | 'dingen' | 'level' | 'baas' | 'bomen'
export type Uitsnede = [blad: TreinBlad, x: number, y: number, breed: number, hoog: number]
/** De bladen van de kamers zijn op 5/8 bewaard, die van Springland op de helft. */
const k = (blad: TreinBlad, x: number, y: number, b: number, h: number): Uitsnede => [blad, x * .625, y * .625, b * .625, h * .625]
const s = (blad: TreinBlad, x: number, y: number, b: number, h: number): Uitsnede => [blad, x * .5, y * .5, b * .5, h * .5]

export const treinPrenten = {
  loco: k('trein', 126, 34, 1086, 677), wiel: k('trein', 1398, 248, 446, 464), wagon: k('trein', 50, 869, 1032, 370), stoom: k('trein', 1136, 852, 438, 332),
  rail: k('trein', 0, 1328, 2048, 179), sein: k('trein', 1644, 748, 360, 500),
  plank: k('knoppen', 922, 26, 1104, 527), creme: k('knoppen', 658, 671, 634, 295), spreek: k('knoppen', 1682, 648, 340, 340), goed: k('knoppen', 1318, 648, 340, 340),
  ster: s('dingen', 1620, 1036, 340, 328), hart: s('level', 1733, 550, 296, 261), bloem: s('dingen', 2060, 0, 356, 576), kroon: s('baas', 1373, 1170, 269, 220),
  boom: ['bomen', 0, 120, 345, 590],
  bed: k('kdingen', 95, 8, 387, 380), hond: k('kdingen', 545, 12, 440, 373), klok: k('kdingen', 1093, 392, 354, 420), huis: k('kdingen', 1537, 390, 497, 419),
  verf: k('kdingen', 39, 817, 462, 338), boek: k('kdingen', 569, 819, 380, 352), mand: k('kdingen', 1537, 830, 482, 319), varken: k('kdingen', 66, 1176, 405, 348),
  fiets: k('taken', 31, 1039, 621, 476), plant: k('taken', 1377, 514, 616, 515), deur: k('prikbord', 37, 719, 469, 766),
  brief: k('knoppen', 831, 1086, 450, 352), lamp: k('knoppen', 1310, 1040, 320, 455), trein: k('trein', 126, 34, 1086, 677),
} satisfies Record<string, Uitsnede> as Record<string, Uitsnede>
export type TreinPrent = keyof typeof treinPrenten

/** Korte woorden met twee woorden die erop lijken: eerst kijken en lezen, dan tikken. */
export const treinWoorden: { woord: string; lijktOp: [string, string]; letters: [string, string] }[] = [
  { woord: 'bed', lijktOp: ['bel', 'bad'], letters: ['d', 'p'] },
  { woord: 'hond', lijktOp: ['hand', 'mond'], letters: ['m', 'r'] },
  { woord: 'huis', lijktOp: ['muis', 'hout'], letters: ['m', 'k'] },
  { woord: 'klok', lijktOp: ['blok', 'kok'], letters: ['b', 't'] },
  { woord: 'boek', lijktOp: ['doek', 'boot'], letters: ['d', 'k'] },
  { woord: 'varken', lijktOp: ['vork', 'wolk'], letters: ['w', 'b'] },
  { woord: 'ster', lijktOp: ['stok', 'step'], letters: ['z', 'r'] },
  { woord: 'hart', lijktOp: ['hert', 'kaart'], letters: ['k', 'n'] },
  { woord: 'bloem', lijktOp: ['bloes', 'boom'], letters: ['p', 'd'] },
  { woord: 'boom', lijktOp: ['boot', 'bloem'], letters: ['d', 'r'] },
  { woord: 'fiets', lijktOp: ['friet', 'feest'], letters: ['v', 's'] },
  { woord: 'deur', lijktOp: ['neus', 'duim'], letters: ['b', 'g'] },
  { woord: 'lamp', lijktOp: ['kamp', 'raam'], letters: ['r', 'k'] },
  { woord: 'trein', lijktOp: ['tuin', 'plein'], letters: ['p', 'k'] },
  { woord: 'mand', lijktOp: ['hand', 'maan'], letters: ['n', 'h'] },
  { woord: 'kroon', lijktOp: ['kraan', 'boon'], letters: ['g', 't'] },
  { woord: 'plant', lijktOp: ['krant', 'plank'], letters: ['b', 'k'] },
  { woord: 'brief', lijktOp: ['brood', 'bril'], letters: ['d', 'p'] },
]

export const treinKleuren = {
  rood: { verf: '#DE3B34', zeg: 'rode' }, blauw: { verf: '#2F78DC', zeg: 'blauwe' }, groen: { verf: '#46A83C', zeg: 'groene' },
  geel: { verf: '#FFCB2E', zeg: 'gele' }, oranje: { verf: '#F5852A', zeg: 'oranje' }, paars: { verf: '#8E4FC8', zeg: 'paarse' },
} as const
export type TreinKleur = keyof typeof treinKleuren

/** Wat er geoefend wordt en voor wie het bedoeld is. */
export const treinOefeningen = {
  sommen: { naam: 'Tafels en tot 1000', vragen: 10 }, tafels: { naam: 'Tafels', vragen: 10 }, tot1000: { naam: 'Tot 1000', vragen: 10 },
  lezen: { naam: 'Letters en woorden', vragen: 8 }, woorden: { naam: 'Woorden', vragen: 8 },
  kijken: { naam: 'Kleuren en tellen', vragen: 6 }, tellen: { naam: 'Tellen', vragen: 6 },
} as const
export type TreinOefening = keyof typeof treinOefeningen

/** De oefeningen van een kind: wie niet leest telt en kijkt, de oudste lezer rekent met Krokoniet erbij, een andere lezer oefent letters en woorden. */
export function treinOefeningenVoor(kind: Gebruiker, kinderen: Gebruiker[]): { oefeningen: TreinOefening[]; kroko: boolean } {
  if (!kind.kan_lezen) return { oefeningen: ['kijken', 'tellen'], kroko: false }
  const oudste = kinderen.filter((q) => q.kan_lezen).sort((a, b) => a.volgorde - b.volgorde)[0]
  return oudste?.id === kind.id ? { oefeningen: ['sommen', 'tafels', 'tot1000'], kroko: true } : { oefeningen: ['lezen', 'woorden'], kroko: false }
}

const telwoord = ['', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes']
/** Wat er bij een vraag of gebeurtenis voorgelezen wordt; allemaal vooraf in te spreken (`treinZinnen`, zinnen.ts). */
export const treinZeg = {
  letter: (woord: string) => `Met welke letter begint ${woord}?`,
  woord: (woord: string) => `Zoek het woord ${woord}.`,
  kleur: (kleur: TreinKleur) => `Tik op de ${treinKleuren[kleur].zeg} wagon!`,
  tel: (n: number) => (n === 1 ? 'Eén ster! Waar zie je ook één hartje?' : `Tel de sterren. Waar zie je ook ${telwoord[n]} hartjes?`),
  fout: 'Oeps! Kijk nog eens goed.', kroko: 'Pas op! Krokoniet!', klaar: 'Hoera! De trein is er!', op: 'Hap! Probeer nog eens.',
}
export const treinZinnen: string[] = [
  ...treinWoorden.flatMap(({ woord }) => [treinZeg.letter(woord), treinZeg.woord(woord)]), ...(Object.keys(treinKleuren) as TreinKleur[]).map(treinZeg.kleur),
  ...[1, 2, 3, 4, 5, 6].map(treinZeg.tel), treinZeg.fout, treinZeg.kroko, treinZeg.klaar, treinZeg.op,
]
