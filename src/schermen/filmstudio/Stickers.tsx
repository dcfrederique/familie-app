import { useState, type CSSProperties, type PointerEvent, type RefObject } from 'react'
import { rek, schuif, type Sticker } from '../../lib/filmstudio/film.ts'
import type { Prenten } from '../../lib/filmstudio/prenten.ts'
import { Pad, PADEN } from './delen.tsx'
import { boven, volg } from './slepen.ts'

/** De stickers op het beeld: slepen, met het gele rondje groter maken en draaien, en naar de vuilbak slepen. */
export default function Stickers({ stickers, prenten, gekozen, vast, bak, kies, zet, gooi, raak, elementen }: {
  stickers: Sticker[]; prenten: Prenten; gekozen: number | null
  /** Tijdens het afspelen blijven ze waar ze staan. */
  vast: boolean
  bak: RefObject<HTMLElement | null>
  kies: (id: number | null) => void; zet: (s: Sticker) => void; gooi: (id: number) => void; raak: (boven: boolean) => void
  /** Voor het wiebelen tijdens het afspelen, zonder telkens alles opnieuw te tekenen. */
  elementen: RefObject<Map<number, HTMLElement>>
}) {
  const [los, setLos] = useState<Sticker | null>(null)
  const vlak = (e: PointerEvent) => (e.currentTarget.closest('.fs-stickers') as HTMLElement).getBoundingClientRect()

  function sleep(e: PointerEvent, s: Sticker) {
    if (vast) return
    kies(s.id)
    const r = vlak(e), x0 = e.clientX, y0 = e.clientY
    let nu = s
    volg(e, (m) => { nu = schuif(s, s.x + (m.clientX - x0) / r.width, s.y + (m.clientY - y0) / r.height); setLos(nu); raak(boven(m, bak.current)) },
      (m, gestopt) => { setLos(null); raak(false); if (!gestopt && boven(m, bak.current)) gooi(s.id); else if (nu !== s) zet(nu) })
  }
  function maat(e: PointerEvent, s: Sticker) {
    e.stopPropagation()
    if (vast) return
    const r = vlak(e), mx = r.left + s.x * r.width, my = r.top + s.y * r.height
    const hoek = Math.atan2(e.clientY - my, e.clientX - mx), ver = Math.max(20, Math.hypot(e.clientX - mx, e.clientY - my))
    let nu = s
    volg(e, (m) => { nu = rek(s, s.m * Math.hypot(m.clientX - mx, m.clientY - my) / ver, s.r + Math.atan2(m.clientY - my, m.clientX - mx) - hoek); setLos(nu) }, () => { setLos(null); zet(nu) })
  }

  return (
    <div className="fs-stickers" onPointerDown={(e) => { if (e.target === e.currentTarget) kies(null) }}>
      {stickers.map((v) => {
        const s = los?.id === v.id ? los : v, p = prenten.get(s.prent)
        if (!p) return null
        return (
          <div key={s.id} ref={(el) => { if (el) elementen.current.set(s.id, el); else elementen.current.delete(s.id) }} className={`fs-sticker${s.id === gekozen && !vast ? ' nu' : ''}`}
               style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, height: `${s.m * 100}%`, aspectRatio: `${p.doek.width} / ${p.doek.height}`, rotate: `${s.r}rad` } as CSSProperties} onPointerDown={(e) => sleep(e, v)}>
            <img src={p.url} alt={p.naam} draggable={false} />
            <i className="fs-greep" onPointerDown={(e) => maat(e, v)}><Pad d={PADEN.rek} /></i>
          </div>
        )
      })}
    </div>
  )
}
