import { useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import type { Gebruiker } from '../data/gezin.ts'
import { oefenZeg, vanzelfNiveau } from '../data/oefening.ts'
import type { OefeningStand } from '../lib/bron/types.ts'
import { dagVan, vandaag } from '../lib/datum.ts'
import { dagToeval, maakPlan, nieuweTrappen, vragenVan, type PlanVraag } from '../lib/oefening/plan.ts'
import { useProef } from '../lib/proef.tsx'
import { foutmelding, useSessie } from '../lib/sessie.tsx'
import { geluid } from '../lib/spelletjes/geluid.ts'
import { kanVoorlezen, leesVoor } from '../lib/voorlezen.ts'
import { Ster } from './onderdelen.tsx'
import OefenBeeld, { Sterren } from './OefenBeeld.tsx'
import SpelKader from './SpelKader.tsx'
import StukPrent from './StukPrent.tsx'
import { ThemaFeest } from './ThemaDelen.tsx'
import './oefening.css'

// Oefening van vandaag (docs/oefening.md): elke dag een korte oefening op maat. Wat fout gaat, komt op het einde nog eens,
// en de volgende dagen terug. De server bewaart de antwoorden en geeft één keer per dag de sterren.
export default function Oefening() {
  return (
    <SpelKader titel="Oefening van vandaag" kamer="leren" stuk="bord" terug={(id) => `/kind/${id}`}>
      {(kind) => <Laden key={kind.id} kind={kind} />}
    </SpelKader>
  )
}

/** Haalt de stand één keer op: tijdens het oefenen mag de oefening niet veranderen. */
function Laden({ kind }: { kind: Gebruiker }) {
  const { bron } = useSessie(), proef = useProef()
  const [stand, setStand] = useState<OefeningStand | null>(null), [fout, setFout] = useState('')
  useEffect(() => { bron?.oefening(kind.id).then(setStand, (e: Error) => setFout(foutmelding(e))) }, [bron, kind.id])
  if (fout) return <p className="fout" role="alert">{fout}</p>
  if (!stand) return <p className="leeg">Even laden…</p>
  if (!stand.aan && !proef.actief) return <Navigate to={`/kind/${kind.id}`} replace />
  if (stand.dagen.includes(vandaag()) && !proef.actief) return <Klaar kind={kind} dagen={stand.dagen} />
  return <Oefenen kind={kind} stand={stand} proef={proef.actief} />
}

interface Bezig { plan: PlanVraag[]; nr: number; goed: boolean[]; nogEens: string[] }
const sleutelVan = (kindId: string) => `oefening-${kindId}`
function leesBezig(kindId: string): Bezig | null {
  try { const b = JSON.parse(localStorage.getItem(sleutelVan(kindId)) ?? 'null'); return b?.dag === vandaag() ? b : null } catch { return null }
}
function bewaarBezig(kindId: string, b: Bezig) {
  try { localStorage.setItem(sleutelVan(kindId), JSON.stringify({ ...b, dag: vandaag() })) } catch { /* dan begint het kind opnieuw */ }
}

type Opgeslagen = { sterren: number } | { fout: string } | null

function Oefenen({ kind, stand, proef }: { kind: Gebruiker; stand: OefeningStand; proef: boolean }) {
  const { bron, kinderen } = useSessie()
  const niveau = stand.niveau ?? vanzelfNiveau(kind, kinderen), lezer = kind.kan_lezen
  const [b, setB] = useState<Bezig>(() => (!proef && leesBezig(kind.id)) || {
    plan: maakPlan({ ...stand, niveau, dag: vandaag() }, proef ? Math.random : dagToeval(`${kind.id}|${vandaag()}`)), nr: 0, goed: [], nogEens: [],
  })
  // De keuzes liggen vast per vraag, ook als het kind even weggaat en terugkomt.
  const [vragen] = useState(() => vragenVan(b.plan, dagToeval(`${kind.id}|keuzes|${vandaag()}`)))
  const [invoer, setInvoer] = useState(''), [mis, setMis] = useState<string[]>([])
  const [toon, setToon] = useState<'goed' | 'fout' | 'uitleg' | null>(null)
  const [opgeslagen, setOpgeslagen] = useState<Opgeslagen>(null)
  const begin = useRef(Date.now()), bewaard = useRef(false)

  const totaal = vragen.length + b.nogEens.length, klaar = b.nr >= totaal, extra = b.nr >= vragen.length
  const vraag = klaar ? null : extra ? vragen.find((v) => v.sleutel === b.nogEens[b.nr - vragen.length])! : vragen[b.nr]

  useEffect(() => { if (!proef) bewaarBezig(kind.id, b) }, [b, kind.id, proef])
  // Wie niet leest, hoort elke vraag.
  useEffect(() => {
    if (lezer || !vraag?.zeg) return
    const zin = vraag.zeg, klok = window.setTimeout(() => leesVoor(zin), 350)
    return () => window.clearTimeout(klok)
  }, [b.nr, lezer, vraag?.zeg])

  useEffect(() => {
    if (!klaar || bewaard.current || !bron) return
    bewaard.current = true
    geluid.hoera(); if (!lezer) leesVoor(oefenZeg.klaar)
    const antwoorden = vragen.map((v, i) => ({ sleutel: v.sleutel, trap: v.trap, goed: b.goed[i] ?? false }))
    bron.oefeningOpslaan(kind.id, antwoorden, nieuweTrappen(stand.trappen, antwoorden, niveau), (Date.now() - begin.current) / 1000)
      .then((sterren) => setOpgeslagen({ sterren }), (e: Error) => setOpgeslagen({ fout: foutmelding(e) }))
  }, [klaar, bron, b.goed, kind.id, lezer, niveau, stand.trappen, vragen])

  function verder() {
    setB((q) => ({ ...q, nr: q.nr + 1 })); setInvoer(''); setMis([]); setToon(null)
  }
  function antwoord(waarde: string) {
    if (!vraag || toon === 'goed' || toon === 'uitleg') return
    const goed = waarde === vraag.antwoord
    // enkel het eerste antwoord telt; wat fout ging, komt op het einde nog een keer (hoogstens drie)
    if (!extra && !mis.length) setB((q) => ({ ...q, goed: [...q.goed.slice(0, q.nr), goed], nogEens: goed || q.nogEens.length >= 3 ? q.nogEens : [...q.nogEens, vraag.sleutel] }))
    if (goed) { setToon('goed'); setInvoer(waarde); geluid.hoera(); window.setTimeout(verder, 900); return }
    geluid.oei(); setInvoer(''); setMis([...mis, waarde])
    if (mis.length) { setToon('uitleg'); if (!lezer) leesVoor(vraag.zeg ?? '') } else { setToon('fout'); if (!lezer) leesVoor(oefenZeg.fout) }
  }

  if (!vraag) return <Klaar kind={kind} dagen={[...stand.dagen, vandaag()]} goed={b.goed.filter(Boolean).length} totaal={vragen.length} opgeslagen={opgeslagen} />

  const vast = toon === 'goed' || toon === 'uitleg', typ = (c: string) => { if (!vast && invoer.length < 4) { setInvoer(invoer + c); setToon(null) } }
  const [voor, na] = vraag.tekst.split('?'), open = vraag.som && vraag.tekst.includes('?')
  return (
    <div className="reken oefening">
      <div className="reken-veld">
        <div className="reken-kaart">
          <div className="bolletjes" role="img" aria-label={`Vraag ${b.nr + 1} van ${totaal}`}>
            {Array.from({ length: totaal }, (_, i) => <span key={i} className={i === b.nr ? 'nu' : i < vragen.length && i < b.goed.length ? (b.goed[i] ? 'goed' : 'laat') : i < b.nr ? 'goed' : ''} />)}
          </div>
          {lezer && (extra || vraag.herhaling) && <span className="oef-terug">{extra ? 'Deze doen we nog een keer' : 'Die ken je al: lukt het nu?'}</span>}
          {vraag.beeld && <OefenBeeld beeld={vraag.beeld} />}
          {open ? (
            <div className={`som display${vraag.tekst.length > 11 ? ' lang' : ''}`}>
              {voor && <span>{voor.trim()}</span>}
              <span className={`antwoord ${toon === 'uitleg' ? 'goed' : toon ?? ''}`} aria-live="polite">{vast ? vraag.antwoord : invoer || '?'}</span>
              {na && <span>{na.trim()}</span>}
            </div>
          ) : (
            <div className={`oef-vraag${vraag.soort === 'vraagstuk' || vraag.soort === 'geld' ? ' verhaaltje' : ' display'}`}>
              {lezer && vraag.tekst && <span>{vraag.soort === 'lezen' && vast ? vraag.antwoord.length === 1 ? vraag.tekst.replace('_', vraag.antwoord) : vraag.antwoord : vraag.tekst}</span>}
              {vraag.zeg && kanVoorlezen() && (
                <button type="button" className={`rond${lezer ? '' : ' oef-luister'}`} aria-label="Voorlezen" onClick={() => leesVoor(vraag.zeg!)}>
                  <svg className="ic" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" /></svg>
                </button>
              )}
              {!vraag.keuzes && <span className={`antwoord display ${toon === 'uitleg' ? 'goed' : toon ?? ''}`} aria-live="polite">{vast ? vraag.antwoord : invoer || '?'}</span>}
            </div>
          )}
          <div className={`terugkoppeling ${toon === 'uitleg' ? 'fout' : toon ?? ''}`} aria-live="polite">
            {toon === 'goed' ? 'Goed zo!' : toon === 'fout' ? (lezer ? `Bijna! ${vraag.tip}` : 'Bijna!') : toon === 'uitleg' && lezer ? `Het is ${vraag.antwoord}. ${vraag.tip}` : ''}
          </div>
        </div>

        {toon === 'uitleg' ? (
          <div className="keuzes oef-verder">
            {!lezer && <span className="keuze goed" aria-label={`Het is ${vraag.antwoord}`}>{vraag.keuzeBeeld ? <Sterren aantal={Number(vraag.antwoord)} /> : vraag.antwoord}</span>}
            <button type="button" className="groot-knop" onClick={verder} aria-label="Verder">{lezer && 'Verder'}<svg className="ic" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
          </div>
        ) : vraag.keuzes ? (
          <div className={`keuzes${vraag.keuzeBeeld ? ' oef-beelden' : ''}${vraag.keuzes.some((k) => k.length > 3) ? ' oef-woorden' : ''}`}>
            {vraag.keuzes.map((k) => (
              <button key={k} type="button" disabled={mis.includes(k)} aria-label={vraag.keuzeBeeld ? `${k} sterren` : k}
                      className={`keuze${mis.includes(k) ? ' fout' : ''}${toon === 'goed' && k === vraag.antwoord ? ' goed' : ''}`} onClick={() => antwoord(k)}>
                {vraag.keuzeBeeld ? <Sterren aantal={Number(k)} /> : k}
              </button>
            ))}
          </div>
        ) : (
          <div className="klavier">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((c) => <button key={c} type="button" className="toets" onClick={() => typ(c)}>{c}</button>)}
            <button type="button" className="toets wis" aria-label="Wissen" onClick={() => { if (!vast) { setInvoer(invoer.slice(0, -1)); setToon(null) } }}>
              <svg className="ic" viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><path d="M9 6h11v12H9l-6-6zM12 10l4 4M16 10l-4 4" /></svg>
            </button>
            <button type="button" className="toets" onClick={() => typ('0')}>0</button>
            <button type="button" className="toets ok" aria-label="Controleer" disabled={!invoer} onClick={() => antwoord(String(Number(invoer)))}>OK</button>
          </div>
        )}
      </div>
    </div>
  )
}

