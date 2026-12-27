// De stickers als doekjes: hetzelfde beeld in de bak, op het scherm en in het videobestand. Met de eigen figuurtjes van de kinderen.
import dingen from '../../assets/kamers/dingen.webp'
import kleinBlad from '../../assets/kamers/klein.webp'
import ster from '../../assets/kamers/ster.webp'
import taken from '../../assets/kamers/taken.webp'
import { figuurtjeVan, type Figuurtje } from '../../data/figuurtje.ts'
import { filmStickers } from '../../data/filmstudio.ts'
import type { Gebruiker } from '../../data/gezin.ts'
import { kamerStukken, type KamerBlad, type KamerStuk } from '../../data/kamers.ts'
import { kleineStukken, type KleinStuk } from '../../data/kleineStukken.ts'
import { tekenFiguurtje, volledigeUitsnede } from '../figuurtje/tekenen.ts'
import { voorAdres } from '../figuurtje/voorpop.ts'
import { wiebel, type Sticker } from './film.ts'

export interface Prent { id: string; naam: string; doek: HTMLCanvasElement; url: string }
export type Prenten = ReadonlyMap<string, Prent>

const laad = (src: string) => new Promise<HTMLImageElement>((goed, fout) => { const i = new Image(); i.onload = () => goed(i); i.onerror = () => fout(new Error('Een tekening laadt niet')); i.src = src })
const bladen: Partial<Record<KamerBlad, string>> = { dingen, taken }

/** Een figuurtje dat nog niet geschilderd is (een robot, een dino...), krijgt zijn vroegere tekening. */
async function pop(f: Figuurtje) {
  if (f.soort === 'kind') return laad(await voorAdres(f))
  const [, , b, h] = volledigeUitsnede.split(' ').map(Number)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${volledigeUitsnede}" width="${b * 2}" height="${h * 2}">${tekenFiguurtje(f, 'film')}</svg>`
  return laad(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)
}

/** Knipt een stuk uit en haalt de lege rand eraf, zodat een sticker vastzit waar het kind hem ziet. */
function maak(id: string, naam: string, im: HTMLImageElement, vak?: readonly [number, number, number, number]): Prent {
  const [x, y, b, h] = vak ?? [0, 0, im.naturalWidth, im.naturalHeight], f = Math.min(1, 420 / Math.max(b, h))
  const vol = document.createElement('canvas'); vol.width = Math.round(b * f); vol.height = Math.round(h * f)
  const c = vol.getContext('2d', { willReadFrequently: true })!
  c.drawImage(im, x, y, b, h, 0, 0, vol.width, vol.height)
  const { data } = c.getImageData(0, 0, vol.width, vol.height)
  let l = vol.width, r = 0, t = vol.height, o = 0
  for (let q = 0; q < vol.height; q++) for (let p = 0; p < vol.width; p++) if (data[(q * vol.width + p) * 4 + 3] > 20) { l = Math.min(l, p); r = Math.max(r, p + 1); t = Math.min(t, q); o = Math.max(o, q + 1) }
  const doek = document.createElement('canvas'); doek.width = Math.max(1, r - l); doek.height = Math.max(1, o - t)
  doek.getContext('2d')!.drawImage(vol, -l, -t)
  return { id, naam, doek, url: doek.toDataURL('image/webp', .9) }
}

/** Alle stickers, het eigen figuurtje van dit kind eerst. Wat niet laadt, blijft gewoon weg. */
export async function laadPrenten(kind: Gebruiker, kinderen: Gebruiker[]): Promise<Prenten> {
  const beelden = new Map<string, Promise<HTMLImageElement>>(), blad = (url: string) => { let p = beelden.get(url); if (!p) beelden.set(url, p = laad(url)); return p }
  const poppen = [kind, ...kinderen.filter((k) => k.id !== kind.id)].map(async (k) => maak(`pop:${k.id}`, k.naam, await pop(figuurtjeVan(k))))
  const losse = filmStickers.map(async ({ stuk, naam }) => {
    if (stuk === 'ster') return maak(stuk, naam, await blad(ster))
    if (stuk in kleineStukken) return maak(stuk, naam, await blad(kleinBlad), kleineStukken[stuk as KleinStuk])
    const [b, x, y, w, h] = kamerStukken[stuk as KamerStuk], im = await blad(bladen[b]!), f = im.naturalWidth / 2048
    return maak(stuk, naam, im, [x * f, y * f, w * f, h * f])
  })
  const uit = await Promise.allSettled([...poppen, ...losse])
  return new Map(uit.flatMap((r) => (r.status === 'fulfilled' ? [[r.value.id, r.value] as const] : [])))
}

/** Tekent één beeld van de film: het videobeeld vult het vlak, met de stickers erop. `t` = tijd in de film, null = stil. */
export function tekenBeeld(g: CanvasRenderingContext2D, b: number, h: number, bron: CanvasImageSource, bb: number, bh: number, prenten: Prenten, stickers: Sticker[], t: number | null) {
  const f = Math.max(b / bb, h / bh)
  g.drawImage(bron, (b - bb * f) / 2, (h - bh * f) / 2, bb * f, bh * f)
  for (const s of stickers) {
    const p = prenten.get(s.prent)
    if (!p) continue
    const m = s.m * h, w = m * p.doek.width / p.doek.height
    g.save(); g.translate(s.x * b, s.y * h); g.rotate(t === null ? s.r : wiebel(s, t)); g.drawImage(p.doek, -w / 2, -m / 2, w, m); g.restore()
  }
}
/** Een stilstaand prentje van wat een video nu toont. */
export function kiek(v: HTMLVideoElement, b = 480): string {
  const d = document.createElement('canvas'); d.width = b; d.height = Math.round(b * 9 / 16)
  if (v.videoWidth) tekenBeeld(d.getContext('2d')!, d.width, d.height, v, v.videoWidth, v.videoHeight, new Map(), [], null)
  return d.toDataURL('image/jpeg', .8)
}
