import dingen from '../assets/kamers/dingen.webp'
import klein from '../assets/kamers/klein.webp'
import knoppen from '../assets/kamers/knoppen.webp'
import leren from '../assets/kamers/leren.webp'
import prikbord from '../assets/kamers/prikbord.webp'
import film from '../assets/kamers/film.webp'
import ster from '../assets/kamers/ster.webp'
import taken from '../assets/kamers/taken.webp'
import trein from '../assets/kamers/trein.webp'
import zelf from '../assets/kamers/zelf.webp'
import { kamerStukken, type KamerBlad } from '../data/kamers.ts'
import { kleineStukken, zelfStukken, type KleinStuk, type Stuk } from '../data/kleineStukken.ts'

const bladen: Record<KamerBlad, string> = { taken, trein, leren, knoppen, prikbord, dingen }

/** Eén geschilderd stuk uit de speelgoedkamers als gewoon beeld, passend in zijn vak; met `vak` als deel van een grotere svg. */
export default function StukPrent({ naam, className, vak }: { naam: Stuk; className?: string; vak?: [x: number, y: number, breed: number, hoog: number] }) {
  if (naam === 'ster' || naam === 'film') return <img className={className} src={naam === 'ster' ? ster : film} alt="" />
  if (naam in kleineStukken) {
    const [x, y, b, h] = kleineStukken[naam as KleinStuk]
    return <svg className={className} viewBox={`${x} ${y} ${b} ${h}`} aria-hidden="true"><svg x={x} y={y} width={b} height={h} viewBox={`${x} ${y} ${b} ${h}`}><image href={klein} width="1200" height="600" /></svg></svg>
  }
  if (naam.startsWith('zelf-')) {
    const n = (zelfStukken as readonly string[]).indexOf(naam.slice(5)), x = (n % 8) * 240, y = Math.floor(n / 8) * 240
    return <svg className={className} viewBox="0 0 240 240" aria-hidden="true"><svg width="240" height="240" viewBox={`${x} ${y} 240 240`}><image href={zelf} width="1920" height={Math.ceil(zelfStukken.length / 8) * 240} /></svg></svg>
  }
  const [blad, x, y, b, h] = kamerStukken[naam as keyof typeof kamerStukken]
  const plaats = vak && { x: vak[0], y: vak[1], width: vak[2], height: vak[3] }
  // Het binnenste vlak knipt de buren op het blad weg, ook als het vak een andere vorm heeft dan het stuk.
  return (
    <svg className={className} {...plaats} viewBox={`0 0 ${b} ${h}`} aria-hidden="true">
      <svg width={b} height={h} viewBox={`${x} ${y} ${b} ${h}`}><image href={bladen[blad]} width="2048" height="1536" /></svg>
    </svg>
  )
}
