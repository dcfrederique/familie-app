// Oefening van vandaag (docs/oefening.md): welke soorten vragen bij welk leerjaar horen, de vraagstukken en wat er voorgelezen wordt.
import type { Gebruiker } from './gezin.ts'
import { treinWoorden, treinZeg } from './treinrennen.ts'

export type OefenNiveau = 'kleuter' | 'eerste' | 'tweede' | 'derde'
export type OefenSoort = 'tellen' | 'meer' | 'cijfer' | 'erbij' | 'tot10' | 'tot20' | 'splitsen' | 'lezen' | 'klok'
  | 'tot100' | 'tafels' | 'tot1000' | 'groot' | 'rest' | 'geld' | 'maten' | 'breuken' | 'vraagstuk'

/** Naam voor de ouders, en hoeveel trappen (van makkelijk naar moeilijk) de soort heeft. */
export const oefenSoorten: Record<OefenSoort, { naam: string; trappen: number }> = {
  tellen: { naam: 'Tellen', trappen: 3 }, meer: { naam: 'Waar zijn er meer?', trappen: 3 }, cijfer: { naam: 'Cijfers herkennen', trappen: 2 }, erbij: { naam: 'Samen tellen', trappen: 3 },
  tot10: { naam: 'Rekenen tot 10', trappen: 3 }, tot20: { naam: 'Rekenen tot 20', trappen: 3 }, splitsen: { naam: 'Splitsen', trappen: 3 }, lezen: { naam: 'Letters en woorden', trappen: 2 },
  klok: { naam: 'Kloklezen', trappen: 5 }, tot100: { naam: 'Rekenen tot 100', trappen: 3 }, tafels: { naam: 'Tafels en delen', trappen: 3 }, tot1000: { naam: 'Rekenen tot 1000', trappen: 3 },
  groot: { naam: 'Grote tafels', trappen: 3 }, rest: { naam: 'Delen met rest', trappen: 2 }, geld: { naam: 'Geld', trappen: 3 }, maten: { naam: 'Maten', trappen: 2 },
  breuken: { naam: 'Breuken', trappen: 3 }, vraagstuk: { naam: 'Vraagstukken', trappen: 3 },
}

/** Per leerjaar: het aantal vragen per dag, en per soort waar het kind begint en tot waar het klimt. */
export const oefenNiveaus: Record<OefenNiveau, { naam: string; vragen: number; soorten: Partial<Record<OefenSoort, [begin: number, tot: number]>> }> = {
  kleuter: { naam: 'Kleuter', vragen: 5, soorten: { tellen: [1, 3], meer: [1, 3], cijfer: [1, 2], erbij: [1, 3] } },
  eerste: { naam: 'Eerste leerjaar', vragen: 8, soorten: { tot10: [1, 3], tot20: [1, 3], splitsen: [1, 3], lezen: [1, 2], klok: [1, 2] } },
  tweede: { naam: 'Tweede leerjaar', vragen: 8, soorten: { tot20: [3, 3], tot100: [1, 3], tafels: [1, 2], klok: [2, 4], geld: [1, 2], maten: [1, 1] } },
  derde: { naam: 'Derde leerjaar', vragen: 10, soorten: { tafels: [2, 3], tot1000: [2, 3], groot: [1, 3], rest: [1, 2], klok: [4, 5], geld: [2, 3], maten: [1, 2], breuken: [1, 3], vraagstuk: [1, 3] } },
}

/** Zonder keuze van de ouders: wie niet leest is kleuter, de oudste lezer zit in het derde, een andere lezer in het eerste. */
export function vanzelfNiveau(kind: Gebruiker, kinderen: Gebruiker[]): OefenNiveau {
  if (!kind.kan_lezen) return 'kleuter'
  const oudste = kinderen.filter((k) => k.kan_lezen).sort((a, b) => a.volgorde - b.volgorde)[0]
  return oudste?.id === kind.id ? 'derde' : 'eerste'
}

