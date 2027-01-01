// Springland: de tekeningen laden. Elk blad wordt een keer geladen en daarna hergebruikt.
import bal from '../../assets/springland/bal.webp'
import baas from '../../assets/springland/baas.webp'
import blok from '../../assets/springland/blok.webp'
import blokhoofden from '../../assets/springland/blokhoofden.webp'
import bomen from '../../assets/springland/bomen.webp'
import delen2 from '../../assets/springland/delen2.webp'
import dingen from '../../assets/springland/dingen.webp'
import grond from '../../assets/springland/grond.webp'
import handen from '../../assets/springland/handen.webp'
import hoofden2 from '../../assets/springland/hoofden2.webp'
import level from '../../assets/springland/level.webp'
import potloden from '../../assets/springland/potloden.webp'
import robot from '../../assets/springland/robot.webp'
import tafel from '../../assets/springland/tafel.webp'
import truien2 from '../../assets/springland/truien2.webp'
import wereld from '../../assets/springland/wereld.webp'
import werkplaats from '../../assets/springland/werkplaats.webp'
import wolken from '../../assets/springland/wolken.webp'
import { isKleedBlad, kleedAdres } from '../figuurtje/kleed.ts'
import type { BeeldNaam, Beelden } from './tekenen.ts'

const urls: Partial<Record<BeeldNaam, string>> = { robot, dingen, level, bal, bomen, grond, wereld, wolken, werkplaats, potloden, tafel, baas, blok, blokhoofden, hoofden2, truien2, delen2, handen }
const geladen = new Map<BeeldNaam, Promise<HTMLImageElement>>()

function laad(naam: BeeldNaam) {
  let p = geladen.get(naam)
  if (!p) {
    p = new Promise<HTMLImageElement>((goed, fout) => {
      const im = new Image()
      // meteen uitpakken, anders gebeurt dat pas bij de eerste keer tekenen, midden in het spel
      im.onload = () => { im.decode().catch(() => { /* dan pakt het tekenen hem uit */ }).then(() => goed(im)) }
      im.onerror = () => { geladen.delete(naam); fout(new Error(`Tekening ${naam} laadt niet`)) }
      im.src = isKleedBlad(naam) ? kleedAdres(naam) : urls[naam]!
    })
    geladen.set(naam, p)
  }
  return p
}

/** Alleen de gevraagde bladen zitten erin; de tekenaar gebruikt er geen andere (beeldenVoor in tekenen.ts). */
export async function laadBeelden(namen: BeeldNaam[]) {
  return Object.fromEntries(await Promise.all(namen.map(async (n) => [n, await laad(n)] as const))) as Beelden
}
