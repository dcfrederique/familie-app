import { useEffect, useRef, useState } from 'react'
import ster from '../assets/springland/ster.webp'
import { treinOefeningen, treinZeg, type TreinOefening } from '../data/treinrennen.ts'
import type { Figuurtje } from '../data/figuurtje.ts'
import type { Landschap } from '../lib/treinrennen/tekenen.ts'
import { TreinVeld } from '../lib/treinrennen/veld.ts'
import { maakVragen } from '../lib/treinrennen/vragen.ts'
import { toonPoppetje } from '../lib/springland/poppetje.ts'
import { leesVoor, stopVoorlezen } from '../lib/voorlezen.ts'
import './springen.css'
import './treinrennen.css'

// Treinrennen (docs/treinrennen.md): over de daken van de speelgoedtrein naar de wagon met het juiste antwoord.
// Dit deel weet niets van winkel of activiteitlog (dat doet Treinrennen.tsx), zodat de losse proef het ook gebruikt.
export interface TreinSpeler { naam: string; figuurtje: Figuurtje; lezer: boolean; oefeningen: TreinOefening[]; kroko: boolean }

const LANDSCHAPPEN: Landschap[] = ['weide', 'werkplaats', 'wolken']
export interface Uitslag { klaar: boolean; goed: number; vragen: number; sterren: number; gehaald: number }

/** `begin`: wat het kind de vorige keer koos. `eigenTerug`: het kader rond het spel heeft geen terugknop. */
export default function TreinSpel({ speler, begin, opKeuze, opEinde, eigenTerug = true }: {
  speler: TreinSpeler; begin?: { oefening: TreinOefening; kroko: boolean }; opKeuze?: (oefening: TreinOefening, kroko: boolean) => void
  opEinde?: (oefening: TreinOefening, uitslag: Uitslag, seconden: number) => void; eigenTerug?: boolean
}) {
  const [oefening, setOefening] = useState(begin?.oefening ?? speler.oefeningen[0])
  const [kroko, setKroko] = useState(begin?.kroko ?? speler.kroko)
  const [ritNr, setRitNr] = useState(0)
  if (!ritNr) {
    return (
      <div className="trein-scherm trein-start">
        <div className="spring-einde trein-kaart">
          <h1 className="display">Treinrennen</h1>
          <Held figuurtje={speler.figuurtje} />
          {speler.lezer && <p>Tik op de wagon met het juiste antwoord.</p>}
          <div className="trein-keuzes">
            <Keuze label="Oefenen" opties={speler.oefeningen.map((o) => [o, treinOefeningen[o].naam])} gekozen={oefening} kies={setOefening} />
            <Keuze label="Krokoniet" opties={[['ja', 'Krokoniet jaagt'], ['nee', 'Rustige rit']]} gekozen={kroko ? 'ja' : 'nee'} kies={(k) => setKroko(k === 'ja')} />
          </div>
          <button type="button" className="groot-knop" onClick={() => { opKeuze?.(oefening, kroko); setRitNr(1) }}>
            <svg className="ic" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>Vertrekken
          </button>
        </div>
      </div>
    )
  }
  return <Rit key={ritNr} eigenTerug={eigenTerug} opEinde={(u, sec) => opEinde?.(oefening, u, sec)} speler={speler} oefening={oefening} kroko={kroko} landschap={LANDSCHAPPEN[(ritNr - 1) % LANDSCHAPPEN.length]}
              opnieuw={() => setRitNr(ritNr + 1)} stop={() => setRitNr(0)} />
}

function Keuze<K extends string>({ label, opties, gekozen, kies }: { label: string; opties: [K, string][]; gekozen: K; kies: (k: K) => void }) {
  return (
    <div className="trein-keuze" role="group" aria-label={label}>
      {opties.map(([k, naam]) => <button key={k} type="button" aria-pressed={k === gekozen} onClick={() => kies(k)}>{naam}</button>)}
    </div>
  )
}
/** Het eigen figuurtje, dat al warmloopt. */
function Held({ figuurtje }: { figuurtje: Figuurtje }) {
  const doek = useRef<HTMLCanvasElement>(null)
  useEffect(() => toonPoppetje(doek.current!, figuurtje, () => 1), [figuurtje])
  return <canvas ref={doek} className="trein-held" aria-hidden="true" />
}

