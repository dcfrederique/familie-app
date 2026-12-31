import { useEffect, useRef, useState } from 'react'
import type { Gebruiker } from '../data/gezin.ts'
import { doolhofNiveaus, doolhofRondes, startDoolhofNiveau, type DoolhofNiveau } from '../data/spelletjes.ts'
import { zin } from '../data/zinnen.ts'
import { useSessie } from '../lib/sessie.tsx'
import {
  boomOpen, hint, huidige, isKlaar, nieuwSpel, route, volgende, zet, type DoolhofSpel, type Vak,
} from '../lib/spelletjes/doolhof.ts'
import { geluid } from '../lib/spelletjes/geluid.ts'
import { gekozenNiveau, niveauBewaren } from '../lib/spelletjes/opslag.ts'
import { leesVoor } from '../lib/voorlezen.ts'
import eekhoorn from '../assets/spelen/eekhoorn.webp'
import herfstboom from '../assets/spelen/herfstboom.webp'
import noot from '../assets/spelen/noot.webp'
import vilt from '../assets/spelen/vilt.webp'
import SpelKader, { Chips, EindKnoppen } from './SpelKader.tsx'
import './doolhof.css'

/** Grootte van één vakje in de tekening (viewBox-eenheden). */
const C = 60

/** Het nootje dat de eekhoorn onderweg opraapt. */
function Noot({ x, y }: { x: number; y: number }) {
  return <image className="doolhof-noot" href={noot} x={x * C + 14} y={y * C + 12} width={32} height={35.2} />
}

/** De boom aan het einde, met een holletje als deur; zolang er nog nootjes liggen, zitten er planken voor. */
function Boom({ x, y, open }: { x: number; y: number; open: boolean }) {
  return (
    <g transform={`translate(${x * C + C / 2} ${y * C + C / 2})`} className={open ? 'doolhof-boom open' : 'doolhof-boom'}>
      <image href={herfstboom} x={-25} y={-28} width={50} height={55} />
      {!open && <g strokeLinecap="round"><path d="M-9 -5L9 9M9 -5L-9 9" stroke="#3B1811" strokeWidth={7} /><path d="M-9 -5L9 9M9 -5L-9 9" stroke="#E9C48E" strokeWidth={3.6} /></g>}
    </g>
  )
}

/** De pluchen eekhoorn, met zijn midden op het midden van het vakje. */
const Eekhoorn = () => <image href={eekhoorn} x={-25} y={-26} width={50} height={50} />

/** Alle hagen als één pad: de rand rondom en de muren ertussen. */
function hagen(d: NonNullable<ReturnType<typeof huidige>>) {
  const b = d.breed * C, h = d.hoog * C
  return `M7 7H${b - 7}V${h - 7}H7Z`
    + d.muurRechts.flatMap((rij, y) => rij.map((w, x) => (w && x < d.breed - 1 ? `M${(x + 1) * C} ${y * C + (y ? 0 : 7)}V${(y + 1) * C - (y < d.hoog - 1 ? 0 : 7)}` : ''))).join('')
    + d.muurOnder.flatMap((rij, y) => rij.map((w, x) => (w && y < d.hoog - 1 ? `M${x * C + (x ? 0 : 7)} ${(y + 1) * C}H${(x + 1) * C - (x < d.breed - 1 ? 0 : 7)}` : ''))).join('')
}

export default function Doolhof() {
  return (
    <SpelKader titel="Doolhof" kamer="spelen" stuk="zelf-doolhof" vol terug={(id) => `/kind/${id}/spelen`} wereldDeur>
      {(kind) => <DoolhofScherm kind={kind} />}
    </SpelKader>
  )
}

