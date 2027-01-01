// Het geschilderde figuurtje van een kind: elk stuk een keer uitgesneden en omgekleurd, daarna alleen nog tekenen.
import { blokDelen, blokUiterlijk, type BlokBlad, type BlokDeel, type BlokStuk, type ShirtBasis } from '../../data/blokfiguur.ts'
import { isKleedBlad, zetHoed, zetOpdruk, type Lap } from '../figuurtje/kleed.ts'
import type { Figuurtje } from '../../data/figuurtje.ts'
import { binnenVeelhoek, isBlauw, isBruin, isGlitter, isGrijs, isGroen, isHuid, isOranje, isPaars, isRood, isTurkoois, isWit, maskerVan, rgb, vastAan, verf, type Punten, type Rgb, type Test } from './kleuren.ts'

/** De bladen zijn op deze maat bewaard. */
const BLAD = 5 / 8
/** Een wit shirt met witte opdruk krijgt een donkere opdruk. */
const DONKER: Rgb = [58, 70, 98]
const BASIS: Record<ShirtBasis, Test> = { blauw: isBlauw, oranje: isOranje, rood: isRood, turkoois: isTurkoois, paars: isPaars, groen: isGroen, grijs: isGrijs, bruin: isBruin, glitter: isGlitter }
export type PopDeel = BlokDeel | 'hoofd' | 'romp' | 'slab' | 'bril' | 'cape' | 'ding'
interface Prent { doek: HTMLCanvasElement; ver: HTMLCanvasElement; x: number; y: number; b: number; h: number }
export type BlokPop = Record<BlokDeel | 'hoofd' | 'romp', Prent> & Partial<Record<PopDeel, Prent>>

export function maakBlokPop(f: Figuurtje, bladen: Record<BlokBlad, HTMLImageElement>): BlokPop {
  const u = blokUiterlijk(f), huid = rgb(u.huid), trui = rgb(u.shirtKleur), broek = rgb(u.broekKleur)
  function snij([blad, x, y, b, h, px, py, z]: BlokStuk, kleur?: (p: Punten, naarPunt: (x: number, y: number) => [number, number]) => void, erop?: (p: Lap) => Lap): Prent {
    const im = bladen[blad], los = isKleedBlad(blad), kladje = document.createElement('canvas'), w = kladje.width = los ? im.naturalWidth : Math.round(b * BLAD), hh = kladje.height = los ? im.naturalHeight : Math.round(h * BLAD), c = kladje.getContext('2d', { willReadFrequently: true })!
    c.drawImage(im, los ? 0 : x * BLAD, los ? 0 : y * BLAD, w, hh, 0, 0, w, hh)
    if (kleur) { const p = c.getImageData(0, 0, w, hh); kleur(p, (q, r) => [(q - x) * BLAD, (r - y) * BLAD]); c.putImageData(p, 0, 0) }
    // het kladje staat in het gewone geheugen (snel uitlezen, traag tekenen); de kopie mag naar de videokaart
    const kaal: Lap = { doek: kladje, x: (x - px) * z, y: (y - py) * z, b: b * z, h: h * z }, lap = erop ? erop(kaal) : kaal
    const doek = document.createElement('canvas'); doek.width = lap.doek.width; doek.height = lap.doek.height; doek.getContext('2d')!.drawImage(lap.doek, 0, 0)
    // de arm en het been aan de achterkant zijn iets donkerder
    const ver = document.createElement('canvas'); ver.width = doek.width; ver.height = doek.height
    const v = ver.getContext('2d')!; v.drawImage(doek, 0, 0); v.globalCompositeOperation = 'source-atop'; v.fillStyle = 'rgba(48,30,84,.27)'; v.fillRect(0, 0, ver.width, ver.height)
    return { ...lap, doek, ver }
  }
  const alles = (naar: Rgb) => (p: Punten) => verf(p, maskerVan(p, () => true), naar)
  const mouw = (p: Punten) => { const h = maskerVan(p, isHuid), rest = h.map((v, i) => v || p.data[i * 4 + 3] <= 8 ? 0 : 1); verf(p, h, huid); verf(p, rest, trui) }
  const uit = {} as BlokPop
  uit.gewoon = snij(u.gezicht)
  for (const n of ['blij', 'slaap', 'verbaasd', 'schater'] as const) uit[n] = snij(blokDelen[n])
  for (const n of ['bovenarm', 'mouw'] as const) uit[n] = snij(blokDelen[n], mouw)
  uit.hand = snij(blokDelen.hand, alles(huid)); uit.greep = snij(blokDelen.greep, (p) => { verf(p, maskerVan(p, isHuid), huid); verf(p, maskerVan(p, isBlauw), trui) })
  // broek: het blauw krijgt de gekozen kleur, het geel is blote huid; knopen en stiksels op een slab of rok blijven
  const been = (p: Punten) => { verf(p, maskerVan(p, isHuid), huid); verf(p, maskerVan(p, isBlauw), broek) }, stof = (p: Punten) => verf(p, maskerVan(p, isBlauw), broek)
  uit.heup = snij(u.broek.heup ?? blokDelen.heup, u.broek.heup ? stof : alles(broek))
  uit.dij = snij(u.broek.dij ?? blokDelen.dij, u.broek.dij ? been : alles(broek)); uit.scheen = snij(u.broek.scheen ?? blokDelen.scheen, u.broek.scheen ? been : alles(broek))
  uit.schoen = snij(u.schoen, alles(u.blootsvoets ? huid : rgb(u.schoenKleur)))
  if (u.broek.slab) uit.slab = snij(u.broek.slab, stof)
  for (const n of ['bril', 'cape', 'ding'] as const) { const s = u[n]; if (s) uit[n] = snij(s) }
  uit.romp = snij(u.shirt.stuk, (p) => {
    const [, x, y] = u.shirt.stuk, { blijf, basis, witteOpdruk } = u.shirt
    const stofje = maskerVan(p, BASIS[basis], blijf && ((q, r) => !binnenVeelhoek(x + q / BLAD, y + r / BLAD, blijf)))
    if (witteOpdruk && Math.min(...trui) > 200) verf(p, maskerVan(p, isWit).map((v, i) => v && !stofje[i] ? 1 : 0), DONKER)
    verf(p, stofje, trui)
  }, (p) => (u.opdruk ? zetOpdruk(p, bladen[u.opdruk.blad], u.opdruk, 'schuin') : p))
  uit.hoofd = snij(u.hoofd.stuk, (p, naar) => {
    const [, , , , , nx, ny, z] = u.hoofd.stuk, hoog = 1.26 / z
    // van in het gezicht en in de nek uitgaan: goud op een kroon of helm blijft zo goud
    const vel = vastAan(maskerVan(p, isHuid), p.width, [naar(nx + 30 * hoog, ny - 155 * hoog), naar(nx, ny - 20 * hoog)])
    const h = u.hoofd.haar
    if (h) {
      const vakken = h === 'alles' ? null : h.map(([x, y, b, hh]) => [...naar(x, y), ...naar(x + b, y + hh)])
      const haar = maskerVan(p, u.hoofd.bruin ? isBruin : (r, g, b) => !(u.hoofd.roodBlijft && isRood(r, g, b)), vakken ? (x, y) => vakken.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d) : undefined)
      verf(p, haar.map((v, i) => v && !vel[i] ? 1 : 0), rgb(u.haarKleur))
    }
    verf(p, vel, huid)
  }, (p) => (u.hoed ? zetHoed(p, bladen[u.hoed.blad], u.hoed, 'schuin') : p))
  return uit
}
