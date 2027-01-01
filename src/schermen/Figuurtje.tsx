import { useEffect, useId, useState } from 'react'
import { isGeschilderd } from '../data/blokvoor.ts'
import type { Figuurtje as FiguurtjeData } from '../data/figuurtje.ts'
import { spulVan } from '../data/kleren.ts'
import { tekenFiguurtje, volledigeUitsnede } from '../lib/figuurtje/tekenen.ts'
import { VLAK, voorAdres } from '../lib/figuurtje/voorpop.ts'

interface Props { figuurtje: FiguurtjeData; uitsnede?: string; label?: string; className?: string }

/**
 * Het figuurtje van een kind, geschilderd en recht van voren (docs/startscherm-kamer.md). `uitsnede` toont een deel,
 * bv. alleen het hoofd.
 */
export default function Figuurtje({ figuurtje, uitsnede = volledigeUitsnede, label, className }: Props) {
  const [adres, setAdres] = useState('')
  const sleutel = JSON.stringify(figuurtje)
  useEffect(() => {
    let weg = false
    voorAdres(JSON.parse(sleutel) as FiguurtjeData).then((a) => { if (!weg) setAdres(a) }, () => {})
    return () => { weg = true }
  }, [sleutel])
  return (
    <svg className={className} viewBox={uitsnede} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {adres && <image href={adres} x={VLAK.x} y={VLAK.y} width={VLAK.b} height={VLAK.h} />}
    </svg>
  )
}

/** De oude lijntekening, als prentje van een stuk dat nog niet geschilderd is. */
function GetekendFiguurtje({ figuurtje, uitsnede = volledigeUitsnede, label, className }: Props) {
  const id = useId()
  return (
    <svg className={className} viewBox={uitsnede} role={label ? 'img' : undefined} aria-label={label}
         aria-hidden={label ? undefined : true}
         dangerouslySetInnerHTML={{ __html: tekenFiguurtje(figuurtje, `fig${id}`) }} />
  )
}

/** Het figuurtje met één stuk erbij, voor een keuzetegel. Een stuk dat nog niet geschilderd is, toont de oude tekening. */
export function StukVoorbeeld({ soort, stuk, figuurtje, ...rest }: Props & { soort: string; stuk: string }) {
  const met = { ...figuurtje, [soort]: stuk }
  // wat het kind vasthoudt van dichtbij, anders zie je het niet op een kleine tegel
  if (soort === 'extra' && inDeHand(stuk)) return <Figuurtje figuurtje={met} {...rest} uitsnede="124 82 104 128" />
  return isGeschilderd(soort, stuk) ? <Figuurtje figuurtje={met} {...rest} /> : <GetekendFiguurtje figuurtje={met} {...rest} />
}

const inDeHand = (stuk: string) => { const s = spulVan(stuk); return (!!s && 'ding' in s) || ['toverstaf', 'voetbal', 'knuffelbeer', 'verrekijker', 'zaklamp'].includes(stuk) }

/** Uitsnede met hoofd en schouders, voor in een rondje. */
export const hoofdUitsnede = '24 -14 152 170'
/** Uitsnede met hoofd en bovenlijf, voor Wie speelt er. */
export const borstbeeldUitsnede = '20 -14 160 200'
