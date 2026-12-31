import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Gebruiker } from '../data/gezin.ts'
import { memoryKaarten } from '../data/memory.ts'
import { memoryNiveaus, startNiveaus, type MemoryNiveau } from '../data/spelletjes.ts'
import { useSessie } from '../lib/sessie.tsx'
import { geluid } from '../lib/spelletjes/geluid.ts'
import { dichtdoen, draai, nieuwSpel, parenGevonden, type MemorySpel } from '../lib/spelletjes/memory.ts'
import { gekozenNiveau, niveauBewaren, record, recordBewaren } from '../lib/spelletjes/opslag.ts'
import SpelKader, { Chips } from './SpelKader.tsx'
import StukPrent from './StukPrent.tsx'
import { ThemaFeest } from './ThemaDelen.tsx'
import './memory.css'

export default function Memory() {
  return (
    <SpelKader titel="Memory" kamer="spelen" stuk="memory" terug={(id) => `/kind/${id}/kiezen`}>
      {(kind) => <MemorySpelBord kind={kind} />}
    </SpelKader>
  )
}

function MemorySpelBord({ kind }: { kind: Gebruiker }) {
  const { bron, kinderen } = useSessie()
  const [niveau, setNiveau] = useState<MemoryNiveau>(() =>
    gekozenNiveau(kind.id, 'memory', startNiveaus(kind, kinderen).memory, Object.keys(memoryNiveaus)))
  const n = memoryNiveaus[niveau]
  const [spel, setSpel] = useState<MemorySpel>(() => nieuwSpel(n.paren))
  const [nieuwRecord, setNieuwRecord] = useState(false)
  const begin = useRef(Date.now())
  const klaar = parenGevonden(spel) === n.paren

  function opnieuw(nv = niveau) {
    setSpel(nieuwSpel(memoryNiveaus[nv].paren))
    setNieuwRecord(false)
    begin.current = Date.now()
  }

  // Twee verschillende kaarten even laten zien en dan weer omdraaien.
  useEffect(() => {
    if (spel.open.length < 2) return
    const t = setTimeout(() => setSpel(dichtdoen), 950)
    return () => clearTimeout(t)
  }, [spel.open.length])

  function kies(i: number) {
    const { spel: na, zet } = draai(spel, i)
    if (zet === 'genegeerd') return
    setSpel(na)
    if (zet === 'klaar') {
      setNieuwRecord(recordBewaren(kind.id, `memory-${niveau}`, na.beurten))
      setTimeout(geluid.hoera, 250)
      // Memory levert geen sterren op, maar komt wel in het activiteitlog (telt mee als speeltijd).
      void bron?.activiteitOpslaan(kind.id, 'memory', { paren: n.paren, beurten: na.beurten, niveau },
        (Date.now() - begin.current) / 1000).catch(() => {})
    } else if (zet === 'paar') setTimeout(geluid.paar, 200)
    else geluid.draai()
  }

  const rijen = Math.ceil(n.paren * 2 / n.kolommen)
  const best = record(kind.id, `memory-${niveau}`)
  const lezer = kind.kan_lezen
  const vangst = spel.gevonden.filter((_, j) => j % 2 === 0).map((i) => spel.kaarten[i])
  return (
    <div className="memory">
      <Chips label="Moeilijkheid" opties={memoryNiveaus} gekozen={niveau}
             kies={(nv) => { setNiveau(nv); niveauBewaren(kind.id, 'memory', nv); opnieuw(nv) }} />
      <div className="memory-plek">
        <div className={`memory-raster is-${niveau}`} style={{ '--kol': n.kolommen, '--rij': rijen } as CSSProperties}>
          {spel.kaarten.map((p, i) => {
            const open = spel.open.includes(i) || spel.gevonden.includes(i)
            const [naam, stuk] = memoryKaarten[p]
            return (
              <button key={i} type="button" className={`mkaart${open ? ' open' : ''}${spel.gevonden.includes(i) ? ' paar' : ''}`}
                      aria-label={open ? naam : `Kaart ${i + 1}`} onClick={() => kies(i)}>
                <span className="mkaart-binnen">
                  <span className="mkaart-kant achter" />
                  <span className="mkaart-kant voor">{open && <StukPrent naam={stuk} />}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="memory-zijkant">
        <div className="memory-vangst" role="img" aria-label={`${vangst.length} van ${n.paren} paren gevonden`}>
          {Array.from({ length: n.paren }, (_, i) => (
            <span key={i} className={i < vangst.length ? 'pak' : ''}>{i < vangst.length && <StukPrent naam={memoryKaarten[vangst[i]][1]} />}</span>
          ))}
        </div>
        {lezer && <p className="memory-beurten"><b className="display">{spel.beurten}</b> beurten{best !== null && !klaar && <small>Record: {best}</small>}</p>}
        {klaar && (
          <div className="hoera display"><ThemaFeest />{lezer ? `Alles gevonden!${nieuwRecord && best !== null ? ' Nieuw record!' : ''}` : 'Hoera!'}</div>
        )}
        <button type="button" className="groot-knop" aria-label={klaar ? 'Nog eens spelen' : 'Opnieuw beginnen'} onClick={() => opnieuw()}>
          <svg className="ic" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5" /></svg>
          {lezer && (klaar ? 'Nog eens' : 'Opnieuw')}
        </button>
      </div>
    </div>
  )
}