const DAGEN = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo']
/** Maandag tot zondag van deze week als 'JJJJ-MM-DD'. */
function dezeWeek(): string[] {
  const nu = new Date(), ma = nu.getDate() - (nu.getDay() + 6) % 7
  return DAGEN.map((_, i) => dagVan(new Date(nu.getFullYear(), nu.getMonth(), ma + i, 12)))
}

function Klaar({ kind, dagen, goed, totaal, opgeslagen }: { kind: Gebruiker; dagen: string[]; goed?: number; totaal?: number; opgeslagen?: Opgeslagen }) {
  const lezer = kind.kan_lezen, sterren = opgeslagen && 'sterren' in opgeslagen ? opgeslagen.sterren : null
  return (
    <div className="reken oefening">
      <div className="reken-kaart oef-klaar">
        <ThemaFeest />
        {lezer ? <h2 className="display klaar-titel">{goed === undefined ? 'Vandaag al klaar!' : 'Klaar voor vandaag!'}</h2> : <StukPrent naam="ster" className="oef-grote-ster" />}
        {lezer && goed !== undefined && <p className="klaar-uitleg">{goed} van {totaal} in één keer goed.{goed < totaal! ? ' De andere komen morgen terug.' : ' Alles juist!'}</p>}
        {opgeslagen && 'fout' in opgeslagen && <p className="fout" role="alert">{opgeslagen.fout} Kom straks nog eens terug, je antwoorden zijn bewaard.</p>}
        {!!sterren && <div className="verdiend" aria-label={`${sterren} sterren erbij`}>{lezer ? <><Ster grootte={34} /><span>{sterren} sterren erbij!</span></> : Array.from({ length: sterren }, (_, i) => <Ster key={i} grootte={40} />)}</div>}
        {sterren === 0 && lezer && <p className="klaar-uitleg">Genoeg sterren voor vandaag. Super gedaan!</p>}
        <div className="oef-week" role="img" aria-label={`Deze week ${dezeWeek().filter((d) => dagen.includes(d)).length} keer geoefend`}>
          {dezeWeek().map((d, i) => <span key={d} className={`${dagen.includes(d) ? 'af' : ''}${d === vandaag() ? ' nu' : ''}`}>{dagen.includes(d) ? <StukPrent naam="ster" /> : <i />}{lezer && DAGEN[i]}</span>)}
        </div>
        {lezer && goed === undefined && <p className="klaar-uitleg">Morgen staat er een nieuwe oefening klaar.</p>}
        <div className="knoppen-rij"><Link to={`/kind/${kind.id}`} className="groot-knop" aria-label="Naar mijn kamer">{lezer ? 'Naar mijn kamer' : <svg className="ic" viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M5 13l5 5L20 7" /></svg>}</Link></div>
      </div>
    </div>
  )
}
