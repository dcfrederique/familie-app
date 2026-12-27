// Losse geschilderde voorwerpen (src/assets/kamers/klein.webp, 1200 × 600), uitgeknipt uit de bladen van de speelgoedkamers en Springland,
// en welk spelletje, welke wens of welke reden zo'n tekening krijgt. Wat hier niet staat, krijgt zijn lijntjes op een ronde lap vilt (Vilt.tsx).
import type { DagboekReden } from '../lib/bron/types.ts'
import type { KamerStuk } from './kamers.ts'
import type { SpelSleutel } from './spelletjes.ts'

export const kleineStukken = {
  hondje: [6, 6, 264, 288], kom: [306, 6, 288, 190], kado: [606, 6, 288, 279], hart: [906, 6, 232, 206],
  potloden: [6, 306, 146, 288], auto: [306, 306, 288, 288], kroon: [606, 306, 216, 176],
} satisfies Record<string, [x: number, y: number, breed: number, hoog: number]>
export type KleinStuk = keyof typeof kleineStukken
export type Stuk = KamerStuk | KleinStuk | 'ster' | 'film'

export const spelStukken: Partial<Record<SpelSleutel, Stuk>> = {
  rekenen: 'telraam', memory: 'memory', puzzel: 'puzzel', springen: 'podium', treinrennen: 'loco', huisdier: 'hond',
  racen: 'auto', koken: 'bordEten', klok: 'wekker', verkleed: 'spiegel', verfmengen: 'verf', schoen: 'schoenen', winterslaap: 'bed', inpakken: 'kado',
}
export const wensStukken: Record<string, Stuk> = {
  knuffel: 'hondje', trein: 'loco', blokken: 'speelgoed', puzzel: 'puzzel', boek: 'boeken', fiets: 'fiets', kroon: 'kroon', tekenen: 'verf', huisje: 'huis',
  auto: 'auto', spel: 'spelkast', jurk: 'spiegel', hond: 'mand', schaar: 'potloden', verrassing: 'kado',
}
export const redenStukken: Partial<Record<DagboekReden, Stuk>> = { school: 'bord', thuis: 'huis', slapen: 'bed', eten: 'bordEten', spelen: 'speelgoed' }

/** De kleuren van het vilt. */
export const viltKleuren = ['#D8503F', '#E5852F', '#E3A92B', '#7BA63C', '#36988F', '#4482C4', '#9160B4', '#D9668E']
/** Altijd dezelfde kleur voor dezelfde sleutel. */
export const viltKleur = (sleutel: string) => viltKleuren[[...sleutel].reduce((n, t) => (n * 31 + t.charCodeAt(0)) % 9973, 7) % viltKleuren.length]
