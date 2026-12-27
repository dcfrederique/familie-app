import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { knip, type Stukje } from '../../lib/filmstudio/film.ts'
import { meet, opnieuwGeopend, spoel } from '../../lib/filmstudio/opname.ts'
import { kiek } from '../../lib/filmstudio/prenten.ts'
import { Pad, PADEN } from './delen.tsx'
import { volg } from './slepen.ts'

const BEELDEN = 10

/** De schaar: de hele opname als strook, met twee grote grepen. Wat ernaast valt, speelt niet mee maar is niet weg. */
export default function Knippen({ stukje, blob, kijk, zet, klaar }: {
  stukje: Stukje; blob: Blob
  /** Toon dit moment groot, terwijl het kind schuift. */
  kijk: (t: number) => void
  zet: (s: Stukje) => void; klaar: () => void
}) {
  const strook = useRef<HTMLDivElement>(null)
  const [beelden, setBeelden] = useState<string[]>([])
  const [los, setLos] = useState<Stukje | null>(null)
  const s = los ?? stukje, { duur } = stukje

  useEffect(() => {
    let weg = false
    void (async () => {
      const v = await opnieuwGeopend(blob)
      try {
        await meet(v)
        for (let i = 0; i < BEELDEN && !weg; i++) { await spoel(v, duur * (i + .5) / BEELDEN); const b = kiek(v, 320); if (!weg) setBeelden((l) => [...l, b]) }
      } finally { URL.revokeObjectURL(v.src) }
    })().catch(() => {})
    return () => { weg = true; setBeelden([]) }
  }, [blob, duur])

  /** Het prentje in de filmstrook verandert mee als het begin eraf is. */
  const af = (n: Stukje) => zet({ ...n, prent: n.van > .3 ? beelden[Math.min(BEELDEN - 1, Math.floor(n.van / duur * BEELDEN))] ?? n.prent : n.prent })
  function schuif(e: PointerEvent, kant: 'van' | 'tot') {
    const b = strook.current!.getBoundingClientRect().width, x0 = e.clientX
    let nu = stukje
    volg(e, (m) => { nu = knip(stukje, kant, stukje[kant] + (m.clientX - x0) / b * duur); setLos(nu); kijk(nu[kant]) }, () => { setLos(null); if (nu !== stukje) af(nu); kijk(nu.van) })
  }
  const greep = (kant: 'van' | 'tot') => (
    <div className={`fs-knipgreep ${kant}`} role="slider" tabIndex={0} aria-label={kant === 'van' ? 'Begin' : 'Einde'} aria-valuemin={0} aria-valuemax={Math.round(duur * 10) / 10} aria-valuenow={Math.round(s[kant] * 10) / 10}
         style={{ left: `${s[kant] / duur * 100}%` }} onPointerDown={(e) => schuif(e, kant)}
         onKeyDown={(e) => { const d = e.key === 'ArrowLeft' ? -.2 : e.key === 'ArrowRight' ? .2 : 0; if (d) { const n = knip(stukje, kant, stukje[kant] + d); af(n); kijk(n[kant]) } }}>
      <Pad d="M9 7v10M15 7v10" g={26} />
    </div>
  )
  return (
    <div className="fs-strook fs-knippen">
      <div className="fs-knipstrook" ref={strook}>
        <div className="fs-beeldjes">{Array.from({ length: BEELDEN }, (_, i) => <span key={i} style={beelden[i] ? { backgroundImage: `url(${beelden[i]})` } : undefined} />)}</div>
        <i className="fs-af" style={{ left: 0, width: `${s.van / duur * 100}%` }} /><i className="fs-af" style={{ right: 0, width: `${(1 - s.tot / duur) * 100}%` }} />
        <i className="fs-houden" style={{ left: `${s.van / duur * 100}%`, right: `${(1 - s.tot / duur) * 100}%` }} />
        {greep('van')}{greep('tot')}
      </div>
      <button type="button" className="fs-knop groen" onClick={klaar} aria-label="Klaar met knippen"><Pad d={PADEN.vink} /></button>
    </div>
  )
}
