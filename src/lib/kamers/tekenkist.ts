// De tekeningen van de kamers op de videokaart zetten, en de bouwstenen waarmee de kamers gemaakt worden.
import { Container, ImageSource, NineSliceSprite, Rectangle, Sprite, Text, Texture, type TextStyleOptions } from 'pixi.js'
import buiten from '../../assets/kamers/buiten.webp'
import dingen from '../../assets/kamers/dingen.webp'
import film from '../../assets/kamers/film.webp'
import kamer from '../../assets/kamers/kamer.webp'
import knoppen from '../../assets/kamers/knoppen.webp'
import leren from '../../assets/kamers/leren.webp'
import maan from '../../assets/kamers/maan.webp'
import slot from '../../assets/springland/slot.webp'
import prikbord from '../../assets/kamers/prikbord.webp'
import ster from '../../assets/kamers/ster.webp'
import taakkamer from '../../assets/kamers/taakkamer.webp'
import taken from '../../assets/kamers/taken.webp'
import trein from '../../assets/kamers/trein.webp'
import { kamerStukken, type KamerBlad, type KamerStuk } from '../../data/kamers.ts'

/** De bladen met losse stukken zijn op deze maat bewaard. */
const BLAD = 5 / 8
const bladen: Record<KamerBlad, string> = { taken, trein, leren, knoppen, prikbord, dingen }
const heel = { buiten, kamer, taakkamer, maan, ster, slot, film }
export type Prent = KamerStuk | keyof typeof heel | 'gloed' | 'straal' | 'rand'

async function haal(url: string) {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`Tekening laadt niet: ${r.status}`)
  return createImageBitmap(await r.blob(), { premultiplyAlpha: 'premultiply' })
}
const bron = (resource: ImageBitmap, resolution = 1) => new ImageSource({ resource, resolution, alphaMode: 'premultiplied-alpha', autoGenerateMipmaps: true, scaleMode: 'linear' })
/** Een los doekje (een geverfd stuk van het figuurtje) als tekening. */
export const vanDoek = (doek: HTMLCanvasElement) => new Texture({ source: new ImageSource({ resource: doek, autoGenerateMipmaps: true, scaleMode: 'linear' }) })

function doekje(w: number, h: number, teken: (c: CanvasRenderingContext2D) => void) {
  const doek = document.createElement('canvas'); doek.width = w; doek.height = h
  teken(doek.getContext('2d')!)
  return vanDoek(doek)
}
/** Zachte lichtvlekken, de zonnestraal door het raam en de donkere rand om het beeld. */
const lichtjes = () => ({
  gloed: doekje(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(.6, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g; c.fillRect(0, 0, 128, 128)
  }),
  straal: doekje(256, 256, (c) => {
    c.filter = 'blur(5px)'
    for (const [a, b] of [[.12, .3], [.36, .52]]) {
      const g = c.createLinearGradient(0, 0, 0, 256)
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.16, 'rgba(255,255,255,.45)'); g.addColorStop(.6, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g; c.beginPath(); c.moveTo(a * 256, 4); c.lineTo(b * 256, 4); c.lineTo((b * 1.25 + .3) * 256, 250); c.lineTo((a * 1.1 + .22) * 256, 250); c.fill()
    }
  }),
  rand: doekje(256, 160, (c) => {
    const g = c.createRadialGradient(128, 74, 50, 128, 80, 165)
    g.addColorStop(0, 'rgba(30,8,20,0)'); g.addColorStop(.55, 'rgba(30,8,20,.1)'); g.addColorStop(1, 'rgba(30,8,20,.72)')
    c.fillStyle = g; c.fillRect(0, 0, 256, 160)
  }),
})

export async function laadTekenkist() {
  const [bladBeelden, heelBeelden] = await Promise.all([
    Promise.all(Object.entries(bladen).map(async ([n, u]) => [n, bron(await haal(u), BLAD)] as const)),
    Promise.all(Object.entries(heel).map(async ([n, u]) => [n, new Texture({ source: bron(await haal(u)) })] as const)),
    document.fonts?.load("800 30px 'Baloo 2'").catch(() => {}),
  ])
  const vel = Object.fromEntries(bladBeelden) as Record<KamerBlad, ImageSource>
  const T = {
    ...Object.fromEntries(heelBeelden), ...lichtjes(),
    ...Object.fromEntries(Object.entries(kamerStukken).map(([n, [b, x, y, w, h]]) => [n, new Texture({ source: vel[b], frame: new Rectangle(x, y, w, h) })])),
  } as Record<Prent, Texture>

  /** Een prent van een bepaalde hoogte, standaard met het ankerpunt onderaan in het midden. */
  const prent = (n: Prent, hoog = 0, ax = .5, ay = 1) => { const s = new Sprite(T[n]); s.anchor.set(ax, ay); if (hoog) s.scale.set(hoog / T[n].height); return s }
  const licht = (kleur: number, straal: number) => { const s = new Sprite(T.gloed); s.anchor.set(.5); s.tint = kleur; s.width = s.height = straal * 2; s.blendMode = 'add'; return s }
  const schaduw = (breed: number, sterk = .5) => { const s = new Sprite(T.gloed); s.anchor.set(.5); s.tint = 0x1c0a10; s.alpha = sterk; s.width = breed; s.height = breed * .22; return s }
  const letter = (text: string, maat: number, fill = 0x4a2414, extra: Partial<TextStyleOptions> = {}) => {
    const s = new Text({ text, resolution: 2.5, style: { fontFamily: ['Baloo 2', 'Nunito', 'sans-serif'], fontWeight: '800', fontSize: maat, fill, align: 'center', lineHeight: maat * 1.05, ...extra } })
    s.anchor.set(.5)
    return s
  }
  /** Schaal waarbij een prent in een vakje van maat m past. */
  const maat = (n: Prent, m: number) => m / Math.max(T[n].width * .92, T[n].height)
  /** Een vlak dat uitrekt zonder dat de randen vervormen. */
  function vlak(n: Prent, rand: number, schaal: number) {
    const s = new NineSliceSprite({ texture: T[n], leftWidth: rand, rightWidth: rand, topHeight: rand, bottomHeight: rand })
    s.scale.set(schaal)
    return { s, zet(x: number, y: number, w: number, h: number) { s.position.set(x, y); s.width = w / s.scale.x; s.height = h / s.scale.y } }
  }
  return {
    T, prent, licht, schaduw, letter, maat, vlak,
    stop() { for (const s of new Set(Object.values(T).map((t) => t.source))) { const r = s.resource as unknown; s.destroy(); if (r instanceof ImageBitmap) r.close() } },
  }
}
export type Tekenkist = Awaited<ReturnType<typeof laadTekenkist>>
export type Vlak = ReturnType<Tekenkist['vlak']>
export const leeg = (c: Container) => { for (const k of c.removeChildren()) k.destroy({ children: true }) }
