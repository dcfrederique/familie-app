import { useEffect, useId, useState } from 'react'
import baksteen from '../assets/huis/baksteen.webp'
import effen from '../assets/huis/effen.webp'
import hout from '../assets/huis/hout.webp'
import pannen from '../assets/huis/pannen.webp'
import steen from '../assets/huis/steen.webp'
import grond from '../assets/springland/grond.webp'
import type { Figuurtje } from '../data/figuurtje.ts'
import { metHuisStuk, type Huis, type HuisCategorieInfo } from '../data/huis.ts'
import { huismaten } from '../data/huismaten.ts'
import { huisUitsnede, sceneUitsnede, tekenHuis, tekenTuinStuk, tuinUitsnede } from '../lib/huis/tekenen.ts'
import { VLAK, voorAdres } from '../lib/figuurtje/voorpop.ts'
import './huis.css'

const tekeningen = import.meta.glob<string>('../assets/tuin/*.webp', { eager: true, query: '?url', import: 'default' })
const beeld = (naam: string) => { const adres = tekeningen[`../assets/tuin/${naam}.webp`]; return adres ? { adres, vak: huismaten[naam] } : undefined }
const verf = { baksteen, hout, steen, effen, pannen }

/** Het huis van een kind: met lucht, tuin en figuurtje, of `kaal` (alleen het huis, voor de kleine prentjes). */
export default function HuisPrent({ huis, kaal = false, figuurtje, label, className = '' }: {
  huis: Huis; kaal?: boolean; figuurtje?: Figuurtje | null; label?: string; className?: string
}) {
  const id = useId()
  const [adres, setAdres] = useState('')
  const sleutel = !kaal && figuurtje ? JSON.stringify(figuurtje) : ''
  useEffect(() => {
    if (!sleutel) return
    let weg = false
    voorAdres(JSON.parse(sleutel) as Figuurtje).then((a) => { if (!weg) setAdres(a) }, () => {})
    return () => { weg = true }
  }, [sleutel])
  return (
    <svg className={`huis-scene${kaal ? '' : ' huis-buiten'} ${className}`} viewBox={kaal ? huisUitsnede(huis.model) : sceneUitsnede(huis.model)}
         preserveAspectRatio={kaal ? undefined : 'xMidYMax meet'}
         role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}
         dangerouslySetInnerHTML={{ __html: tekenHuis(huis, { id: `huis${id}`, kaal, figuurtje: sleutel && !adres ? null : figuurtje, figuurtjeBeeld: sleutel ? { adres, ...VLAK } : undefined, grond, verf, beeld }) }} />
  )
}

/** Eén stuk uit de tuin op een stukje gras. */
export function TuinPrent({ stuk, className = '' }: { stuk: string; className?: string }) {
  return (
    <svg className={`huis-scene ${className}`} viewBox={tuinUitsnede} aria-hidden="true"
         dangerouslySetInnerHTML={{ __html: tekenTuinStuk(stuk, beeld) }} />
  )
}

/** Prentje van één keuze: het eigen huis met die keuze, of voor de tuin alleen dat stuk. */
export function HuisKeuzePrent({ huis, cat, stuk, className }: { huis: Huis; cat: HuisCategorieInfo; stuk: string; className?: string }) {
  if (cat.veld === 'tuin') return <TuinPrent stuk={stuk} className={className} />
  // Bij de extraatjes alleen dat ene, zodat de keuzes van elkaar verschillen.
  const h = cat.veld === 'extra' ? { ...huis, extra: [stuk] } : metHuisStuk(huis, cat, stuk)
  return <HuisPrent huis={h} kaal className={className} />
}
