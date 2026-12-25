import { useEffect, useId, useState } from 'react'
import { isGeschilderd } from '../data/blokvoor.ts'
import type { Figuurtje as FiguurtjeData } from '../data/figuurtje.ts'
import { tekenFiguurtje, volledigeUitsnede } from '../lib/figuurtje/tekenen.ts'
import { VLAK, voorAdres } from '../lib/figuurtje/voorpop.ts'

interface Props { figuurtje: FiguurtjeData; uitsnede?: string; label?: string; className?: string }

/**
 * Het figuurtje van een kind, geschilderd en recht van voren (docs/startscherm-kamer.md). `uitsnede` toont een deel,
 * bv. alleen het hoofd. De andere soorten (dieren, robot) zijn nog niet geschilderd en blijven getekend.
 */
export default function Figuurtje(props: Props) {
  return props.figuurtje.soort === 'kind' ? <Geschilderd {...props} /> : <GetekendFiguurtje {...props} />
}

function Geschilderd({ figuurtje, uitsnede = volledigeUitsnede, label, className }: Props) {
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

/** De oude lijntekening: voor dieren en robots, en als prentje van een stuk dat nog niet geschilderd is. */
export function GetekendFiguurtje({ figuurtje, uitsnede = volledigeUitsnede, label, className }: Props) {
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
  return isGeschilderd(soort, stuk) ? <Figuurtje figuurtje={met} {...rest} /> : <GetekendFiguurtje figuurtje={met} {...rest} />
}

/** Uitsnede met hoofd en schouders, voor in een rondje. */
export const hoofdUitsnede = '24 -14 152 170'
/** Uitsnede met hoofd en bovenlijf, voor Wie speelt er. */
export const borstbeeldUitsnede = '20 -14 160 200'
