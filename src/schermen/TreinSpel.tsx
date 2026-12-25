import { useEffect, useRef, useState } from 'react'
import ster from '../assets/springland/ster.webp'
import { treinOefeningen, type TreinOefening } from '../data/treinrennen.ts'
import type { Figuurtje } from '../data/figuurtje.ts'
import type { Landschap } from '../lib/treinrennen/tekenen.ts'
import { TreinVeld } from '../lib/treinrennen/veld.ts'
import { maakVragen } from '../lib/treinrennen/vragen.ts'
import { toonPoppetje } from '../lib/springland/poppetje.ts'
import { leesVoor, stopVoorlezen } from '../lib/voorlezen.ts'
import { Pijltjes, SpringKnop } from './SpringKnoppen.tsx'
import './treinrennen.css'

// Treinrennen (docs/treinrennen.md): over de daken van de speelgoedtrein naar de wagon met het juiste antwoord.
// Dit is de speelbare proef; het scherm weet niets van sterren, winkel of activiteitlog.
export interface TreinSpeler { naam: string; figuurtje: Figuurtje; lezer: boolean; oefeningen: TreinOefening[]; tikken: boolean; kroko: boolean }

const LANDSCHAPPEN: Landschap[] = ['weide', 'werkplaats', 'wolken']
interface Uitslag { klaar: boolean; goed: number; vragen: number; sterren: number; gehaald: number }

export default function TreinSpel({ speler }: { speler: TreinSpeler }) {
  const [oefening, setOefening] = useState(speler.oefeningen[0])
  const [tikken, setTikken] = useState(speler.tikken)
  const [kroko, setKroko] = useState(speler.kroko)
  const [ritNr, setRitNr] = useState(0)
  if (!ritNr) {
    return (
      <div className="trein-scherm trein-start">
        <div className="spring-einde trein-kaart">
          <h1 className="display">Treinrennen</h1>
          <Held figuurtje={speler.figuurtje} />
          {speler.lezer && <p>{tikken ? 'Tik op de wagon met het juiste antwoord.' : 'Ren over de trein en land op de wagon met het juiste antwoord.'}</p>}
          <div className="trein-keuzes">
            <Keuze label="Oefenen" opties={speler.oefeningen.map((o) => [o, treinOefeningen[o].naam])} gekozen={oefening} kies={setOefening} />
            <Keuze label="Springen" opties={[['zelf', 'Zelf springen'], ['tik', 'Tik op de wagon']]} gekozen={tikken ? 'tik' : 'zelf'} kies={(k) => setTikken(k === 'tik')} />
            <Keuze label="Krokoniet" opties={[['ja', 'Krokoniet jaagt'], ['nee', 'Rustige rit']]} gekozen={kroko ? 'ja' : 'nee'} kies={(k) => setKroko(k === 'ja')} />
          </div>
          <button type="button" className="groot-knop" onClick={() => setRitNr(1)}>
            <svg className="ic" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>Vertrekken
          </button>
        </div>
      </div>
    )
  }
  return <Rit key={ritNr} speler={speler} oefening={oefening} tikken={tikken} kroko={kroko} landschap={LANDSCHAPPEN[(ritNr - 1) % LANDSCHAPPEN.length]}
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

function Rit({ speler, oefening, tikken, kroko, landschap, opnieuw, stop }: {
  speler: TreinSpeler; oefening: TreinOefening; tikken: boolean; kroko: boolean; landschap: Landschap; opnieuw: () => void; stop: () => void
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
    let wis = 0
    const v = veld.current = new TreinVeld(doek.current!, {
      figuurtje: speler.figuurtje, vragen, tikken, kroko, landschap,
      opGeladen: () => { setLaden('klaar'); zeg(vragen[0].zeg) },
      opFout: () => setLaden('fout'),
      opBord: () => zeg(vragen[Math.min(v.rit.rit.nr, vragen.length - 1)].zeg),
      opGebeurtenis: (g, r) => {
        if (g === 'vraag') { setNr(r.rit.nr); zeg(vragen[r.rit.nr].zeg) }
        if (g === 'fout') vertel('Oeps! Kijk nog eens goed.')
        if (g === 'kroko') { setMelding('Krokoniet springt op de trein!'); vertel('Pas op! Krokoniet!'); wis = window.setTimeout(() => setMelding(''), 2600) }
        if (g === 'klaar' || g === 'op') {
          setUitslag({ klaar: g === 'klaar', goed: r.rit.goedMeteen, vragen: vragen.length, sterren: r.M.spel.sterren, gehaald: r.rit.nr })
          vertel(g === 'klaar' ? 'Hoera! De trein is er!' : 'Hap! Probeer nog eens.')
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
      <canvas ref={doek} aria-label={tikken ? 'Treinrennen: tik op de wagon met het juiste antwoord' : 'Treinrennen: loop en spring naar de wagon met het juiste antwoord'} />
      <p className="trein-stil" aria-live="polite">{bord.tekst ?? vragen[nr].zeg}</p>
      <button type="button" className="trein-terug" aria-label="Stoppen" onClick={stop}>
        <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </button>
      {laden !== 'klaar' && <p className="spring-laden" role="status">{laden === 'fout' ? 'De tekeningen laden niet. Ga even terug en probeer opnieuw.' : 'De trein komt eraan...'}</p>}
      {melding && !uitslag && <p className="trein-melding" role="status">{melding}</p>}
      {laden === 'klaar' && !uitslag && !tikken && (
        <>
          <Pijltjes loop={(l, r) => veld.current?.loop(l, r)} />
          <SpringKnop neer={() => veld.current?.spring()} op={() => veld.current?.los()} />
        </>
      )}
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
