// De tekening bij een vraag uit de oefening van vandaag: sterren, een klok, een taart, munten of een prent.
import type { ReactNode } from 'react'
import dingen from '../assets/springland/dingen.webp'
import level from '../assets/springland/level.webp'
import baas from '../assets/springland/baas.webp'
import bomen from '../assets/springland/bomen.webp'
import kdingen from '../assets/kamers/dingen.webp'
import knoppen from '../assets/kamers/knoppen.webp'
import prikbord from '../assets/kamers/prikbord.webp'
import ster from '../assets/kamers/ster.webp'
import taken from '../assets/kamers/taken.webp'
import trein from '../assets/kamers/trein.webp'
import { treinPrenten, type TreinPrent } from '../data/treinrennen.ts'
import type { Beeld } from '../lib/oefening/vragen.ts'

const bladen = { dingen, level, baas, bomen, kdingen, knoppen, prikbord, taken, trein }

/** Groepjes sterren, per vijf op een rij: zo zie je vijf in één oogopslag. */
export function Sterren({ aantal }: { aantal: number }) {
  const rijen = Math.ceil(aantal / 5), breed = Math.min(5, aantal) * 50
  return (
    <svg viewBox={`0 0 ${breed} ${rijen * 50}`} className="oef-sterren" style={{ '--n': Math.min(5, aantal) } as React.CSSProperties} role="img" aria-label={`${aantal} ${aantal === 1 ? 'ster' : 'sterren'}`}>
      {Array.from({ length: aantal }, (_, i) => <image key={i} href={ster} x={(i % 5) * 50 + 2} y={Math.floor(i / 5) * 50 + 2} width="46" height="46" />)}
    </svg>
  )
}

function Prent({ naam }: { naam: TreinPrent }) {
  const [blad, x, y, b, h] = treinPrenten[naam]
  // Het binnenste vlak knipt de buren op het blad weg.
  return (
    <svg viewBox={`0 0 ${b} ${h}`} className="oef-prent" role="img" aria-label="De prent bij de vraag">
      <svg aria-hidden="true" width={b} height={h} viewBox={`${x} ${y} ${b} ${h}`}><image href={bladen[blad as keyof typeof bladen]} /></svg>
    </svg>
  )
}

const punt = (graden: number, straal: number) => [100 + Math.sin(graden * Math.PI / 180) * straal, 100 - Math.cos(graden * Math.PI / 180) * straal]

function Klok({ uur, min }: { uur: number; min: number }) {
  const wijzer = (graden: number, lang: number, dik: number, kleur: string) => { const [x, y] = punt(graden, lang); return <line x1="100" y1="100" x2={x} y2={y} stroke={kleur} strokeWidth={dik} strokeLinecap="round" /> }
  return (
    <svg viewBox="0 0 200 200" className="oef-klok" role="img" aria-label="Een klok met wijzers">
      <circle cx="100" cy="100" r="95" fill="#A8643A" /><circle cx="100" cy="100" r="86" fill="#FFF9EA" />
      {Array.from({ length: 60 }, (_, i) => { const [a, b] = punt(i * 6, i % 5 ? 81 : 77), [c, d] = punt(i * 6, 85); return <line key={i} x1={a} y1={b} x2={c} y2={d} stroke="#4A2414" strokeWidth={i % 5 ? 1.2 : 3} /> })}
      {Array.from({ length: 12 }, (_, i) => { const [x, y] = punt((i + 1) * 30, 64); return <text key={i} x={x} y={y} className="oef-cijfer">{i + 1}</text> })}
      {wijzer((uur % 12) * 30 + min / 2, 42, 9, '#4A2414')}{wijzer(min * 6, 54, 5.5, '#C8412B')}<circle cx="100" cy="100" r="7" fill="#4A2414" />
    </svg>
  )
}

function Taart({ deel, geheel }: { deel: number; geheel: number }) {
  return (
    <svg viewBox="0 0 200 200" className="oef-klok" role="img" aria-label="Een taart in gelijke stukken">
      {Array.from({ length: geheel }, (_, i) => {
        const [a, b] = punt(i * 360 / geheel, 92), [c, d] = punt((i + 1) * 360 / geheel, 92)
        return <path key={i} d={`M100 100L${a} ${b}A92 92 0 ${geheel < 2 ? 1 : 0} 1 ${c} ${d}Z`} fill={i < deel ? '#D8503F' : '#FFF1D0'} stroke="#7A3F1E" strokeWidth="4" strokeLinejoin="round" />
      })}
    </svg>
  )
}

function Munten({ munten }: { munten: number[] }) {
  return (
    <div className="oef-munten" role="img" aria-label={munten.map((m) => (m >= 100 ? `${m / 100} euro` : `${m} cent`)).join(', ')}>
      {munten.map((m, i) => m >= 500
        ? <span key={i} className="oef-biljet">{m / 100}<small>euro</small></span>
        : <span key={i} className={`oef-munt ${m >= 100 ? 'm-euro' : 'm-cent'}`} style={{ '--m': m === 200 ? 1 : m === 100 ? .9 : m === 50 ? .94 : m === 20 ? .84 : .74 } as React.CSSProperties}>{m >= 100 ? m / 100 : m}<small>{m >= 100 ? 'euro' : 'cent'}</small></span>)}
    </div>
  )
}

export default function OefenBeeld({ beeld }: { beeld: Beeld }): ReactNode {
  switch (beeld.soort) {
    case 'tel': return <div className="oef-groepen" style={{ '--k': beeld.groepen.reduce((s, n) => s + Math.min(5, n), 0) } as React.CSSProperties}>{beeld.groepen.map((n, i) => <Sterren key={i} aantal={n} />)}</div>
    case 'klok': return <Klok uur={beeld.uur} min={beeld.min} />
    case 'taart': return <Taart deel={beeld.deel} geheel={beeld.geheel} />
    case 'munten': return <Munten munten={beeld.munten} />
    case 'prent': return <Prent naam={beeld.prent} />
  }
}
