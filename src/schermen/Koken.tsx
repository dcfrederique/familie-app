import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { Gebruiker } from '../data/gezin.ts'
import { ingredienten, recepten, type ReceptSleutel } from '../data/recepten.ts'
import { useSessie } from '../lib/sessie.tsx'
import { geluid } from '../lib/spelletjes/geluid.ts'
import { doeErin, hoekVerschil, kookNiveaus, nieuweBestelling, ROER_RONDES, type Bestelling, type KookNiveau } from '../lib/spelletjes/koken.ts'
import { gekozenNiveau, niveauBewaren } from '../lib/spelletjes/opslag.ts'
import { leesVoor } from '../lib/voorlezen.ts'
import SpelKader, { Chips, EindKnoppen } from './SpelKader.tsx'
import { zin } from '../data/zinnen.ts'
import lepelPrent from '../assets/spelen/lepel.webp'
import panLeeg from '../assets/spelen/pan.webp'
import panVol from '../assets/spelen/pan-vol.webp'
import './koken.css'

export default function Koken() {
  return (
    <SpelKader titel="Koken" kamer="spelen" stuk="bordEten" terug={(id) => `/kind/${id}/spelen`} vol>
      {(kind) => <Keuken kind={kind} />}
    </SpelKader>
  )
}

const VINK = 'M5 12l5 5L20 7'
const alleIngredienten = Object.keys(ingredienten)

const beelden = import.meta.glob<string>('../assets/spelen/{eten,gerecht}-*.webp', { eager: true, import: 'default' })
const etenPrent = (id: string) => beelden[`../assets/spelen/eten-${id}.webp`]
const gerechtPrent = (r: ReceptSleutel) => beelden[`../assets/spelen/gerecht-${r}.webp`]

function Ingredient({ id }: { id: string }) {
  return <img className="eten" src={etenPrent(id)} alt="" draggable={false} />
}

/** De pan met wat er al in zit. `draai` laat alles meedraaien met het roeren. */
function Pan({ erin, draai = 0 }: { erin: string[]; draai?: number }) {
  const plekken = erin.map((id, i) => ({ id, a: (i / Math.max(1, erin.length)) * Math.PI * 2 + draai }))
  return (
    <svg viewBox="0 0 300 210" className="pan" aria-hidden="true">
      <image href={erin.length ? panVol : panLeeg} width="300" height="210" />
      {plekken.map(({ id, a }) => (
        <g key={id} transform={`translate(${144 + Math.cos(a) * 66 - 24} ${74 + Math.sin(a) * 9 - 32})`}>
          <image className="in-pan" href={etenPrent(id)} width="48" height="48" />
        </g>
      ))}
    </svg>
  )
}

