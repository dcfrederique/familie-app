// Het geschilderde figuurtje van een kind: elk stuk een keer uitgesneden en omgekleurd, daarna alleen nog tekenen.
import { blokDelen, blokUiterlijk, type BlokBlad, type BlokDeel, type BlokStuk } from '../../data/blokfiguur.ts'
import type { Figuurtje } from '../../data/figuurtje.ts'
import { isBlauw, isHuid, isOranje, isRood, maskerVan, rgb, vastAan, verf, type Punten, type Rgb } from './kleuren.ts'

/** De bladen zijn op deze maat bewaard. */
const BLAD = 5 / 8
export type PopDeel = BlokDeel | 'hoofd' | 'romp'
interface Prent { doek: HTMLCanvasElement; ver: HTMLCanvasElement; x: number; y: number; b: number; h: number }
export type BlokPop = Record<PopDeel, Prent>

export function maakBlokPop(f: Figuurtje, bladen: Record<BlokBlad, HTMLImageElement>): BlokPop {
  const u = blokUiterlijk(f), huid = rgb(u.huid), trui = rgb(u.shirtKleur), broek = rgb(u.broekKleur)
  function snij([blad, x, y, b, h, px, py, z]: BlokStuk, kleur?: (p: Punten, naarPunt: (x: number, y: number) => [number, number]) => void): Prent {
    const doek = document.createElement('canvas'), w = doek.width = Math.round(b * BLAD), hh = doek.height = Math.round(h * BLAD), c = doek.getContext('2d', { willReadFrequently: true })!
    c.drawImage(bladen[blad], x * BLAD, y * BLAD, w, hh, 0, 0, w, hh)
    if (kleur) { const p = c.getImageData(0, 0, w, hh); kleur(p, (q, r) => [(q - x) * BLAD, (r - y) * BLAD]); c.putImageData(p, 0, 0) }
    // de arm en het been aan de achterkant zijn iets donkerder
    const ver = document.createElement('canvas'); ver.width = w; ver.height = hh
    const v = ver.getContext('2d')!; v.drawImage(doek, 0, 0); v.globalCompositeOperation = 'source-atop'; v.fillStyle = 'rgba(48,30,84,.27)'; v.fillRect(0, 0, w, hh)
    return { doek, ver, x: (x - px) * z, y: (y - py) * z, b: b * z, h: h * z }
  }
  const alles = (naar: Rgb) => (p: Punten) => verf(p, maskerVan(p, () => true), naar)
  const mouw = (p: Punten) => { const h = maskerVan(p, isHuid), rest = h.map((v, i) => v || p.data[i * 4 + 3] <= 8 ? 0 : 1); verf(p, h, huid); verf(p, rest, trui) }
  const uit = {} as BlokPop
  for (const n of ['gewoon', 'blij', 'slaap'] as const) uit[n] = snij(blokDelen[n])
  for (const n of ['bovenarm', 'mouw', 'hand'] as const) uit[n] = snij(blokDelen[n], mouw)
  uit.heup = snij(blokDelen.heup, alles(broek)); uit.dij = snij(blokDelen.dij, alles(broek))
  uit.scheen = snij(blokDelen.scheen, alles(u.korteBroek ? huid : broek))
  uit.schoen = snij(blokDelen.schoen, alles(u.blootsvoets ? huid : rgb(u.schoenKleur)))
  uit.romp = snij(u.shirt.stuk, (p) => verf(p, maskerVan(p, { blauw: isBlauw, oranje: isOranje, rood: isRood }[u.shirt.basis]), trui))
  uit.hoofd = snij(u.hoofd.stuk, (p, naar) => {
    const [, , , , , nx, ny, z] = u.hoofd.stuk, hoog = 1.26 / z
    // van in het gezicht en in de nek uitgaan: goud op een kroon of helm blijft zo goud
    const vel = vastAan(maskerVan(p, isHuid), p.width, [naar(nx + 30 * hoog, ny - 155 * hoog), naar(nx, ny - 20 * hoog)])
    const h = u.hoofd.haar
    if (h) {
      const vakken = h === 'alles' ? null : h.map(([x, y, b, hh]) => [...naar(x, y), ...naar(x + b, y + hh)])
      const haar = maskerVan(p, (r, g, b) => !(u.hoofd.roodBlijft && isRood(r, g, b)), vakken ? (x, y) => vakken.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d) : undefined)
      verf(p, haar.map((v, i) => v && !vel[i] ? 1 : 0), rgb(u.haarKleur))
    }
    verf(p, vel, huid)
  })
  return uit
}
