import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import deksel from '../assets/spelen/nieuwjaar-deksel.webp'
import heuvels from '../assets/spelen/nieuwjaar-heuvels.webp'
import pak from '../assets/spelen/nieuwjaar-pak.webp'
import slinger from '../assets/spelen/nieuwjaar-slinger.webp'
import { figuurtjeVan, type Figuurtje as FiguurtjeData } from '../data/figuurtje.ts'
import type { Gebruiker } from '../data/gezin.ts'
import { isNieuwjaar, metCadeaus, nieuwjaarPakje } from '../data/nieuwjaar.ts'
import { zin } from '../data/zinnen.ts'
import type { Bron } from '../lib/bron/types.ts'
import { vandaag } from '../lib/datum.ts'
import { voorAdres } from '../lib/figuurtje/voorpop.ts'
import { klank, wekGeluid } from '../lib/kamers/klank.ts'
import { useSessie } from '../lib/sessie.tsx'
import { maakVuurwerk, type Vuurwerk } from '../lib/vuurwerk.ts'
import { leesVoor } from '../lib/voorlezen.ts'
import Figuurtje from './Figuurtje.tsx'
import './nieuwjaar.css'

const TIKKEN = 3
const SLEUTEL = (kindId: string) => `nieuwjaar-2027:${kindId}`
const gezien = (kindId: string): string[] => { try { return JSON.parse(localStorage.getItem(SLEUTEL(kindId)) ?? '[]') as string[] } catch { return [] } }

/**
 * Het nieuwjaarscadeau (docs/nieuwjaar.md): de server geeft de kleren, dit toestel onthoudt wat al uitgepakt is. Zo ziet het kind
 * het scherm ook als het vandaag al in de app was, en nog eens als er later iets bij komt. `wacht`: nog even geen andere melding tonen.
 */
export function useNieuwjaar(bron: Bron | null, kind: Gebruiker | undefined) {
  const [stand, setStand] = useState<{ wacht: boolean; stukken: string[] }>(() => ({ wacht: isNieuwjaar(vandaag()), stukken: [] }))
  const gevraagd = useRef<string | null>(null)
  useEffect(() => {
    if (!bron || !kind || gevraagd.current === kind.id || !isNieuwjaar(vandaag())) return
    gevraagd.current = kind.id
    const al = gezien(kind.id), pakje = nieuwjaarPakje()
    if (pakje.every((s) => al.includes(s))) return setStand({ wacht: false, stukken: [] })
    bron.nieuwjaarscadeau(kind.id, pakje).then((s) => s.filter((x) => !al.includes(x)), () => [])
      .then((stukken) => setStand({ wacht: stukken.length > 0, stukken }))
  }, [bron, kind])
  const sluit = () => {
    if (kind) try { localStorage.setItem(SLEUTEL(kind.id), JSON.stringify([...new Set([...gezien(kind.id), ...stand.stukken])])) } catch { /* zonder opslag komt het scherm terug */ }
    setStand({ wacht: false, stukken: [] })
  }
  return { ...stand, sluit }
}

