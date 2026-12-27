// Wat er in de Filmstudio te kiezen valt (docs/filmstudio.md): stickers en muziekjes. De eigen figuurtjes van de kinderen komen erbij in prenten.ts.
import type { Stuk } from './kleineStukken.ts'

export const filmStickers: { stuk: Stuk; naam: string }[] = [
  { stuk: 'hondje', naam: 'Hond' }, { stuk: 'auto', naam: 'Racewagen' }, { stuk: 'kroon', naam: 'Kroon' }, { stuk: 'hart', naam: 'Hart' }, { stuk: 'ster', naam: 'Ster' },
  { stuk: 'kado', naam: 'Cadeau' }, { stuk: 'plant', naam: 'Bloem' }, { stuk: 'fiets', naam: 'Fiets' }, { stuk: 'huis', naam: 'Huis' },
]

/** Een muziekje: noten per achtste in toonladdertrappen (0 = grondtoon, null = rust). Het wordt op de tablet zelf gemaakt, zonder geluidsbestand. */
export interface Deun {
  naam: string; stuk: Stuk
  /** Tellen per minuut. */
  tempo: number
  /** Grondtoon in Hz. */
  grond: number
  ladder: readonly number[]
  golf: OscillatorType
  melodie: (number | null)[]
  bas: (number | null)[]
  /** Slagwerk per achtste: b = bas, t = tik. */
  slag: string
}
const groot = [0, 2, 4, 5, 7, 9, 11], klein = [0, 2, 3, 5, 7, 8, 10]
export const deunen = {
  vrolijk: {
    naam: 'Vrolijk', stuk: 'hondje', tempo: 126, grond: 261.63, ladder: groot, golf: 'triangle', slag: 'b.t.b.t.b.t.b.t.b.t.b.t.b.t.bttt',
    melodie: [4, null, 2, 4, 7, null, 4, null, 5, null, 3, 5, 8, null, 5, null, 4, null, 2, 4, 7, 6, 5, 4, 3, 1, 2, 3, 0, null, null, null],
    bas: [0, null, 4, null, 0, null, 4, null, 3, null, 0, null, 3, null, 0, null, 0, null, 4, null, 0, null, 4, null, 4, null, 1, null, 0, null, 4, null],
  },
  race: {
    naam: 'Race', stuk: 'auto', tempo: 152, grond: 220, ladder: klein, golf: 'square', slag: 'bttbttbtbttbttbtbttbttbtbttbbtbt',
    melodie: [0, null, 0, 2, null, 0, 4, null, 3, null, 3, 4, null, 3, 2, null, 0, null, 0, 2, null, 4, 7, null, 6, 5, 4, 3, 2, null, 1, null],
    bas: [0, 0, 0, 0, 0, 0, 0, 0, 5, 5, 5, 5, 5, 5, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0, 6, 6, 6, 6, 4, 4, 4, 4],
  },
  feest: {
    naam: 'Feest', stuk: 'kado', tempo: 116, grond: 293.66, ladder: groot, golf: 'triangle', slag: 'b.tbb.t.b.tbb.t.b.tbb.t.b.tbb.tt',
    melodie: [0, 0, 4, null, 4, 5, 4, null, 2, 2, 5, null, 5, 6, 5, null, 4, 4, 7, null, 9, 8, 7, null, 5, 4, 3, 1, 0, null, 0, null],
    bas: [0, null, null, 0, 0, null, 4, null, 1, null, null, 1, 1, null, 4, null, 0, null, null, 0, 5, null, 5, null, 3, null, 4, null, 0, null, 4, null],
  },
  dromen: {
    naam: 'Dromen', stuk: 'bed', tempo: 72, grond: 261.63, ladder: groot, golf: 'sine', slag: '................................',
    melodie: [2, null, 4, null, 7, null, 4, null, 5, null, 4, null, 2, null, null, null, 1, null, 3, null, 6, null, 3, null, 4, null, 2, null, 0, null, null, null],
    bas: [0, null, 4, null, null, null, 4, null, 3, null, 0, null, null, null, 0, null, 4, null, 1, null, null, null, 1, null, 0, null, 4, null, null, null, 4, null],
  },
} satisfies Record<string, Deun>
export type DeunSleutel = keyof typeof deunen
