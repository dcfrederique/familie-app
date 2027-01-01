// Legt de zelfgeschilderde kleren (data/kleren.ts) op een hoofd of een shirt dat al uitgesneden en geverfd is.
import type { Hoed, Kleed, KleedBlad } from '../../data/kleren.ts'

const bestanden = import.meta.glob<string>('../../assets/kleren/*.webp', { eager: true, query: '?url', import: 'default' })
export const isKleedBlad = (blad: string): blad is KleedBlad => blad.startsWith('kleed-')
export const kleedAdres = (blad: KleedBlad) => bestanden[`../../assets/kleren/${blad.slice(6)}.webp`]

/** Een doekje met zijn plaats in punten van het figuurtje, draaipunt op (0, 0). */
export interface Lap { doek: HTMLCanvasElement; x: number; y: number; b: number; h: number }
export type Kant = 'voor' | 'schuin'

const nieuw = (b: number, h: number) => { const d = document.createElement('canvas'); d.width = Math.max(1, Math.round(b)); d.height = Math.max(1, Math.round(h)); return d }
/** Van opzij draait de tekening mee met de bolling: het midden schuift naar de kijkrichting, de randen blijven. */
function leg(c: CanvasRenderingContext2D, im: CanvasImageSource, iw: number, ih: number, x: number, y: number, b: number, h: number, schuif: number, straal: number, midden: number) {
  if (!schuif) { c.drawImage(im, 0, 0, iw, ih, x, y, b, h); return }
  const n = Math.ceil(b), naar = (q: number) => { const u = Math.min(1, Math.abs(q - midden) / straal); return q + schuif * (1 - u * u) }
  for (let i = 0; i < n; i++) { const a = naar(x + (i / n) * b), z = naar(x + ((i + 1) / n) * b); c.drawImage(im, (i / n) * iw, 0, iw / n, ih, a, y, z - a + .6, h) }
}

const HOED = { voor: { z: 5.9, y: -288, x: 0, schuif: 0 }, schuin: { z: 5.2, y: -282, x: 4, schuif: 34 } }
/** De hoed op het hoofd; het haar erboven verdwijnt eronder. */
export function zetHoed(kop: Lap, im: HTMLImageElement, hoed: Hoed, kant: Kant): Lap {
  const { z, y: hoog, x: opzij, schuif } = HOED[kant], [vx, vy, vb, vh] = hoed.vak, k = kop.doek.width / kop.b
  const hx = (vx - 100) * z + opzij, hy = (vy - 62) * z + hoog, hb = vb * z, hh = vh * z
  const marge = Math.abs(schuif), x = Math.min(kop.x, hx - marge), y = Math.min(kop.y, hy), b = Math.max(kop.x + kop.b, hx + hb + marge) - x, h = Math.max(kop.y + kop.h, hy + hh) - y
  const doek = nieuw(b * k, h * k), c = doek.getContext('2d')!
  c.drawImage(kop.doek, (kop.x - x) * k, (kop.y - y) * k)
  const px = (q: number) => (q - x) * k, py = (q: number) => (q - y) * k
  if (hoed.rand !== undefined) {
    const r = (hoed.rand - 62) * z + hoog
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(0, 0); c.lineTo(doek.width, 0); c.lineTo(doek.width, py(r + 40)); c.quadraticCurveTo(px(opzij), py(r - 40), 0, py(r + 40)); c.fill(); c.globalCompositeOperation = 'source-over'
  }
  leg(c, im, im.naturalWidth, im.naturalHeight, px(hx), py(hy), hb * k, hh * k, schuif * k, 46 * z * k, px(opzij))
  return { doek, x, y, b, h }
}

const OPDRUK = { voor: { z: 3.9, x: 0, schuif: 0 }, schuin: { z: 3.9, x: 0, schuif: 30 } }
/** De opdruk op het shirt, binnen de omtrek ervan. */
export function zetOpdruk(shirt: Lap, im: HTMLImageElement, opdruk: Kleed, kant: Kant): Lap {
  const { z, x: opzij, schuif } = OPDRUK[kant], [vx, vy, vb, vh] = opdruk.vak, k = shirt.doek.width / shirt.b
  const doek = nieuw(shirt.doek.width, shirt.doek.height), c = doek.getContext('2d')!, midden = -shirt.x * k + opzij * k
  c.drawImage(shirt.doek, 0, 0); c.globalCompositeOperation = 'source-atop'
  leg(c, im, im.naturalWidth, im.naturalHeight, midden + (vx - 100) * z * k, (-shirt.y - 145 + ((vy + vh / 2 - 158) * .9 - vh / 2) * z) * k, vb * z * k, vh * z * k, schuif * k, 48 * z * k, midden)
  // de donkere omlijning van het shirt blijft boven de opdruk
  const lijn = nieuw(doek.width, doek.height), l = lijn.getContext('2d', { willReadFrequently: true })!
  l.drawImage(shirt.doek, 0, 0); const p = l.getImageData(0, 0, lijn.width, lijn.height), d = p.data
  for (let i = 0; i < d.length; i += 4) d[i + 3] *= Math.min(1, Math.max(0, (105 - (d[i] + d[i + 1] + d[i + 2]) / 3) / 40))
  l.putImageData(p, 0, 0); c.drawImage(lijn, 0, 0)
  return { ...shirt, doek }
}
