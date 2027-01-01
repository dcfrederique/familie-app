import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import kroon from '../assets/springland/kroon.webp'
import stampknop from '../assets/springland/stampknop.webp'
import ster from '../assets/springland/ster.webp'
import tandwiel from '../assets/springland/tandwiel.webp'
import { figuurtjeVan, type Figuurtje } from '../data/figuurtje.ts'
import type { Gebruiker } from '../data/gezin.ts'
import {
  springlandBesturing, springlandLevel, springlandVolgorde, springlandWerelden, stampLevel, zweefLevel, type SpringlandBesturing, type SpringlandLevelId, type SpringlandWereldId,
} from '../data/springland.ts'
import { zin } from '../data/zinnen.ts'
import { useProef } from '../lib/proef.tsx'
import { useSessie } from '../lib/sessie.tsx'
import { gekozenNiveau, levelAf, levelUitgespeeld, niveauBewaren, record, recordBewaren, springPlek, springPlekBewaren } from '../lib/spelletjes/opslag.ts'
import { toonPoppetje } from '../lib/springland/poppetje.ts'
import { SpringlandVeld } from '../lib/springland/veld.ts'
import { leesVoor } from '../lib/voorlezen.ts'
import SpelKader, { Chips, EindKnoppen } from './SpelKader.tsx'
import SpringlandKaart from './SpringlandKaart.tsx'
import './springen.css'

// Springland: lopen, springen, zweven en stampen met het eigen figuurtje door Knutselland en de Dinovallei (docs/springland.md).
export default function Springen() {
  return (
    <SpelKader titel="Springland" vol terug={(id) => `/kind/${id}/kiezen`}>
      {(kind) => <SpringScherm kind={kind} />}
    </SpelKader>
  )
}

/** Springland voor een ouder op de gsm (ouderdeel Springland spelen): eigen voortgang op die gsm, en niets in het
 *  activiteitlog van een kind. */
export function OuderSpringland() {
  const { account, gebruikers } = useSessie()
  const id = account?.ouder_id ?? gebruikers.find((g) => g.rol === 'ouder')?.id
  const ouder = gebruikers.find((g) => g.id === id && g.rol === 'ouder')
  // Op een kindtablet niet: daar speelt het kind met zijn eigen voortgang.
  if (!ouder || account?.soort === 'tablet') return <Navigate to="/ouder" replace />
  return (
    <SpelKader titel="Springland" vol speler={ouder} terug={() => '/ouder'}>
      {(o) => <SpringScherm kind={o} ouder />}
    </SpelKader>
  )
}

/** Wat er na een level op de eindkaart staat. */
interface Uitslag { sterren: number; alleSterren: number; wielen: number; alleWielen: number; record: boolean; cadeau: 'zweven' | 'stampen' | null }

function SpringScherm({ kind, ouder = false }: { kind: Gebruiker; ouder?: boolean }) {
  const proef = useProef().actief
  const lezer = kind.kan_lezen
  const [besturing, setBesturing] = useState<SpringlandBesturing>(() =>
    gekozenNiveau(kind.id, 'springen', lezer ? 'zelf' : 'vanzelf', Object.keys(springlandBesturing)))
  const [level, setLevel] = useState<SpringlandLevelId | null>(null)
  const [plek, setPlek] = useState(() => springPlek(kind.id, springlandVolgorde))
  /** Na Volgend level: op de kaart meteen naar dat level wandelen en het starten. */
  const [meteenNaar, setMeteenNaar] = useState<SpringlandLevelId | null>(null)

  const [wereldId, setWereldId] = useState<SpringlandWereldId>(() => springlandLevel(plek).wereld)

  useEffect(() => { if (!lezer && !level) leesVoor(zin.springenKiezen) }, [lezer, level])

  return (
    <div className="spring-scherm">
      <Draai terug={ouder ? '/ouder' : undefined} />
      {level ? (
        <Level key={level} id={level} kind={kind} ouder={ouder} proef={proef} besturing={besturing}
               naarKaart={(volgend) => { if (volgend) setWereldId(springlandLevel(volgend).wereld); setMeteenNaar(volgend ?? null); setLevel(null) }} />
      ) : (
        <>
          <Chips label="Lopen" opties={springlandBesturing} gekozen={besturing}
                 kies={(b) => { setBesturing(b); niveauBewaren(kind.id, 'springen', b) }} />
          <SpringlandKaart key={wereldId} figuurtje={figuurtjeVan(kind)} wereld={springlandWerelden.find((w) => w.id === wereldId)!} lezer={lezer} plek={plek} meteenNaar={meteenNaar} alles={proef}
                           isAf={(l) => levelUitgespeeld(kind.id, l)} wielen={(l) => record(kind.id, `springland-wielen-${l}`) ?? 0}
                           opStart={(l) => { setMeteenNaar(null); setLevel(l) }} opDicht={() => { if (!lezer) leesVoor(zin.springenDicht) }}
                           opWereld={(w) => { setMeteenNaar(null); setWereldId(w) }}
                           opPlek={(l) => { setPlek(l); if (!proef) springPlekBewaren(kind.id, l) }} />
        </>
      )}
    </div>
  )
}

