import { useRef, useState, type PointerEvent, type RefObject } from 'react'
import { lengte, type Stukje } from '../../lib/filmstudio/film.ts'
import type { Prenten } from '../../lib/filmstudio/prenten.ts'
import { FilmBeeld } from './delen.tsx'
import { boven, volg } from './slepen.ts'

interface Sleep { van: number; naar: number; dx: number; dy: number; stap: number }

/** De stukjes op de filmstrook: tikken kiest, slepen zet ze in een andere volgorde of gooit ze weg. */
export default function Strook({ stukjes, nu, prenten, vast, bak, kies, verplaats, gooi, raak }: {
  stukjes: Stukje[]; nu: number; prenten: Prenten; vast: boolean; bak: RefObject<HTMLElement | null>
  kies: (nr: number) => void; verplaats: (van: number, naar: number) => void; gooi: (nr: number) => void; raak: (boven: boolean) => void
}) {
  const rij = useRef<HTMLDivElement>(null)
  const [sleep, setSleep] = useState<Sleep | null>(null)

  function pak(e: PointerEvent, van: number) {
    if (vast) return
    kies(van)
    const vakken = [...rij.current!.children].map((k) => k.getBoundingClientRect()), x0 = e.clientX, y0 = e.clientY
    const midden = (i: number) => vakken[i].left + vakken[i].width / 2, stap = vakken.length > 1 ? vakken[1].left - vakken[0].left : 0
    let nuSleep: Sleep | null = null
    volg(e, (m) => {
      const dx = m.clientX - x0, dy = m.clientY - y0
      if (!nuSleep && Math.hypot(dx, dy) < 8) return
      let naar = van
      vakken.forEach((v, i) => { if (i > van && midden(van) + dx > midden(i) - v.width / 3) naar = i; if (i < naar && i < van && midden(van) + dx < midden(i) + v.width / 3) naar = i })
      setSleep(nuSleep = { van, naar, dx, dy, stap }); raak(boven(m, bak.current))
    }, (m, gestopt) => {
      setSleep(null); raak(false)
      if (!nuSleep || gestopt) return
      if (boven(m, bak.current)) gooi(van); else if (nuSleep.naar !== van) verplaats(van, nuSleep.naar)
    })
  }
  const plaats = (i: number) => {
    if (!sleep) return undefined
    if (i === sleep.van) return `translate(${sleep.dx}px, ${sleep.dy}px) rotate(2deg)`
    return `translateX(${i > sleep.van && i <= sleep.naar ? -sleep.stap : i < sleep.van && i >= sleep.naar ? sleep.stap : 0}px)`
  }
  return (
    <div className="fs-clips" ref={rij}>
      {stukjes.map((s, i) => (
        <button key={s.id} type="button" className={`fs-clip${i === nu ? ' nu' : ''}${sleep?.van === i ? ' sleep' : ''}`} style={{ transform: plaats(i), transition: sleep && sleep.van !== i ? 'transform .15s' : undefined }}
                aria-label={`Stukje ${i + 1}, ${Math.max(1, Math.round(lengte(s)))} seconden`} aria-pressed={i === nu} onPointerDown={(e) => pak(e, i)}
                onKeyDown={(e) => {
                  const naar = i + (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0)
                  if (vast) return
                  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); kies(i) } else if (naar !== i && stukjes[naar]) verplaats(i, naar)
                }}>
          <FilmBeeld stukje={s} prenten={prenten} /><b>{Math.max(1, Math.round(lengte(s)))} s</b>
        </button>
      ))}
    </div>
  )
}
