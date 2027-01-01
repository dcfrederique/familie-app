// Het geschilderde figuurtje van voren: stukken uitsnijden, omkleuren en in elkaar zetten.
// Dezelfde verf als in Springland (kleuren.ts); de schuine kant staat in springland/blokpop.ts.
import blok from '../../assets/springland/blok.webp'
import delen2 from '../../assets/springland/delen2.webp'
import blokvoor from '../../assets/figuurtje/blokvoor.webp'
import delen2voor from '../../assets/figuurtje/delen2voor.webp'
import hoofden2voor from '../../assets/figuurtje/hoofden2voor.webp'
import truien2voor from '../../assets/figuurtje/truien2voor.webp'
import { isKleedBlad, kleedAdres, zetHoed, zetOpdruk, type Lap } from './kleed.ts'
import type { ShirtBasis } from '../../data/blokfiguur.ts'
import { voorBladen, voorDelen, voorUiterlijk, type VoorBlad, type VoorStuk } from '../../data/blokvoor.ts'
import type { Figuurtje } from '../../data/figuurtje.ts'
import { binnenVeelhoek, isBlauw, isBruin, isGlitter, isGrijs, isGroen, isHuid, isOranje, isPaars, isRood, isTurkoois, isWit, maskerVan, rgb, vastAan, verf, type Punten, type Rgb, type Test } from '../springland/kleuren.ts'

const urls: Partial<Record<VoorBlad, string>> = { blok, delen2, blokvoor, delen2voor, hoofden2voor, truien2voor }
/** De bladen zijn op deze maat bewaard. */
const BLAD = 5 / 8
const DONKER: Rgb = [58, 70, 98]
const BASIS: Record<ShirtBasis, Test> = { blauw: isBlauw, oranje: isOranje, rood: isRood, turkoois: isTurkoois, paars: isPaars, groen: isGroen, grijs: isGrijs, bruin: isBruin, glitter: isGlitter }

/** Een stuk op zijn eigen doekje; x, y, b en h in punten van het figuurtje, met het draaipunt op (0, 0). */
export type VoorPrent = Lap
export type VoorDeel = 'hoofd' | 'gezicht' | 'romp' | 'mouw' | 'hand' | 'benen' | 'schoen' | 'slab' | 'bril' | 'cape' | 'ding'
export type VoorPop = Record<'hoofd' | 'gezicht' | 'romp' | 'mouw' | 'hand' | 'benen' | 'schoen', VoorPrent> & Partial<Record<VoorDeel, VoorPrent>>

const geladen = new Map<VoorBlad, Promise<HTMLImageElement>>()
function laad(naam: VoorBlad) {
  let p = geladen.get(naam)
  if (!p) {
    p = new Promise<HTMLImageElement>((goed, fout) => {
      const im = new Image()
      im.onload = () => goed(im)
      im.onerror = () => { geladen.delete(naam); fout(new Error(`Tekening ${naam} laadt niet`)) }
      im.src = isKleedBlad(naam) ? kleedAdres(naam) : urls[naam]!
    })
    geladen.set(naam, p)
  }
  return p
}

/** Stukken die al geknipt en geverfd zijn: in de kleerkast draagt elk vakje hetzelfde figuurtje met één ander stuk. */
const klaar = new Map<string, VoorPrent>()
const KLAAR_MAX = 160

type Verver = (p: Punten, naar: (x: number, y: number) => [number, number]) => void

