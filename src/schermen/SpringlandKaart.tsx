import { useEffect, useRef, useState } from 'react'
import type { Figuurtje } from '../data/figuurtje.ts'
import kaart from '../assets/springland/kaart.webp'
import kaart2 from '../assets/springland/kaart2.webp'
import knop from '../assets/springland/knop.webp'
import kroon from '../assets/springland/kroon.webp'
import slot from '../assets/springland/slot.webp'
import tandwiel from '../assets/springland/tandwiel.webp'
import vinkje from '../assets/springland/ster.webp'
import { springlandLevel, springlandVolgorde, springlandWerelden, type SpringlandLevelId, type SpringlandWereld, type SpringlandWereldId } from '../data/springland.ts'
import { toonPoppetje, type Loop } from '../lib/springland/poppetje.ts'

type Punt = readonly [x: number, y: number]
/** Seconden om van het ene plekje naar het volgende te wandelen. */
const STUK = 1.25
const KAART: Record<SpringlandWereldId, string> = { knutselland: kaart, dinovallei: kaart2 }

/** De getekende landkaart van een wereld: het eigen figuurtje wandelt over het pad naar het gekozen level en begint er dan aan. */
export default function SpringlandKaart({ figuurtje, wereld, lezer, plek, meteenNaar, isAf, alles, wielen, opStart, opDicht, opPlek, opWereld }: {
  figuurtje: Figuurtje
  wereld: SpringlandWereld; lezer: boolean
  plek: SpringlandLevelId
  /** Na Volgend level: hier meteen naartoe wandelen. */
  meteenNaar: SpringlandLevelId | null
  isAf: (l: SpringlandLevelId) => boolean
  /** Bij proberen door een ouder staat alles open. */
  alles: boolean
  wielen: (l: SpringlandLevelId) => number
  opStart: (l: SpringlandLevelId) => void; opDicht: () => void; opPlek: (l: SpringlandLevelId) => void
  /** Naar de kaart van een andere wereld varen. */
  opWereld: (w: SpringlandWereldId) => void
}) {
  const { plekken, bochten } = wereld
  const nrVan = (l: SpringlandLevelId) => Math.max(0, plekken.findIndex((p) => p.level === l))
  const isOpen = (l: SpringlandLevelId) => { const i = springlandVolgorde.indexOf(l); return alles || i === 0 || isAf(l) || isAf(springlandVolgorde[i - 1]) }
  const doek = useRef<HTMLCanvasElement>(null), poppetje = useRef<HTMLDivElement>(null)
  const richting = useRef<Loop>(0), bezig = useRef(0), staat = useRef(nrVan(plek))
  const [schudt, setSchudt] = useState<SpringlandLevelId | null>(null)

  const zetNeer = ([x, y]: Punt) => { const p = poppetje.current; if (p) { p.style.left = `${x * 100}%`; p.style.top = `${y * 100}%` } }
  const punt = (i: number): Punt => [plekken[i].x, plekken[i].y]

  useEffect(() => { zetNeer(punt(staat.current)); return toonPoppetje(doek.current!, figuurtje, () => richting.current) /* een keer opzetten */ }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => cancelAnimationFrame(bezig.current), [])

  function wandel(naar: SpringlandLevelId) {
    if (bezig.current) return
    const van = staat.current, tot = nrVan(naar), kant = Math.sign(tot - van) as Loop
    const klaar = () => { bezig.current = 0; richting.current = 0; staat.current = tot; opPlek(naar); opStart(naar) }
    if (!kant || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return klaar()
    const pad: Punt[] = [punt(van)]
    for (let i = van; i !== tot; i += kant) pad.push(...(kant > 0 ? bochten[i] : [...bochten[i - 1]].reverse()), punt(i + kant))
    const lengte = (a: Punt, b: Punt) => Math.hypot((b[0] - a[0]) * 16, (b[1] - a[1]) * 9)
    const stukken = pad.slice(1).map((p, i) => lengte(pad[i], p)), totaal = stukken.reduce((a, b) => a + b, 0)
    const duur = Math.min(3, STUK * Math.abs(tot - van)) * 1000, begin = performance.now()
    richting.current = kant
    const lus = (nu: number) => {
      let rest = Math.min(1, Math.max(0, nu - begin) / duur) * totaal, i = 0
      if (rest >= totaal) { zetNeer(punt(tot)); return klaar() }
      while (rest > stukken[i]) rest -= stukken[i++]
      const k = rest / stukken[i], [a, b] = [pad[i], pad[i + 1]]
      zetNeer([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k])
      bezig.current = requestAnimationFrame(lus)
    }
    bezig.current = requestAnimationFrame(lus)
  }
  useEffect(() => {
    if (!meteenNaar) return
    const t = setTimeout(() => wandel(meteenNaar), 500)
    return () => clearTimeout(t)
  }, [meteenNaar]) // eslint-disable-line react-hooks/exhaustive-deps

  function kies(l: SpringlandLevelId) {
    if (isOpen(l)) return wandel(l)
    setSchudt(l); setTimeout(() => setSchudt(null), 450); opDicht()
  }

  const nr = springlandWerelden.findIndex((w) => w.id === wereld.id)
  const buren = ([[nr - 1, 'terug'], [nr + 1, 'verder']] as const).flatMap(([i, kant]) => springlandWerelden[i] ? [{ w: springlandWerelden[i], kant }] : [])
  const [stoot, setStoot] = useState(false)

  return (
    <div className={`spring-kaart ${wereld.id}`}>
      <div className="spring-land" style={{ backgroundImage: `url(${KAART[wereld.id]})` }}>
        {plekken.map(({ level: l, x, y }) => {
          const lv = springlandLevel(l), open = isOpen(l), af = isAf(l), n = wielen(l)
          return (
            <button key={l} type="button" style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
                    className={`spring-plek${open ? '' : ' dicht'}${af ? ' af' : ''}${open && !af ? ' nieuw' : ''}${schudt === l ? ' schudt' : ''}`}
                    aria-label={`${lv.naam}${open ? '' : ' (nog dicht)'}${af ? ' (uitgespeeld)' : ''}`} onClick={() => kies(l)}>
              <img className="spring-plek-prent" src={!open ? slot : lv.baas ? kroon : af ? vinkje : knop} alt="" draggable={false} />
              <span className="spring-plek-bord">
                {lezer && <b>{lv.naam}</b>}
                {lv.tandwielen.length > 0 && af && (
                  <span className="spring-plek-wielen">{lv.tandwielen.map((_, i) => <img key={i} src={tandwiel} alt="" className={i < n ? '' : 'leeg'} draggable={false} />)}</span>
                )}
              </span>
            </button>
          )
        })}
        <div className="spring-poppetje" ref={poppetje} aria-hidden="true"><canvas ref={doek} /></div>
      </div>
      {buren.map(({ w, kant }) => {
        const open = kant === 'terug' || isOpen(w.plekken[0].level)
        return (
          <button key={w.id} type="button" className={`spring-wereld ${kant} ${w.id}${open ? '' : ' dicht'}${stoot ? ' schudt' : ''}`} aria-label={`Naar ${w.naam}${open ? '' : ' (nog dicht)'}`}
                  onClick={() => { if (open) return opWereld(w.id); setStoot(true); setTimeout(() => setStoot(false), 450); opDicht() }}>
            <span className="spring-wereld-prent" style={{ backgroundImage: `url(${KAART[w.id]})` }} />
            {open
              ? <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d={kant === 'terug' ? 'M20 12H5M11 5l-7 7 7 7' : 'M4 12h15M13 5l7 7-7 7'} /></svg>
              : <img src={slot} alt="" draggable={false} />}
            {lezer && <b>{w.naam}</b>}
          </button>
        )
      })}
    </div>
  )
}