/** Beeldvullend feest: drie keer op het pakje tikken, het figuurtje krijgt de feestkleren aan, en tikken in de lucht geeft vuurwerk. */
export default function Nieuwjaar({ kind, stukken, sluit }: { kind: Gebruiker; stukken: string[]; sluit: () => void }) {
  const { bron, herlaad } = useSessie()
  const navigate = useNavigate()
  const [tikken, setTikken] = useState(0)
  const [bezig, setBezig] = useState(false)
  // Het figuurtje van bij het openen: na Meteen aandoen verandert het kind, maar het scherm niet meer.
  const [gewoon] = useState<FiguurtjeData>(() => figuurtjeVan(kind))
  const feest = metCadeaus(gewoon, stukken), open = tikken >= TIKKEN, lezer = kind.kan_lezen
  const doek = useRef<HTMLCanvasElement>(null), vuur = useRef<Vuurwerk | null>(null)

  useEffect(() => {
    vuur.current = maakVuurwerk(doek.current!, matchMedia('(prefers-reduced-motion: reduce)').matches, () => { klank.plof(); klank.ster(Math.floor(Math.random() * 5)) })
    return () => vuur.current?.stop()
  }, [])
  useEffect(() => {
    if (!lezer) leesVoor(`${zin.nieuwjaar} ${zin.nieuwjaarTik}`)
    void voorAdres(metCadeaus(gewoon, stukken)).catch(() => {})
  }, [lezer, gewoon, stukken])

  const knal = () => { wekGeluid(); vuur.current?.schiet(innerWidth * (.15 + Math.random() * .7), innerHeight * (.15 + Math.random() * .25)) }
  const lucht = (e: PointerEvent) => {
    if ((e.target as Element).closest('button')) return
    wekGeluid(); vuur.current?.schiet(e.clientX, Math.min(e.clientY, innerHeight * .6))
  }
  const tik = () => {
    wekGeluid()
    if (tikken + 1 < TIKKEN) klank.hop()
    else { klank.feest(); for (const d of [0, 250, 500]) setTimeout(knal, d); if (!lezer) leesVoor(`${zin.nieuwjaarOpen} ${zin.nieuwjaarVuurwerk}`) }
    setTikken(tikken + 1)
  }
  const aandoen = async () => {
    setBezig(true)
    try { await bron!.figuurtjeBewaren(kind.id, feest); await herlaad(); sluit() }
    // Lukt bewaren niet (bv. geen verbinding), dan kan het in de kleerkast.
    catch { sluit(); navigate(`/kind/${kind.id}/figuurtje?aandoen=${stukken[0]}`) }
  }

  return (
    <div className={`nj${open ? ' nj-open' : ''}`} role="dialog" aria-modal="true" aria-label="Gelukkig nieuwjaar!" onPointerDown={lucht}>
      <div className="nj-sterren" aria-hidden="true" />
      <canvas className="nj-vuur" ref={doek} aria-hidden="true" />
      <img className="nj-heuvels" src={heuvels} alt="" draggable={false} />
      <img className="nj-slinger" src={slinger} alt="" draggable={false} />
      <div className="nj-titel">
        <h2 className="display">Gelukkig nieuwjaar{lezer ? `, ${kind.naam}` : ''}!</h2>
        {lezer && <p className="display" aria-live="polite">{open ? 'Nieuwe feestkleren voor jou! Tik in de lucht voor vuurwerk.' : tikken ? 'Nog een keer!' : 'Tik op je cadeau!'}</p>}
      </div>
      <div className="nj-toneel">
        <div className="nj-pop" key={open ? 'feest' : 'gewoon'}><Figuurtje figuurtje={open ? feest : gewoon} label={open ? 'Jouw figuurtje in feestkleren' : 'Jouw figuurtje'} /></div>
        <button type="button" className="nj-pak" aria-label={open ? 'Vuurwerk uit je cadeau' : 'Maak je cadeau open'} onClick={open ? knal : tik} autoFocus>
          <span className="nj-straal" aria-hidden="true" />
          <span className={tikken && !open ? `nj-doos nj-schud${tikken % 2}` : 'nj-doos'}>
            <img className="nj-onder" src={pak} alt="" draggable={false} />
            <img className="nj-deksel" src={deksel} alt="" draggable={false} />
          </span>
        </button>
      </div>
      <div className="nj-knoppen">
        {open && <>
          <button type="button" className="nj-knop nj-creme" aria-label="Meteen aandoen" disabled={bezig} onClick={() => void aandoen()}>
            <svg className="ic" viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M8 4L3 7l2 5l2-1v9h10v-9l2 1l2-5l-5-3a4 4 0 0 1-8 0z" /></svg>
            {lezer && 'Meteen aandoen'}
          </button>
          <button type="button" className="nj-knop" aria-label="Klaar" disabled={bezig} onClick={sluit}>
            <svg className="ic" viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M5 12l5 5l9-10" /></svg>
            {lezer && 'Klaar'}
          </button>
        </>}
      </div>
    </div>
  )
}
