import dingen from '../assets/kamers/dingen.webp'
import knoppen from '../assets/kamers/knoppen.webp'
import leren from '../assets/kamers/leren.webp'
import prikbord from '../assets/kamers/prikbord.webp'
import ster from '../assets/kamers/ster.webp'
import taken from '../assets/kamers/taken.webp'
import trein from '../assets/kamers/trein.webp'
import { kamerStukken, type KamerBlad, type KamerStuk } from '../data/kamers.ts'

const bladen: Record<KamerBlad, string> = { taken, trein, leren, knoppen, prikbord, dingen }

/** Eén geschilderd stuk uit de speelgoedkamers als gewoon beeld, passend in een vierkant van `maat` punten. */
export default function StukPrent({ naam, className }: { naam: KamerStuk | 'ster'; className?: string }) {
  if (naam === 'ster') return <img className={className} src={ster} alt="" />
  const [blad, x, y, b, h] = kamerStukken[naam]
  // Het binnenste vlak knipt de buren op het blad weg, ook als het vak een andere vorm heeft dan het stuk.
  return (
    <svg className={className} viewBox={`0 0 ${b} ${h}`} aria-hidden="true">
      <svg width={b} height={h} viewBox={`${x} ${y} ${b} ${h}`}><image href={bladen[blad]} width="2048" height="1536" /></svg>
    </svg>
  )
}
