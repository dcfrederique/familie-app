// Treinrennen: de tekeningen komen uit Springland en uit de speelgoedkamers; hier komt niets nieuws bij.
import kdingen from '../../assets/kamers/dingen.webp'
import knoppen from '../../assets/kamers/knoppen.webp'
import prikbord from '../../assets/kamers/prikbord.webp'
import taken from '../../assets/kamers/taken.webp'
import trein from '../../assets/kamers/trein.webp'
import { blokBladen } from '../../data/blokfiguur.ts'
import type { Figuurtje } from '../../data/figuurtje.ts'
import { laadBeelden } from '../springland/beelden.ts'
import type { BeeldNaam, Beelden } from '../springland/tekenen.ts'

const kamers = { kdingen, knoppen, prikbord, taken, trein }
export type TreinBeelden = Beelden & Record<keyof typeof kamers, HTMLImageElement>
const uitSpringland: BeeldNaam[] = ['robot', 'dingen', 'level', 'baas', 'bomen', 'potloden', 'grond', 'tafel', 'wereld', 'wolken', 'werkplaats']

const laad = (url: string) => new Promise<HTMLImageElement>((goed, fout) => {
  const im = new Image()
  im.onload = () => goed(im)
  im.onerror = () => fout(new Error('Tekening laadt niet'))
  im.src = url
})
export async function laadTrein(figuurtje: Figuurtje): Promise<TreinBeelden> {
  const [springland, ...rest] = await Promise.all([
    laadBeelden([...uitSpringland, ...(figuurtje.soort === 'robot' ? [] : blokBladen(figuurtje))]),
    ...Object.entries(kamers).map(async ([n, url]) => [n, await laad(url)] as const),
  ])
  return Object.assign(springland, Object.fromEntries(rest)) as TreinBeelden
}