/** Vraagstukken: a, b en c komen uit `maak`; `som` rekent ze uit en `zo` legt het stap voor stap uit. */
export interface Vraagstuk {
  trap: 1 | 2 | 3
  tekst: string
  /** [van, tot] voor a, b en eventueel c. */
  getallen: [number, number][]
  som: (a: number, b: number, c: number) => number
  zo: string
  /** Enkel deze getallen zijn bruikbaar. */
  mag?: (a: number, b: number, c: number) => boolean
}
export const vraagstukken: Record<string, Vraagstuk> = {
  stickers: { trap: 1, tekst: 'Noor heeft {a} stickers. Ze krijgt er {b} bij. Hoeveel stickers heeft Noor nu?', getallen: [[120, 480], [35, 290]], som: (a, b) => a + b, zo: '{a} + {b}' },
  dozen: { trap: 1, tekst: 'In een doos zitten {b} eieren. Hoeveel eieren zitten er in {a} dozen?', getallen: [[3, 9], [6, 10]], som: (a, b) => a * b, zo: '{a} × {b}' },
  bus: { trap: 1, tekst: 'Een ploeg heeft {b} spelers. Hoeveel spelers zijn er in {a} ploegen?', getallen: [[4, 9], [5, 9]], som: (a, b) => a * b, zo: '{a} × {b}' },
  boek: { trap: 1, tekst: 'Een boek heeft {a} bladzijden. Daan las er al {b}. Hoeveel bladzijden moet hij nog lezen?', getallen: [[130, 320], [25, 120]], som: (a, b) => a - b, zo: '{a} − {b}' },
  koekjes: { trap: 2, tekst: 'Oma verdeelt {a} koekjes eerlijk over {b} kinderen. Hoeveel koekjes krijgt elk kind?', getallen: [[18, 72], [3, 9]], som: (a, b) => a / b, mag: (a, b) => a % b === 0 && a / b <= 10, zo: '{a} ÷ {b}' },
  trein: { trap: 2, tekst: 'In de trein zitten {a} mensen. Er stappen er {b} uit en {c} in. Hoeveel mensen zitten er nu in de trein?', getallen: [[210, 480], [35, 90], [20, 80]], som: (a, b, c) => a - b + c, zo: '{a} − {b}, en dan + {c}' },
  langer: { trap: 2, tekst: 'De rode trein is {a} cm lang. De blauwe trein is {b} cm korter. Hoe lang is de blauwe trein?', getallen: [[240, 620], [45, 170]], som: (a, b) => a - b, zo: '{a} − {b}' },
  tuin: { trap: 2, tekst: 'Opa plant {a} rijen met {b} tulpen. {c} tulpen komen niet uit. Hoeveel tulpen bloeien er?', getallen: [[4, 9], [6, 10], [3, 15]], som: (a, b, c) => a * b - c, zo: '{a} × {b}, en dan − {c}' },
  markt: { trap: 3, tekst: 'Een ijsje kost {b} euro. Papa koopt {a} ijsjes en betaalt met {c} euro. Hoeveel euro krijgt hij terug?', getallen: [[3, 8], [2, 5], [20, 50]], som: (a, b, c) => c - a * b, mag: (a, b, c) => c % 10 === 0 && c > a * b, zo: '{a} × {b}, en dat trek je af van {c}' },
  zakjes: { trap: 3, tekst: 'Tijs heeft {a} zakjes met {b} knikkers, en nog {c} losse knikkers. Hoeveel knikkers zijn dat samen?', getallen: [[4, 9], [12, 25], [5, 40]], som: (a, b, c) => a * b + c, zo: '{a} × {b}, en dan + {c}' },
  spaarpot: { trap: 3, tekst: 'Noor spaart {b} euro per week. Ze had al {c} euro. Hoeveel euro heeft ze na {a} weken?', getallen: [[4, 10], [3, 8], [15, 60]], som: (a, b, c) => a * b + c, zo: '{a} × {b}, en dan + {c}' },
  school: { trap: 3, tekst: 'In de school zitten {a} kinderen. {b} kinderen eten soep en {c} eten boterhammen. De rest eet thuis. Hoeveel kinderen eten thuis?', getallen: [[310, 560], [90, 150], [80, 145]], som: (a, b, c) => a - b - c, zo: '{a} − {b}, en dan − {c}' },
}

/** De maten: [groot, klein, hoeveel kleine in één grote, hoogste aantal grote]. */
export const maten: [groot: string, klein: string, keer: number, hoogste: number][] = [
  ['m', 'cm', 100, 9], ['dm', 'cm', 10, 30], ['m', 'dm', 10, 30], ['cm', 'mm', 10, 30], ['km', 'm', 1000, 9], ['kg', 'g', 1000, 9], ['l', 'dl', 10, 20], ['uur', 'minuten', 60, 5],
]

const telwoord = ['nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf']
/** Wat er voorgelezen wordt; de vaste zinnen worden vooraf ingesproken (`oefenZinnen`, zinnen.ts). */
export const oefenZeg = {
  tellen: 'Hoeveel sterren zie je?', meer: 'Waar zijn er meer?',
  cijfer: (n: number) => `Waar staat de ${telwoord[n]}?`,
  erbij: (a: number, b: number) => `${telwoord[a]} en nog ${telwoord[b]}. Hoeveel zijn dat samen?`.replace(/^./, (l) => l.toUpperCase()),
  begin: 'Hier is je oefening van vandaag!', goed: 'Goed zo!', fout: 'Bijna! Kijk nog eens goed.', klaar: 'Hoera! Je oefening van vandaag is klaar!', terug: 'Deze doen we nog een keer samen.',
}
export const oefenZinnen: string[] = [
  oefenZeg.tellen, oefenZeg.meer, oefenZeg.begin, oefenZeg.goed, oefenZeg.fout, oefenZeg.klaar, oefenZeg.terug,
  ...Array.from({ length: 10 }, (_, i) => oefenZeg.cijfer(i + 1)),
  ...Array.from({ length: 9 }, (_, a) => Array.from({ length: 9 - a }, (_, b) => oefenZeg.erbij(a + 1, b + 1))).flat(),
  ...treinWoorden.flatMap(({ woord }) => [treinZeg.letter(woord), treinZeg.woord(woord)]),
]