function Level({ id, kind, ouder, proef, besturing, naarKaart }: {
  id: SpringlandLevelId; kind: Gebruiker; ouder: boolean; proef: boolean; besturing: SpringlandBesturing
  naarKaart: (volgend?: SpringlandLevelId) => void
}) {
  const { bron } = useSessie()
  const lezer = kind.kan_lezen, level = springlandLevel(id), vanzelf = besturing === 'vanzelf'
  const volgende = springlandVolgorde[springlandVolgorde.indexOf(id) + 1]
  const [klaar, setKlaar] = useState<Uitslag | null>(null)
  const [laden, setLaden] = useState<'bezig' | 'klaar' | 'fout'>('bezig')
  /** De zweefsjaal is verdiend door het level uit te spelen dat hem geeft; bij proberen heeft een ouder hem altijd. */
  const [zweven] = useState(() => proef || levelUitgespeeld(kind.id, zweefLevel)), [stampen] = useState(() => proef || levelUitgespeeld(kind.id, stampLevel))
  const dino = level.baas?.soort === 'zuigorex'
  /** De stampknop wipt als de stofzak van Zuigorex vol zit. */
  const [tip, setTip] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const veld = useRef<SpringlandVeld | null>(null)
  const begin = useRef(0)

  useEffect(() => {
    const zeg = (tekst: string) => { if (!lezer) leesVoor(tekst) }
    const v = new SpringlandVeld(canvas.current!, {
      level, vanzelf, zweven, stampen, figuurtje: figuurtjeVan(kind),
      opGeladen: () => {
        begin.current = Date.now(); setLaden('klaar')
        zeg(dino ? zin.springenBaasDino : level.baas ? zin.springenBaas : vanzelf ? zin.springenUitleg : zin.springenZelf)
      },
      opFout: () => setLaden('fout'),
      opGebeurtenis: (g) => {
        if (g === 'klem' && dino) { setTip(true); setTimeout(() => setTip(false), 4000) }
        if (g === 'weer') zeg(zin.springenWeer)
        if (g === 'verslagen') zeg(dino ? zin.springenBaasDinoKlaar : zin.springenBaasKlaar)
      },
      opKlaar: ({ spel, sterren, tandwielen }) => {
        const cadeau = level.geeft === 'zweven' && !zweven || level.geeft === 'stampen' && !stampen ? level.geeft : null
        let nieuwRecord = false
        if (!proef) {
          levelAf(kind.id, id)
          nieuwRecord = recordBewaren(kind.id, `springland-${id}`, spel.sterren, true)
          recordBewaren(kind.id, `springland-wielen-${id}`, spel.tandwielen, true)
        }
        setKlaar({ sterren: spel.sterren, alleSterren: sterren.length, wielen: spel.tandwielen, alleWielen: tandwielen.length, record: nieuwRecord, cadeau })
        zeg(cadeau ? (cadeau === 'zweven' ? zin.springenKracht : zin.springenStamp) : dino ? zin.springenBaasDinoKlaar : level.baas ? zin.springenBaasKlaar : zin.springenKlaar)
        // Een spelletje: geen sterren, wel in het activiteitlog voor de ouders (een ouder die zelf speelt niet).
        if (!ouder) void bron?.activiteitOpslaan(kind.id, 'springen', { titel: level.naam, punten: spel.sterren },
          Math.max(1, Math.round((Date.now() - begin.current) / 1000))).catch(() => {})
      },
    })
    veld.current = v
    return () => { v.stop(); veld.current = null }
    // Het veld hoort bij dit ene level; Nog eens herstart het zelf.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function opnieuw() { setKlaar(null); begin.current = Date.now(); veld.current?.opnieuw() }

  return (
    <div className="spring-veld" onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={canvas} aria-label={vanzelf ? 'Springland: tik om te springen' : 'Springland: pijltjes om te lopen, knop om te springen'} />
      {laden !== 'klaar' && <p className="spring-laden" role="status">{laden === 'fout' ? 'De tekeningen laden niet. Ga even terug en probeer opnieuw.' : lezer ? 'Even inpakken...' : ''}</p>}
      <button type="button" className="rond spring-naar-kaart" aria-label="Naar de kaart" onClick={() => naarKaart()}>
        <svg className="ic" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" /></svg>
      </button>
      {!klaar && laden === 'klaar' && (
        <>
          {!vanzelf && <Pijltjes loop={(l, r) => veld.current?.loop(l, r)} />}
          <SpringKnop neer={() => veld.current?.spring()} op={() => veld.current?.los()} />
          {stampen && !vanzelf && (
            <button type="button" className={`spring-stamp${tip ? ' tip' : ''}`} aria-label="Stampen" onPointerDown={(e) => { e.preventDefault(); veld.current?.stamp() }}>
              <img src={stampknop} alt="" draggable={false} />
            </button>
          )}
        </>
      )}
      {klaar?.cadeau && (
        <div className="spring-einde" role="dialog" aria-label="Nieuwe kracht">
          <h2 className="display">{lezer ? klaar.cadeau === 'zweven' ? 'Nieuwe kracht: de zweefsjaal!' : 'Nieuwe kracht: de dinosloffen!' : 'Hoera!'}</h2>
          <Kracht figuurtje={figuurtjeVan(kind)} kracht={klaar.cadeau} />
          {klaar.cadeau === 'stampen' && !vanzelf && <img src={stampknop} alt="Stampknop" className="spring-kracht-knop" />}
          {lezer && klaar.cadeau === 'stampen' && <p>{vanzelf ? 'Boven een gebarsten steen stamp je vanzelf. Boem!' : 'Tik op de groene knop met de dinopoot. Zo breek je gebarsten stenen en kisten, en stekelbollen doen je niets!'}</p>}
          {lezer && klaar.cadeau === 'zweven' && <p>{vanzelf ? 'Bij een grote kuil gaat je sjaal vanzelf open en zweef je verder.' : 'Hou de springknop ingedrukt terwijl je valt. Je sjaal gaat open en je zweeft!'}</p>}
          <button type="button" className="groot-knop" aria-label="Verder" onClick={() => setKlaar({ ...klaar, cadeau: null })}>
            <svg className="ic" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M5 13l4 4 10-10" /></svg>{lezer && 'Joepie!'}
          </button>
        </div>
      )}
      {klaar && !klaar.cadeau && (
        <div className="spring-einde" role="dialog" aria-label="Gelukt!">
          <h2 className="display">{!lezer ? 'Hoera!' : level.baas ? `${level.naam} is verslagen!` : 'Goed gedaan!'}</h2>
          <p className="spring-uitslag">
            <img src={level.baas ? kroon : ster} alt={level.baas ? 'Kroon' : 'Sterren'} />
            {!level.baas && <>{klaar.sterren}<small> / {klaar.alleSterren}</small><img src={tandwiel} alt="Tandwielen" />{klaar.wielen}<small> / {klaar.alleWielen}</small></>}
          </p>
          {lezer && klaar.record && !level.baas && <p>Nieuw record!</p>}
          {volgende && (
            <button type="button" className="groot-knop spring-volgende" aria-label="Volgend level" onClick={() => naarKaart(volgende)}>
              <svg className="ic" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" /></svg>{lezer && 'Volgend level'}
            </button>
          )}
          <EindKnoppen kind={kind} opnieuw={opnieuw} stop={ouder ? '/ouder' : undefined} />
        </div>
      )}
    </div>
  )
}

/** De pijltjes: een vinger mag van links naar rechts schuiven zonder op te tillen. */
function Pijltjes({ loop }: { loop: (links: boolean, rechts: boolean) => void }) {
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

/** De nieuwe kracht op de cadeaukaart: het eigen figuurtje dat aan zijn sjaal zweeft. */
function Kracht({ figuurtje, kracht }: { figuurtje: Figuurtje; kracht: 'zweven' | 'stampen' }) {
  const doek = useRef<HTMLCanvasElement>(null)
  useEffect(() => toonPoppetje(doek.current!, figuurtje, () => 0, kracht), []) // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={doek} className="spring-kracht" aria-hidden="true" />
}

function SpringKnop({ neer, op }: { neer: () => void; op: () => void }) {
  return (
    <button type="button" className="spring-knop spring-hop" aria-label="Springen"
            onPointerDown={(e) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* al los */ } neer() }}
            onPointerUp={op} onPointerCancel={op} onLostPointerCapture={op}>
      <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6 11l6-6 6 6" /></svg>
    </button>
  )
}

/** Op een gsm rechtop: vraag om de gsm te draaien (alleen zichtbaar via springen.css). */
export function Draai({ terug }: { terug?: string } = {}) {
  return (
    <div className="spring-draai" aria-hidden={terug ? undefined : 'true'}>
      <svg viewBox="0 0 24 24" width="64" height="64"><rect x="7" y="2" width="10" height="18" rx="2" /><path d="M20 14a8 8 0 0 1-6 7.5M14 21.5l1.6-2.6M14 21.5l2.8.9" /></svg>
      <p>Draai je gsm</p>
      {terug && <Link to={terug} className="spring-draai-terug">Terug naar het menu</Link>}
    </div>
  )
}