function Keuken({ kind }: { kind: Gebruiker }) {
  const { bron } = useSessie()
  const lezer = kind.kan_lezen
  const [niveau, setNiveau] = useState<KookNiveau>(() => gekozenNiveau(kind.id, 'koken', lezer ? 'groot' : 'klein', Object.keys(kookNiveaus)))
  const [recept, setRecept] = useState<ReceptSleutel | null>(null)
  const [bestelling, setBestelling] = useState<Bestelling | null>(null)
  const [fase, setFase] = useState<'kiezen' | 'verzamelen' | 'roeren' | 'klaar'>('kiezen')
  const [verborgen, setVerborgen] = useState(false)
  const [schudt, setSchudt] = useState<string | null>(null)
  const [geroerd, setGeroerd] = useState(0)
  const [lepel, setLepel] = useState<{ x: number; y: number } | null>(null)
  const roerVlak = useRef<HTMLDivElement>(null)
  const vorigeHoek = useRef<number | null>(null)
  const begin = useRef(Date.now())
  const geluidKlok = useRef(0)

  useEffect(() => {
    if (lezer) return
    if (fase === 'kiezen') leesVoor(zin.kokenKiezen)
    if (fase === 'verzamelen') leesVoor(zin.kokenZoeken)
    if (fase === 'roeren') leesVoor(zin.kokenRoeren)
  }, [fase, lezer])

  // Chef: het kaartje verdwijnt na een paar tellen.
  useEffect(() => {
    const na = kookNiveaus[niveau].verbergNa
    if (fase !== 'verzamelen' || na === null) return
    const t = window.setTimeout(() => setVerborgen(true), na * 1000)
    return () => window.clearTimeout(t)
  }, [fase, niveau, recept])

  function kiesRecept(r: ReceptSleutel) {
    setRecept(r)
    setBestelling(nieuweBestelling(recepten[r].ingredienten, alleIngredienten, niveau))
    setVerborgen(false)
    setGeroerd(0)
    setFase('verzamelen')
    begin.current = Date.now()
    if (!lezer) leesVoor(recepten[r].naam)
  }

  function pak(id: string) {
    if (!bestelling) return
    const { bestelling: na, zet } = doeErin(bestelling, id)
    setBestelling(na)
    if (!lezer) leesVoor(ingredienten[id].naam)
    if (zet === 'fout') {
      geluid.oei()
      setSchudt(id)
      window.setTimeout(() => setSchudt(null), 450)
    } else if (zet === 'goed') geluid.paar()
    else if (zet === 'klaar') {
      geluid.hoera()
      window.setTimeout(() => setFase('roeren'), 700)
    }
  }

  function roer(e: PointerEvent<HTMLDivElement>) {
    const r = roerVlak.current!.getBoundingClientRect()
    const x = e.clientX - r.left, y = e.clientY - r.top
    setLepel({ x, y })
    if (!e.buttons && e.pointerType === 'mouse') { vorigeHoek.current = null; return }
    const hoek = Math.atan2(y - r.height * 0.42, x - r.width / 2)
    if (vorigeHoek.current !== null) {
      const totaal = geroerd + Math.abs(hoekVerschil(vorigeHoek.current, hoek))
      setGeroerd(totaal)
      if (Date.now() - geluidKlok.current > 300) { geluidKlok.current = Date.now(); geluid.draai() }
      if (totaal >= ROER_RONDES * 2 * Math.PI) klaar()
    }
    vorigeHoek.current = hoek
  }

  function klaar() {
    if (!recept) return
    setFase('klaar')
    vorigeHoek.current = null
    geluid.hoera()
    if (!lezer) leesVoor(recepten[recept].zeg)
    // Een spelletje: geen sterren, wel in het activiteitlog voor de ouders.
    void bron?.activiteitOpslaan(kind.id, 'koken', { titel: recepten[recept].naam, niveau },
      (Date.now() - begin.current) / 1000).catch(() => {})
  }

  if (fase === 'kiezen' || !recept || !bestelling) {
    return (
      <div className="dier-keuze">
        <Chips label="Moeilijkheid" opties={kookNiveaus} gekozen={niveau} kies={(n) => { setNiveau(n); niveauBewaren(kind.id, 'koken', n) }} />
        {lezer && <h2 className="display">Wat ga je koken?</h2>}
        <div className="dier-rij">
          {(Object.keys(recepten) as ReceptSleutel[]).map((r) => (
            <button key={r} type="button" className="dier-knop recept-knop" aria-label={recepten[r].naam} onClick={() => kiesRecept(r)}>
              <img src={gerechtPrent(r)} alt="" draggable={false} />
              {lezer && <span className="display">{recepten[r].naam}</span>}
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (fase === 'klaar') {
    return (
      <div className="dier-keuze kook-klaar">
        <img src={gerechtPrent(recept)} className="gerecht" alt={recepten[recept].naam} />
        {lezer && <h2 className="display klaar-titel">{recepten[recept].zeg}</h2>}
        <EindKnoppen kind={kind} opnieuw={() => setFase('kiezen')} />
      </div>
    )
  }

  if (fase === 'roeren') {
    const deel = Math.min(1, geroerd / (ROER_RONDES * 2 * Math.PI))
    return (
      <div className="kook-roeren">
        {lezer && <p className="was-uitleg">Roer {ROER_RONDES} keer rond in de pan!</p>}
        <div ref={roerVlak} className="roer-vlak" onPointerMove={roer} onPointerDown={roer}
             onPointerUp={() => { vorigeHoek.current = null }} onPointerLeave={() => { vorigeHoek.current = null; setLepel(null) }}>
          <Pan erin={bestelling.erin} draai={geroerd} />
          {lepel && (
            <img className="lepel" src={lepelPrent} style={{ left: lepel.x - 28, top: lepel.y - 128 }} alt="" />
          )}
        </div>
        <div className="spel-balk groot" role="img" aria-label={`${Math.round(deel * 100)} procent geroerd`}>
          <span style={{ width: `${Math.round(deel * 100)}%` }} />
        </div>
      </div>
    )
  }

  return (
    <div className="kook">
      <div className="recept-kaart" aria-label={`Recept: ${recepten[recept].naam}`}>
        {lezer && <h2 className="display">{recepten[recept].naam}</h2>}
        <div className="recept-lijst">
          {bestelling.nodig.map((id) => {
            const erin = bestelling.erin.includes(id)
            return (
              <span key={id} className={`recept-ding${erin ? ' erin' : ''}`} aria-label={verborgen && !erin ? 'Nog te zoeken' : ingredienten[id].naam}>
                {verborgen && !erin ? <b className="display">?</b> : <Ingredient id={id} />}
                {erin && <svg className="ic vink" viewBox="0 0 24 24" aria-hidden="true"><path d={VINK} /></svg>}
              </span>
            )
          })}
        </div>
      </div>
      <div className="kook-rechts">
        <Pan erin={bestelling.erin} />
        <div className="kook-kast" role="group" aria-label="Kast">
          {bestelling.kast.map((id) => {
            const erin = bestelling.erin.includes(id)
            return (
              <button key={id} type="button" className={`kast-ding${erin ? ' weg' : ''}${schudt === id ? ' schud' : ''}`}
                      aria-label={ingredienten[id].naam} disabled={erin} onClick={() => pak(id)}>
                <Ingredient id={id} />
                {lezer && <span>{ingredienten[id].naam}</span>}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
