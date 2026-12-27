// De film van de Filmstudio als gegevens (docs/filmstudio.md): stukjes in volgorde, elk met zijn stickers en wat eraf geknipt is.
// Niets wordt in de video gebakken tot het kind op Klaar tikt; daarom kan alles altijd nog veranderen.
import type { DeunSleutel } from '../../data/filmstudio.ts'

/** Plaats en maat als deel van het beeld, zodat het op elk scherm en in het bestand klopt. `m` = hoogte, `r` = draai. */
export interface Sticker { id: number; prent: string; x: number; y: number; m: number; r: number }
/** Eén opname. `duur` is de hele lengte in seconden, `van` tot `tot` wat ervan in de film zit. */
export interface Stukje { id: string; duur: number; van: number; tot: number; prent: string; stickers: Sticker[] }
export interface Film { id: string; gewijzigd: number; muziek: DeunSleutel | null; stukjes: Stukje[] }

export const MAX_DUUR = 15, MAX_STUKJES = 8, MAX_FILMS = 7, MAX_STICKERS = 12
/** Zo kort mag een stukje na het knippen nog zijn. */
export const MIN_DUUR = 1

export const nieuweFilm = (): Film => ({ id: crypto.randomUUID(), gewijzigd: Date.now(), muziek: null, stukjes: [] })
export const nieuwStukje = (duur: number, prent: string): Stukje => ({ id: crypto.randomUUID(), duur, van: 0, tot: duur, prent, stickers: [] })
export const lengte = (s: Stukje) => s.tot - s.van
export const filmLengte = (f: Film) => f.stukjes.reduce((n, s) => n + lengte(s), 0)
const tussen = (laag: number, x: number, hoog: number) => Math.min(hoog, Math.max(laag, x))

/** Verschuift één kant van een stukje; er blijft altijd genoeg over om naar te kijken. */
export function knip(s: Stukje, kant: 'van' | 'tot', naar: number): Stukje {
  const minst = Math.min(MIN_DUUR, s.duur)
  return kant === 'van' ? { ...s, van: tussen(0, naar, s.tot - minst) } : { ...s, tot: tussen(s.van + minst, naar, s.duur) }
}

export function verplaats<T>(lijst: T[], van: number, naar: number): T[] {
  const nieuw = [...lijst], [x] = nieuw.splice(van, 1)
  nieuw.splice(naar, 0, x)
  return nieuw
}

/** Een nieuwe sticker, telkens iets verder zodat ze niet op elkaar liggen. Figuurtjes staan groot en wat lager. */
export function nieuweSticker(s: Stukje, prent: string): Sticker {
  const n = s.stickers.length, pop = prent.startsWith('pop:')
  return { id: 1 + Math.max(0, ...s.stickers.map((x) => x.id)), prent, x: .5 + ((n * 37) % 40 - 20) / 100, y: pop ? .62 : .5, m: pop ? .62 : .36, r: 0 }
}
export const schuif = (s: Sticker, x: number, y: number): Sticker => ({ ...s, x: tussen(0, x, 1), y: tussen(0, y, 1) })
export const rek = (s: Sticker, m: number, r: number): Sticker => ({ ...s, m: tussen(.12, m, 1.3), r })

/** Tijdens het afspelen wiebelen de stickers zacht mee, op het scherm en in het bestand op dezelfde manier. */
export const wiebel = (s: Sticker, t: number) => s.r + Math.sin(t * 3.2 + s.id * 1.7) * .07