function DoolhofScherm({ kind }: { kind: Gebruiker }) {
  const { bron, kinderen } = useSessie()
  const [niveau, setNiveau] = useState<DoolhofNiveau>(() =>
    gekozenNiveau(kind.id, 'doolhof', startDoolhofNiveau(kind, kinderen), Object.keys(doolhofNiveaus)))
  const [spel, setSpel] = useState<DoolhofSpel>(() => nieuwSpel(niveau))
  const spelRef = useRef(spel)
  const [begin, setBegin] = useState(() => Date.now())
  const [danst, setDanst] = useState(false)
  const [tip, setTip] = useState<Vak[]>([])
  const [schud, setSchud] = useState(0)
  // Telt elk nieuw spel, zodat de hint ook opnieuw start als niets anders veranderde.
  const [nummer, setNummer] = useState(0)
  const svg = useRef<SVGSVGElement>(null)
  const ingedrukt = useRef(false)
  const laatsteMuur = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const lezer = kind.kan_lezen
  const d = huidige(spel)
  const af = isKlaar(spel)

  function bewaar(na: DoolhofSpel) { spelRef.current = na; setSpel(na) }
  useEffect(() => { if (!lezer) leesVoor(zin.doolhofUitleg) }, [lezer])
  useEffect(() => () => clearTimeout(timer.current), [])
  // Doet het kind een tijdje niets, dan licht het begin van een goede route op.
  useEffect(() => {
    setTip([])
    if (af || danst) return
    const t = setTimeout(() => setTip(hint(spelRef.current)), 6000)
    return () => clearTimeout(t)
  }, [spel.pos, spel.ronde, af, danst, nummer])

  function opnieuw(nv: DoolhofNiveau = niveau) {
    clearTimeout(timer.current)
    bewaar(nieuwSpel(nv)); setBegin(Date.now()); setDanst(false); setNummer((n) => n + 1)
  }
  function kiesNiveau(nv: DoolhofNiveau) { setNiveau(nv); niveauBewaren(kind.id, 'doolhof', nv); opnieuw(nv) }

  function naar(v: Vak) {
    const nu = spelRef.current
    const doel = huidige(nu)
    if (!doel || danst || (v.x === nu.pos.x && v.y === nu.pos.y)) return
    const weg = route(doel, nu.pos, v)
    // Een vinger die iets sneller is dan de eekhoorn mag een vakje overslaan; verder dan twee vakjes of door een muur telt niet.
    if (!weg.length || weg.length > 2) {
      if (Math.abs(v.x - nu.pos.x) + Math.abs(v.y - nu.pos.y) === 1 && Date.now() - laatsteMuur.current > 500) {
        laatsteMuur.current = Date.now(); geluid.oei(); bewaar({ ...nu, botsing: nu.botsing + 1 })
      }
      return
    }
    // Een vinger die sneller is dan de eekhoorn mag een vakje overslaan: dan doet hij beide stappen.
    for (const stap of weg) if (!doeStap(stap)) break
  }

  /** Eén stap met geluid en gevolgen; geeft terug of de eekhoorn nog verder mag lopen. */
  function doeStap(v: Vak): boolean {
    const uit = zet(spelRef.current, v)
    bewaar(uit.spel)
    if (uit.zet === 'noot') geluid.paar()
    else if (uit.zet === 'dicht') { geluid.oei(); setSchud((n) => n + 1) }
    else if (uit.zet === 'boom') {
      setDanst(true); geluid.hoera()
      timer.current = setTimeout(() => {
        const vol = volgende(spelRef.current)
        bewaar(vol); setDanst(false); setNummer((n) => n + 1)
        if (isKlaar(vol)) {
          if (!lezer) setTimeout(() => leesVoor(zin.doolhofKlaar), 400)
          // Spelletjes leveren geen sterren op, maar komen wel in het activiteitlog (telt mee als speeltijd).
          void bron?.activiteitOpslaan(kind.id, 'doolhof', { niveau }, Math.max(1, Math.round((Date.now() - begin) / 1000))).catch(() => {})
        }
      }, 1500)
    }
    return uit.zet !== 'boom' && uit.zet !== 'dicht'
  }

  function vakOnder(e: React.PointerEvent): Vak | null {
    const el = svg.current
    if (!el || !d) return null
    const r = el.getBoundingClientRect()
    const x = Math.floor(((e.clientX - r.left) / r.width) * d.breed), y = Math.floor(((e.clientY - r.top) / r.height) * d.hoog)
    return x < 0 || y < 0 || x >= d.breed || y >= d.hoog ? null : { x, y }
  }
  function neer(e: React.PointerEvent) {
    ingedrukt.current = true
    svg.current?.setPointerCapture(e.pointerId)
    const v = vakOnder(e); if (v) naar(v)
  }
  function beweeg(e: React.PointerEvent) {
    if (!ingedrukt.current) return
    const v = vakOnder(e); if (v) naar(v)
  }
  function los() { ingedrukt.current = false }

  const open = boomOpen(spel)
  const nootTotaal = d?.noten.length ?? 0

  return (
    <div className="doolhof">
      <Chips label="Niveau" opties={doolhofNiveaus} gekozen={niveau} kies={kiesNiveau} />
      {af ? (
        <div className="doolhof-eind">
          <div className="doolhof-feest" aria-hidden="true"><img src={eekhoorn} alt="" /><img src={herfstboom} alt="" /></div>
          <div className="hoera display">{lezer ? 'De eekhoorn is thuis!' : 'Hoera!'}</div>
          <EindKnoppen kind={kind} opnieuw={() => opnieuw()} />
        </div>
      ) : d && (
        <>
          <div className="doolhof-balk">
            <div className="doolhof-teller" aria-label={`Doolhof ${spel.ronde + 1} van ${doolhofRondes}`}>
              {Array.from({ length: doolhofRondes }, (_, i) => <span key={i} className={i < spel.ronde ? 'af' : i === spel.ronde ? 'nu' : ''} />)}
            </div>
            <div key={schud} className={`doolhof-noten${schud ? ' schud' : ''}`} aria-label={`${spel.gepakt.length} van ${nootTotaal} nootjes`}>
              {d.noten.map((_, i) => (
                <img key={i} src={noot} className={spel.gepakt.includes(i) ? 'pak' : ''} alt="" draggable={false} />
              ))}
            </div>
          </div>
          <svg ref={svg} className="doolhof-veld" viewBox={`0 0 ${d.breed * C} ${d.hoog * C}`} style={{ aspectRatio: `${d.breed} / ${d.hoog}` }}
               onPointerDown={neer} onPointerMove={beweeg} onPointerUp={los} onPointerCancel={los} role="application" aria-label="Doolhof">
            <defs>
              <pattern id="doolhof-vilt" width={130} height={130} patternUnits="userSpaceOnUse"><image href={vilt} width={130} height={130} /></pattern>
              <pattern id="doolhof-vilt-fijn" width={60} height={60} patternUnits="userSpaceOnUse"><image href={vilt} width={60} height={60} /></pattern>
            </defs>
            <rect x={0} y={0} width={d.breed * C} height={d.hoog * C} rx={10} className="doolhof-grond" />
            <rect x={0} y={0} width={d.breed * C} height={d.hoog * C} rx={10} fill="url(#doolhof-vilt)" className="doolhof-stof" />
            {tip.map((v, i) => <circle key={i} cx={v.x * C + C / 2} cy={v.y * C + C / 2} r={9} className="doolhof-spoor" style={{ animationDelay: `${i * 0.2}s` }} />)}
            <g className="doolhof-haag">
              {['schaduw', 'rand', 'haag', 'stof', 'steek'].map((laag) => <path key={laag} d={hagen(d)} className={laag} />)}
            </g>
            <Boom x={d.boom.x} y={d.boom.y} open={open} />
            {d.noten.map((n, i) => (spel.gepakt.includes(i) ? null : <Noot key={i} x={n.x} y={n.y} />))}
            <g className={`doolhof-eek${danst ? ' danst' : ''}`} style={{ transform: `translate(${spel.pos.x * C + C / 2}px, ${spel.pos.y * C + C / 2}px)` }}>
              <Eekhoorn />
            </g>
          </svg>
        </>
      )}
    </div>
  )
}
