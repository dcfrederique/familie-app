import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import './springen.css'

// De knoppen van Springland en Treinrennen: lopen met de linkerduim, springen met de rechterduim.
/** De pijltjes: een vinger mag van links naar rechts schuiven zonder op te tillen. */
export function Pijltjes({ loop }: { loop: (links: boolean, rechts: boolean) => void }) {
  const vingers = useRef(new Map<number, boolean>())
  const [aan, setAan] = useState<[boolean, boolean]>([false, false])
  function meld() {
    const kanten = [...vingers.current.values()], l = kanten.includes(false), r = kanten.includes(true)
    setAan([l, r]); loop(l, r)
  }
  const kant = (e: ReactPointerEvent) => { const v = e.currentTarget.getBoundingClientRect(); return e.clientX > v.left + v.width / 2 }
  const weg = (e: ReactPointerEvent) => { if (vingers.current.delete(e.pointerId)) meld() }
  return (
    <div className="spring-pijlen" role="group" aria-label="Lopen"
         onPointerDown={(e) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* al los */ } vingers.current.set(e.pointerId, kant(e)); meld() }}
         onPointerMove={(e) => { if (vingers.current.has(e.pointerId) && vingers.current.get(e.pointerId) !== kant(e)) { vingers.current.set(e.pointerId, kant(e)); meld() } }}
         onPointerUp={weg} onPointerCancel={weg} onLostPointerCapture={weg}>
      <span className={`spring-knop${aan[0] ? ' aan' : ''}`}><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></span>
      <span className={`spring-knop${aan[1] ? ' aan' : ''}`}><svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></span>
    </div>
  )
}

/** Vasthouden = hoger springen. */
export function SpringKnop({ neer, op }: { neer: () => void; op: () => void }) {
  return (
    <button type="button" className="spring-knop spring-hop" aria-label="Springen"
            onPointerDown={(e) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* al los */ } neer() }}
            onPointerUp={op} onPointerCancel={op} onLostPointerCapture={op}>
      <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6 11l6-6 6 6" /></svg>
    </button>
  )
}