export async function maakVoorPop(f: Figuurtje): Promise<VoorPop> {
  const namen = voorBladen(f), beelden = new Map(await Promise.all(namen.map(async (n) => [n, await laad(n)] as const)))
  const u = voorUiterlijk(f), huid = rgb(u.huid), trui = rgb(u.shirtKleur), broek = rgb(u.broekKleur)

  function snij(stuk: VoorStuk, kleuren = '', kleur?: Verver, erop?: (p: VoorPrent) => VoorPrent): VoorPrent {
    const sleutel = `${stuk.join()}|${kleuren}`, al = klaar.get(sleutel)
    if (al) { klaar.delete(sleutel); klaar.set(sleutel, al); return al }
    const [blad, x, y, b, h, px, py, z] = stuk, im = beelden.get(blad)!, los = isKleedBlad(blad), doek = document.createElement('canvas')
    const w = doek.width = los ? im.naturalWidth : Math.round(b * BLAD), hh = doek.height = los ? im.naturalHeight : Math.round(h * BLAD), c = doek.getContext('2d', { willReadFrequently: true })!
    c.drawImage(im, los ? 0 : x * BLAD, los ? 0 : y * BLAD, w, hh, 0, 0, w, hh)
    if (kleur) { const p = c.getImageData(0, 0, w, hh); kleur(p, (q, r) => [(q - x) * BLAD, (r - y) * BLAD]); c.putImageData(p, 0, 0) }
    const kaal = { doek, x: (x - px) * z, y: (y - py) * z, b: b * z, h: h * z }, prent = erop ? erop(kaal) : kaal
    klaar.set(sleutel, prent)
    if (klaar.size > KLAAR_MAX) klaar.delete(klaar.keys().next().value!)
    return prent
  }
  const alles = (naar: Rgb): Verver => (p) => verf(p, maskerVan(p, () => true), naar)
  const los = (stuk?: VoorStuk) => (stuk ? snij(stuk) : undefined)
  const stof: Verver = (p) => verf(p, maskerVan(p, isBlauw), broek)
  const been: Verver = (p) => { verf(p, maskerVan(p, isHuid), huid); verf(p, maskerVan(p, isBlauw), broek) }

  const romp: Verver = (p) => {
    const [, x, y] = u.shirt.stuk, { blijf, basis, witteOpdruk } = u.shirt
    const stofje = maskerVan(p, BASIS[basis], blijf && ((q, r) => !binnenVeelhoek(x + q / BLAD, y + r / BLAD, blijf)))
    if (witteOpdruk && Math.min(...trui) > 200) verf(p, maskerVan(p, isWit).map((v, i) => v && !stofje[i] ? 1 : 0), DONKER)
    verf(p, stofje, trui)
  }
  const hoofd: Verver = (p, naar) => {
    const [, , , , , nx, ny, z] = u.hoofd.stuk
    // vanuit het gezicht en de nek: goud op een kroon of helm blijft zo goud
    const vel = vastAan(maskerVan(p, isHuid), p.width, [naar(nx, ny - 180 / z), naar(nx, ny - 24 / z)])
    const h = u.hoofd.haar
    if (h) {
      const vakken = h === 'alles' ? null : h.map(([x, y, b, hh]) => [...naar(x, y), ...naar(x + b, y + hh)])
      const haar = maskerVan(p, u.hoofd.bruin ? isBruin : (r, g, b) => !(u.hoofd.roodBlijft && isRood(r, g, b)), vakken ? (x, y) => vakken.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d) : undefined)
      verf(p, haar.map((v, i) => v && !vel[i] ? 1 : 0), rgb(u.haarKleur))
    }
    verf(p, vel, huid)
  }
  return {
    hoofd: snij(u.hoofd.stuk, u.huid + u.haarKleur + (u.hoed?.blad ?? ''), hoofd, (p) => (u.hoed ? zetHoed(p, beelden.get(u.hoed.blad)!, u.hoed, 'voor') : p)), gezicht: snij(u.gezicht), romp: snij(u.shirt.stuk, u.shirtKleur + (u.opdruk?.blad ?? ''), romp, (p) => (u.opdruk ? zetOpdruk(p, beelden.get(u.opdruk.blad)!, u.opdruk, 'voor') : p)),
    mouw: snij(voorDelen.mouw, u.shirtKleur, alles(trui)), hand: snij(voorDelen.hand, u.huid, alles(huid)),
    benen: snij(u.broek.benen, u.broekKleur + u.huid, u.broek.effen ? alles(broek) : been),
    schoen: snij(u.schoen, u.blootsvoets ? u.huid : u.schoenKleur, alles(u.blootsvoets ? huid : rgb(u.schoenKleur))),
    slab: u.broek.slab && snij(u.broek.slab, u.broekKleur, stof), bril: los(u.bril), cape: los(u.cape), ding: los(u.ding),
  }
}

/** Vlak van de tekening in de punten van Figuurtje.tsx: iets ruimer dan de volledige uitsnede, voor hoge hoeden. */
export const VLAK = { x: -24, y: -24, b: 248, h: 320 }
const FIJN = 2.2, VOET = 286, SCHAAL = .2

/** Zet het figuurtje recht van voren op één doek. */
function zetInElkaar(p: VoorPop): HTMLCanvasElement {
  const doek = document.createElement('canvas'); doek.width = VLAK.b * FIJN; doek.height = VLAK.h * FIJN
  const c = doek.getContext('2d')!
  c.scale(FIJN, FIJN); c.translate(100 - VLAK.x, VOET - VLAK.y); c.scale(SCHAAL, SCHAAL)
  const op = (x: number, y: number, draai: number, schaal: number, teken: () => void) => { c.save(); c.translate(x, y); c.rotate(draai); c.scale(schaal, schaal); teken(); c.restore() }
  const leg = (q?: VoorPrent) => { if (q) c.drawImage(q.doek, q.x, q.y, q.b, q.h) }
  const arm = (kant: -1 | 1, draai: number, ding?: VoorPrent) => op(132 * kant, -732, -draai * kant, 1, () => {
    if (ding) op(0, 252, draai * kant, 1, () => leg(ding))
    leg(p.mouw); leg(p.hand)
  })
  op(0, -755, 0, 1, () => leg(p.cape))
  op(0, -470, 0, 1, () => leg(p.benen)); leg(p.schoen)
  arm(-1, .12); arm(1, p.ding ? .95 : .12, p.ding)
  op(0, -758, 0, 1, () => { leg(p.hoofd); op(0, -178, 0, .86, () => { leg(p.gezicht); leg(p.bril) }) })
  op(0, -470, 0, 1, () => { leg(p.romp); leg(p.slab) })
  return doek
}

const adressen = new Map<string, Promise<string>>()
const ADRES_MAX = 120
/** Adres van de tekening van dit figuurtje; wordt per uiterlijk één keer gemaakt. */
export function voorAdres(f: Figuurtje): Promise<string> {
  const sleutel = JSON.stringify(f), al = adressen.get(sleutel)
  if (al) return al
  const p = maakVoorPop(f).then((pop) => new Promise<string>((goed, fout) => {
    zetInElkaar(pop).toBlob((b) => (b ? goed(URL.createObjectURL(b)) : fout(new Error('Figuurtje tekenen lukt niet'))))
  }))
  adressen.set(sleutel, p)
  p.catch(() => adressen.delete(sleutel))
  if (adressen.size > ADRES_MAX) {
    const oud = adressen.keys().next().value!, adres = adressen.get(oud)!
    adressen.delete(oud)
    // wie het oude adres nog toont, heeft het beeld al geladen
    window.setTimeout(() => void adres.then((a) => URL.revokeObjectURL(a), () => {}), 30_000)
  }
  return p
}
