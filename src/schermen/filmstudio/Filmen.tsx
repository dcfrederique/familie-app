import { useCallback, useEffect, useRef, useState } from 'react'
import { MAX_DUUR } from '../../lib/filmstudio/film.ts'
import { neemOp, openCamera, type Opname } from '../../lib/filmstudio/opname.ts'
import { kiek } from '../../lib/filmstudio/prenten.ts'
import { geluid } from '../../lib/spelletjes/geluid.ts'
import { Pad, PADEN } from './delen.tsx'

const wacht = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms) })
const naamVan = (e: unknown) => (e instanceof DOMException ? e.name : '')

/** De camera: tik op de rode knop, 3-2-1, filmen en nog eens tikken om te stoppen (of na vijftien seconden vanzelf). */
export default function Filmen({ lezer, klaar, weg, meld }: { lezer: boolean; klaar: (blob: Blob, duur: number, prent: string) => void; weg: () => void; meld: (tekst: string) => void }) {
  const video = useRef<HTMLVideoElement>(null), stroom = useRef<MediaStream | null>(null), opname = useRef<Opname | null>(null), leeft = useRef(true), bezig = useRef(false)
  const [kant, setKant] = useState<'environment' | 'user'>('environment')
  const [spiegel, setSpiegel] = useState(false)
  const [open, setOpen] = useState(false)
  const [tel, setTel] = useState(0)
  const [duur, setDuur] = useState<number | null>(null)

  const sluit = useCallback(() => { stroom.current?.getTracks().forEach((t) => t.stop()); stroom.current = null }, [])
  useEffect(() => {
    let stop = false
    leeft.current = true; setOpen(false)
    void (async () => {
      try {
        const s = await openCamera(kant)
        if (stop) return s.getTracks().forEach((t) => t.stop())
        stroom.current = s
        const v = video.current!
        v.srcObject = s; setSpiegel((s.getVideoTracks()[0].getSettings().facingMode ?? kant) === 'user')
        await v.play()
        if (!stop) setOpen(true)
      } catch (e) {
        if (stop) return
        // Een tablet met één camera: gewoon die van daarnet blijven gebruiken.
        if (kant === 'user' && naamVan(e) !== 'NotAllowedError') return setKant('environment')
        weg()
        meld(naamVan(e) === 'NotAllowedError' || !navigator.mediaDevices ? 'De camera mag nog niet meedoen. Vraag aan mama of papa om ze toe te laten.' : 'De camera start niet. Vraag even hulp aan mama of papa.')
      }
    })()
    return () => { stop = true; sluit() }
    // `weg` en `meld` horen bij het scherm eronder en veranderen niets aan de camera.
  }, [kant, sluit])
  useEffect(() => {
    const verborgen = () => { if (document.hidden) { if (opname.current) opname.current.stop(); else weg() } }
    document.addEventListener('visibilitychange', verborgen)
    return () => { document.removeEventListener('visibilitychange', verborgen) }
  }, [weg])
  useEffect(() => () => { leeft.current = false; opname.current?.stop() }, [])

  async function film() {
    if (opname.current) { opname.current.stop(); return }
    const bron = stroom.current
    if (bezig.current || !open || !bron) return
    bezig.current = true
    try {
      for (const n of [3, 2, 1]) { setTel(n); geluid.toon(440); await wacht(750); if (!leeft.current) return }
      setTel(0)
      const neemt = opname.current = neemOp(bron, 2_500_000), start = performance.now(), v = video.current!
      const hoeLang = () => Math.min(MAX_DUUR, (performance.now() - start) / 1000)
      let prent = kiek(v), beter = false
      const klok = setInterval(() => {
        const d = hoeLang()
        setDuur(d)
        // Na een halve seconde staat de camera stil: dat beeld komt op de strook.
        if (!beter && d > .6) { beter = true; prent = kiek(v) }
        if (d >= MAX_DUUR) neemt.stop()
      }, 100)
      // Valt de camera weg (een oproep, een andere app), dan houden we wat er al gefilmd is.
      bron.getVideoTracks()[0].addEventListener('ended', () => neemt.stop(), { once: true })
      let blob: Blob
      try { blob = await neemt.klaar } finally { clearInterval(klok); opname.current = null }
      const lang = hoeLang()
      if (!leeft.current) return
      setDuur(null)
      if (lang >= .5) klaar(blob, lang, prent)
    } catch { if (leeft.current) { weg(); meld('Filmen lukt niet op deze tablet. Vraag even hulp aan mama of papa.') } } finally { bezig.current = false }
  }

  return (
    <>
      <div className="fs-beeldvak fs-boven">
        <div className="fs-beeld">
          <video ref={video} playsInline muted className={`aan${spiegel ? ' spiegel' : ''}`} />
          {tel > 0 && <div className="fs-tel" aria-live="assertive">{tel}</div>}
          {duur === null && !tel && (
            <>
              <button type="button" className="fs-knop links-boven" onClick={weg} aria-label="Stoppen met filmen"><Pad d={PADEN.kruis} /></button>
              <button type="button" className="fs-knop rechts-boven" disabled={!open} onClick={() => setKant((k) => (k === 'user' ? 'environment' : 'user'))} aria-label="Andere camera"><Pad d={PADEN.draai} /></button>
            </>
          )}
        </div>
      </div>
      <div className="fs-strook fs-boven fs-filmstrook">
        <button type="button" className={`fs-rec${duur !== null ? ' neemt' : ''}`} disabled={!open || tel > 0} onClick={film} aria-label={duur !== null ? 'Stoppen' : 'Opnemen'}>
          <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" style={{ strokeDashoffset: 289 * (1 - (duur ?? 0) / MAX_DUUR) }} /></svg><span />
        </button>
        {lezer && <p>{duur !== null ? 'Tik nog eens om te stoppen.' : tel ? 'Klaar?' : 'Tik op de rode knop en film maar.'}</p>}
      </div>
    </>
  )
}