function Rit({ speler, oefening, kroko, landschap, eigenTerug, opEinde, opnieuw, stop }: {
  eigenTerug: boolean; opEinde: (uitslag: Uitslag, seconden: number) => void
  speler: TreinSpeler; oefening: TreinOefening; kroko: boolean; landschap: Landschap; opnieuw: () => void; stop: () => void
}) {
  const doek = useRef<HTMLCanvasElement>(null), veld = useRef<TreinVeld | null>(null)
  const [laden, setLaden] = useState<'bezig' | 'klaar' | 'fout'>('bezig')
  const [uitslag, setUitslag] = useState<Uitslag | null>(null)
  const [vragen] = useState(() => maakVragen(oefening))
  /** Voor wie niet kan kijken: de vraag staat ook als tekst in het scherm. */
  const [nr, setNr] = useState(0)
  const [melding, setMelding] = useState('')

  useEffect(() => {
    const zeg = (t: string) => { if (t) leesVoor(t) }
    const vertel = (t: string) => { if (!speler.lezer) zeg(t) }
    let wis = 0, begin = Date.now()
    const v = veld.current = new TreinVeld(doek.current!, {
      figuurtje: speler.figuurtje, vragen, kroko, landschap,
      opGeladen: () => { begin = Date.now(); setLaden('klaar'); zeg(vragen[0].zeg) },
      opFout: () => setLaden('fout'),
      opBord: () => zeg(vragen[Math.min(v.rit.rit.nr, vragen.length - 1)].zeg),
      opGebeurtenis: (g, r) => {
        if (g === 'vraag') { setNr(r.rit.nr); zeg(vragen[r.rit.nr].zeg) }
        if (g === 'fout') vertel(treinZeg.fout)
        if (g === 'kroko') { setMelding('Krokoniet springt op de trein!'); vertel(treinZeg.kroko); wis = window.setTimeout(() => setMelding(''), 2600) }
        if (g === 'klaar' || g === 'op') {
          const u = { klaar: g === 'klaar', goed: r.rit.goedMeteen, vragen: vragen.length, sterren: r.M.spel.sterren, gehaald: r.rit.nr }
          setUitslag(u); opEinde(u, Math.max(1, Math.round((Date.now() - begin) / 1000)))
          vertel(g === 'klaar' ? treinZeg.klaar : treinZeg.op)
        }
      },
    })
    if (import.meta.env.DEV) Object.assign(window, { treinVeld: v })
    return () => { window.clearTimeout(wis); v.stop(); stopVoorlezen(); veld.current = null }
    // één rit per keer: opnieuw maakt een nieuw veld (key)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const bord = vragen[nr].bord
  return (
    <div className="trein-scherm" onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={doek} aria-label="Treinrennen: tik op de wagon met het juiste antwoord" />
      <p className="trein-stil" aria-live="polite">{bord.tekst ?? vragen[nr].zeg}</p>
      {eigenTerug && <button type="button" className="trein-terug" aria-label="Stoppen" onClick={stop}>
        <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </button>}
      {laden !== 'klaar' && <p className="spring-laden" role="status">{laden === 'fout' ? 'De tekeningen laden niet. Ga even terug en probeer opnieuw.' : 'De trein komt eraan...'}</p>}
      {melding && !uitslag && <p className="trein-melding" role="status">{melding}</p>}
      {uitslag && (
        <div className="spring-einde" role="dialog" aria-label={uitslag.klaar ? 'Aangekomen' : 'Gepakt'}>
          <h2 className="display">{uitslag.klaar ? 'Tuut tuut, aangekomen!' : 'Hap! Krokoniet had je.'}</h2>
          <p className="spring-uitslag"><img src={ster} alt="Sterren in het spel" />{uitslag.sterren}</p>
          <p>{uitslag.klaar ? `${uitslag.goed} van de ${uitslag.vragen} meteen juist` : `Je raakte tot vraag ${uitslag.gehaald + 1} van de ${uitslag.vragen}.`}</p>
          <button type="button" className="groot-knop" onClick={opnieuw}>
            <svg className="ic" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" /></svg>Nog een rit
          </button>
          <button type="button" className="groot-knop licht" onClick={stop}>Stoppen</button>
        </div>
      )}
    </div>
  )
}
