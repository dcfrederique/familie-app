// De film als gegevens: stukjes in volgorde, elk met zijn stickers. Niets wordt in de video gebakken tot het kind op Klaar tikt.
import { kamerStukken, type KamerStuk } from '../../src/data/kamers.ts'
import dingen from '../../src/assets/kamers/dingen.webp'
import klein from '../../src/assets/kamers/klein.webp'
import ster from '../../src/assets/kamers/ster.webp'
import taken from '../../src/assets/kamers/taken.webp'
import type { Figuurtje } from '../../src/data/figuurtje.ts'
import { voorAdres } from '../../src/lib/figuurtje/voorpop.ts'

/** Plaats en maat als deel van het beeld, zodat het op elk scherm en in het bestand klopt. `m` = hoogte, `r` = draai. */
export interface Sticker { id: number; prent: string; x: number; y: number; m: number; r: number }
export interface Stukje { id: number; blob: Blob; duur: number; prent: string; stickers: Sticker[] }

export const MAX_DUUR = 15, MAX_STUKJES = 8

// Voorbeeldkleren: in de app komt hier het eigen figuurtje van het kind.
const basis: Figuurtje = { soort: 'kind', huid: 'licht', gezicht: 'lach', haar: 'kort', haarKleur: 'bruin', hoofd: 'geen', shirt: 'tshirt', shirtKleur: 'blauw', broek: 'lang', broekKleur: 'jeans', schoenen: 'sport', schoenKleur: 'wit', extra: 'geen' }
const poppen: [string, Figuurtje][] = [
  ['Figuurtje met dinomuts', { ...basis, hoofd: 'dino', shirt: 'bliksem', shirtKleur: 'rood', schoenKleur: 'blauw' }],
  ['Figuurtje met kroon', { ...basis, haar: 'lang', haarKleur: 'kastanje', hoofd: 'kroon', shirt: 'ster', shirtKleur: 'roze', broek: 'rok', broekKleur: 'paars', schoenKleur: 'rood' }],
  ['Figuurtje', { ...basis, haar: 'staartjes', haarKleur: 'blond', shirtKleur: 'paars', schoenKleur: 'rood' }],
]

const laad = (src: string) => new Promise<HTMLImageElement>((goed, fout) => { const i = new Image(); i.onload = () => goed(i); i.onerror = () => fout(new Error('Een tekening laadt niet')); i.src = src })

/** Elke sticker op een eigen doekje: hetzelfde beeld in de bak, op het scherm en in het videobestand. */
export interface Prent { naam: string; doek: HTMLCanvasElement; url: string }
export const prenten = new Map<string, Prent>()

export async function laadPrenten() {
  const [d, k, s, t] = await Promise.all([dingen, klein, ster, taken].map(laad)), beelden = { dingen: d, taken: t }
  const zet = (id: string, naam: string, im: HTMLImageElement, x = 0, y = 0, b = im.width, h = im.height) => {
    const f = Math.min(1, 420 / Math.max(b, h)), doek = document.createElement('canvas')
    doek.width = Math.round(b * f); doek.height = Math.round(h * f)
    doek.getContext('2d')!.drawImage(im, x, y, b, h, 0, 0, doek.width, doek.height)
    prenten.set(id, { naam, doek, url: doek.toDataURL('image/webp', .9) })
  }
  for (const [i, [naam, f]] of poppen.entries()) zet(`pop${i}`, naam, await laad(await voorAdres(f)))
  zet('hond', 'Hond', k, 4, 4, 268, 288); zet('auto', 'Racewagen', k, 312, 318, 276, 262); zet('kroon', 'Kroon', k, 608, 306, 214, 176)
  zet('hart', 'Hart', k, 904, 4, 238, 212); zet('ster', 'Ster', s); zet('kado', 'Cadeau', k, 610, 4, 288, 284)
  const stuk = (id: KamerStuk, naam: string) => {
    const [blad, x, y, b, h] = kamerStukken[id], im = beelden[blad as 'dingen' | 'taken'], f = im.width / 2048
    zet(id, naam, im, x * f, y * f, b * f, h * f)
  }
  stuk('plant', 'Bloem'); stuk('fiets', 'Fiets'); stuk('huis', 'Huis')
}

/** Tijdens het afspelen wiebelen de stickers zacht mee, op het scherm en in het bestand op dezelfde manier. */
export const wiebel = (s: Sticker, t: number) => s.r + Math.sin(t * 3.2 + s.id) * .07

/** Tekent één beeld van de film: het videobeeld vult het vlak, met de stickers erop. */
export function tekenBeeld(g: CanvasRenderingContext2D, b: number, h: number, bron: CanvasImageSource, bb: number, bh: number, stickers: Sticker[], t: number | null) {
  const f = Math.max(b / bb, h / bh)
  g.drawImage(bron, (b - bb * f) / 2, (h - bh * f) / 2, bb * f, bh * f)
  for (const s of stickers) {
    const p = prenten.get(s.prent)
    if (!p) continue
    const m = s.m * h
    g.save(); g.translate(s.x * b, s.y * h); g.rotate(t === null ? s.r : wiebel(s, t))
    g.drawImage(p.doek, -m * p.doek.width / p.doek.height / 2, -m / 2, m * p.doek.width / p.doek.height, m); g.restore()
  }
}

// --- Bewaren op de tablet zelf (IndexedDB). Lukt dat niet, dan leeft de film tot de pagina sluit.
const open = () => new Promise<IDBDatabase>((goed, fout) => {
  const v = indexedDB.open('filmstudio-proef', 1)
  v.onupgradeneeded = () => v.result.createObjectStore('film'); v.onsuccess = () => goed(v.result); v.onerror = () => fout(v.error)
})
let rij: Promise<unknown> = Promise.resolve()
/** Na elkaar, zodat een oudere stand nooit over een nieuwere geschreven wordt. Geeft false als bewaren niet lukt. */
export function bewaar(film: Stukje[]): Promise<boolean> {
  const stand = structuredClone(film)
  const p = rij.then(async () => {
    try {
      const db = await open()
      await new Promise<void>((goed, fout) => { const t = db.transaction('film', 'readwrite'); t.objectStore('film').put(stand, 'nu'); t.oncomplete = () => goed(); t.onerror = t.onabort = () => fout(t.error) })
      db.close(); return true
    } catch { return false }
  })
  rij = p
  return p
}
export async function haal(): Promise<Stukje[]> {
  try {
    const db = await open()
    const f = await new Promise<Stukje[] | undefined>((goed, fout) => { const v = db.transaction('film').objectStore('film').get('nu'); v.onsuccess = () => goed(v.result); v.onerror = () => fout(v.error) })
    db.close(); return f ?? []
  } catch { return [] }
}
