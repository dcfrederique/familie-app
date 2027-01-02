import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { kleurKlasse, type Gebruiker } from '../data/gezin.ts'
import { eigenSpullen, OEFENKAART, kamerStaat, speelkamer, type KamerGegevens } from '../data/kamerInhoud.ts'
import { zaalVanPad, zalen, type Zaal } from '../data/kamers.ts'
import type { Taak } from '../lib/bron/types.ts'
import { dagVan, vandaag } from '../lib/datum.ts'
import { useGegevens } from '../lib/gegevens.ts'
import type { Kamers as Tafereel, Plek } from '../lib/kamers/kamers.ts'
import { useSessie } from '../lib/sessie.tsx'
import { takenVoorKind } from '../lib/takenstatus.ts'
import { gebruikStem, leesVoor } from '../lib/voorlezen.ts'
import DagelijksHoera from './DagelijksHoera.tsx'
import Nieuwjaar, { useNieuwjaar } from './Nieuwjaar.tsx'
import { KindIk, KindSpelen } from './KindHubs.tsx'
import KindStart, { Afvinken, OuderSterrenMelding, useHoera } from './KindStart.tsx'
import './kamers.css'

// Het startscherm van een kind: de speelgoedkamers (docs/startscherm-kamer.md). PixiJS tekent de kamers op een canvas; hier
// halen we de gegevens op en leggen we over elk voorwerp een gewone, doorzichtige knop. Zo werkt alles ook met een toets of
// schermlezer. In een bijna vierkant venster, zonder WebGL of als er iets misloopt, komen de eenvoudige schermen in de plaats.

/** De kamers bestaan liggend en rechtop; enkel bijna vierkante vensters krijgen de eenvoudige schermen. */
const LIGGEND = 1.15, RECHTOP = .9
let webgl: boolean | null = null
function heeftWebgl() {
  if (webgl === null) { try { const c = document.createElement('canvas'), gl = c.getContext('webgl2') ?? c.getContext('webgl'); webgl = !!gl; gl?.getExtension('WEBGL_lose_context')?.loseContext() } catch { webgl = false } }
  return webgl
}
const past = () => { const a = innerWidth / innerHeight; return a >= LIGGEND || a <= RECHTOP }

export default function Kamers() {
  const { id } = useParams()
  const { kinderen } = useSessie()
  const { pathname } = useLocation()
  const [ligt, setLigt] = useState(past)
  const [stuk, setStuk] = useState(() => !heeftWebgl())
  useEffect(() => { const f = () => setLigt(past()); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  const kind = kinderen.find((k) => k.id === id), zaal = zaalVanPad(pathname.replace(/\/$/, '').split('/')[3])
  if (!kind) return <Navigate to="/kinderen" replace />
  if (stuk || !ligt) return zaal === 'taken' ? <KindStart /> : zaal === 'eigen' ? <KindIk /> : <KindSpelen />
  return <KamerScherm key={kind.id} kind={kind} zaal={zaal} opStuk={() => setStuk(true)} />
}

function useKamerGegevens(kind: Gebruiker) {
  const { bron } = useSessie()
  return useGegevens(bron ? async () => {
    const zestigDagenTerug = dagVan(new Date(Date.now() - 60 * 86400_000)), nu = vandaag()
    // Wat niet nodig is om taken te doen, mag ontbreken: dan staat dat ene voorwerp er even niet.
    const zacht = <T,>(p: Promise<T>) => p.catch(() => null)
    const [taken, inzendingen, saldi, verzoeken, menu, log, aankopen, aanbod, huisdieren, dagboek, wensen, potten, chat, film, oefening] = await Promise.all([
      bron.taken(), bron.inzendingenVanaf(zestigDagenTerug), bron.saldi(), bron.verzoeken(nu), zacht(bron.weekmenu(nu, nu)), bron.log(kind.id), bron.aankopen(), bron.aanbod(),
      zacht(bron.huisdieren()), zacht(bron.dagboekOverzicht()), zacht(bron.verlanglijstOverzicht()), zacht(bron.potten()), kind.chat_aan ? zacht(bron.chatOverzicht()) : null, zacht(bron.filmstudio()), zacht(bron.oefeningVandaag(kind.id)),
    ])
    const g: KamerGegevens = {
      taken: takenVoorKind(taken, kind.id, inzendingen, new Date()), sterren: saldi[kind.id]?.vrij ?? 0, eigen: new Set(aankopen[kind.id] ?? []), aanbod,
      tijdGevraagd: verzoeken.filter((v) => v.kind_id === kind.id && v.status === 'aangevraagd').reduce((s, v) => s + v.minuten, 0),
      eten: menu?.find((m) => m.moment === 'avond'), berichten: kind.chat_aan ? chat?.find((o) => o.kind_id === kind.id)?.ongelezen ?? 0 : null,
      huisdier: !!huisdieren?.kinderen[kind.id]?.aan, dagboek: !!dagboek?.aan[kind.id], wensen: !!wensen?.aan[kind.id], pot: !!potten?.eigen[kind.id]?.aan || !!potten?.gezin?.aan, film: !!film?.[kind.id], oefening: oefening?.aan ? (oefening.klaar ? 'gedaan' : 'te_doen') : null,
    }
    return { g, ouderLog: log.filter((l) => l.bron === 'ouder') }
  } : null, [bron, kind.id, kind.chat_aan])
}

function KamerScherm({ kind, zaal, opStuk }: { kind: Gebruiker; zaal: Zaal; opStuk: () => void }) {
  const { bron, perKind } = useSessie()
  const navigate = useNavigate()
  const { data, ververs } = useKamerGegevens(kind)
  const [hoera, sluitHoera] = useHoera(bron, kind)
  const nieuwjaar = useNieuwjaar(bron, kind)
  const [gekozen, setGekozen] = useState<Taak | null>(null)
  const [plekken, setPlekken] = useState<{ zaal: Zaal; lijst: Plek[] }>({ zaal, lijst: [] })
  const [klaar, setKlaar] = useState(false)
  const vak = useRef<HTMLDivElement>(null), tafereel = useRef<Tafereel | null>(null), zaalNu = useRef(zaal), onderweg = useRef(false)
  const staat = kamerStaat(kind, data?.g ?? null), staatNu = useRef(staat)
  useEffect(() => { gebruikStem(kind.voorleesstem) }, [kind.voorleesstem])

  // De kamers bouwen; PixiJS komt pas binnen als een kind ze nodig heeft.
  useEffect(() => {
    let weg = false, k: Tafereel | null = null
    const doos = vak.current!, kijker = new ResizeObserver(() => { clearTimeout(wacht); wacht = window.setTimeout(() => k?.maat(), 120) })
    let wacht = 0
    void import('../lib/kamers/kamers.ts').then(async ({ maakKamers }) => {
      if (weg) return
      const nieuw = await maakKamers(doos, staatNu.current, zaalNu.current, { plekken: (z, lijst) => { if (!weg) setPlekken({ zaal: z, lijst }) } })
      if (weg) return nieuw.stop()
      k = tafereel.current = nieuw; nieuw.zet(staatNu.current); void nieuw.naar(zaalNu.current); setKlaar(true); kijker.observe(doos)
    }).catch((e) => { console.error('De kamers gaan niet open', e); if (!weg) opStuk() })
    return () => { weg = true; clearTimeout(wacht); kijker.disconnect(); k?.stop(); tafereel.current = null }
    // één keer per kind; opStuk verandert niets aan de kamers
  }, [])
  const sleutel = JSON.stringify(staat)
  useEffect(() => { staatNu.current = staat; tafereel.current?.zet(staat) }, [sleutel])
  useEffect(() => { zaalNu.current = zaal; onderweg.current = false; void tafereel.current?.naar(zaal) }, [zaal])

  const zeg = useCallback((tekst: string) => { if (!kind.kan_lezen) leesVoor(tekst) }, [kind.kan_lezen])
  const basis = `/kind/${kind.id}`, taken = data?.g.taken ?? [], nog = taken.filter((t) => t.status === 'te_doen').length
  const begroeting = !data || !taken.length ? `Hoi ${kind.naam}! Vandaag geen taken. Lekker spelen!` : nog ? `Hoi ${kind.naam}! Nog ${nog} ${nog === 1 ? 'taak' : 'taken'}.` : `Hoi ${kind.naam}! Alles is klaar!`
  const eten = data?.g.eten ? `Vanavond eten we ${data.g.eten.gerecht.toLocaleLowerCase('nl-BE')}.` : ''
  const dingen = data ? speelkamer(kind, data.g) : [], spullen = data ? eigenSpullen(data.g) : []

  /** Eerst beweegt de camera ernaartoe, dan opent het scherm. Een kamer opent zonder dat het canvas verdwijnt. */
  const ga = (plek: string, naar: string, naam: string, kamer = false) => (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault(); zeg(naam)
    if (kamer || !tafereel.current) return navigate(naar)
    if (onderweg.current) return
    onderweg.current = true
    void tafereel.current.open(plek).then(() => navigate(naar))
  }
  const tik = (plek: string, naam = '') => () => { tafereel.current?.tik(plek); if (naam) zeg(naam) }

  function knop({ id: plek, x, y, b, h }: Plek) {
    const [soort, naam] = [plek.split(':')[0], plek.slice(plek.indexOf(':') + 1)], stijl = { left: x, top: y, width: b, height: h }
    const link = (naar: string, tekst: string, kamer = false) => <Link key={plek} to={naar} className="kamer-plek" style={stijl} aria-label={tekst} draggable={false} onClick={ga(plek, naar, tekst, kamer)} />
    const druk = (tekst: string, doe: () => void) => <button key={plek} type="button" className="kamer-plek" style={stijl} aria-label={tekst} onClick={doe} />
    if (soort === 'deur') return link(basis + zalen[naam as Zaal].pad, zalen[naam as Zaal].naam, true)
    if (soort === 'terug') return link(basis, 'Mijn taken', true)
    if (soort === 'spul') return link(`${basis}/${naam}`, spullen.find((s) => s.id === naam)?.titel ?? naam)
    if (soort === 'ding') {
      const d = [...staat.leren, ...dingen, ...staat.eigen].find((q) => q.id === naam)
      return link(`${basis}/${d?.opSlot ? 'spelen' : naam}`, d?.opSlot ? `${d.naam}, nog op slot` : d?.naam ?? naam)
    }
    if (soort === 'taak' && naam === OEFENKAART) return link(`${basis}/oefening`, data?.g.oefening === 'gedaan' ? 'Oefening van vandaag: gedaan' : 'Oefening van vandaag')
    if (soort === 'taak') {
      const t = taken.find((q) => q.taak.id === naam)
      if (!t) return null
      if (t.status === 'te_doen') return druk(`${t.taak.titel}: klaar!`, () => { tik(plek, `${t.taak.titel}. Klaar?`)(); setGekozen(t.taak) })
      return druk(t.status === 'wacht' ? `${t.taak.titel}: wacht op mama of papa` : `${t.taak.titel}: gedaan`, tik(plek, t.status === 'wacht' ? `${t.taak.titel}. Mama of papa kijkt nog.` : `${t.taak.titel}. Goed gedaan!`))
    }
    if (soort === 'pot') return link(`${basis}/winkel`, `${staat.sterren} sterren, naar de winkel`)
    if (soort === 'brief') return link(`${basis}/chat`, staat.berichten ? `Berichten, ${staat.berichten} nieuw` : 'Berichten')
    if (soort === 'sleutel') return link(perKind ? '/ouder' : '/kinderen', perKind ? 'Voor mama of papa' : 'Terug naar wie speelt er')
    if (soort === 'eten') return druk(eten, () => { tafereel.current?.tik(plek); tafereel.current?.zeg(eten, 3.5); leesVoor(eten) })
    if (soort === 'groet') return druk('Lees voor', () => { tafereel.current?.tik(plek); leesVoor(begroeting) })
    if (soort === 'trein') return druk('Het treintje', tik(plek))
    if (soort === 'pop') return zaal === 'taken' ? link(`${basis}/figuurtje`, 'Mijn figuurtje aankleden') : druk('Mijn figuurtje laten springen', tik(plek))
    return null
  }

  return (
    <div className={`kind ${kleurKlasse(kind)} kamers`}>
      <div className="kamer-doek" ref={vak} />
      {!klaar && <div className="kamer-laden" role="status"><span /><span /><span /><b className="kamer-stil">De kamer gaat open</b></div>}
      <main className="kamer-knoppen">
        <h1 className="kamer-stil">{zaal === 'taken' ? `Hoi ${kind.naam}!` : zalen[zaal].naam}</h1>
        <p className="kamer-stil" aria-live="polite">{data ? `${nog ? `Nog ${nog} ${nog === 1 ? 'taak' : 'taken'}. ` : ''}Je hebt ${staat.sterren} sterren.` : ''}</p>
        {plekken.zaal === zaal && plekken.lijst.map(knop)}
      </main>
      {nieuwjaar.stukken.length > 0 && <Nieuwjaar kind={kind} stukken={nieuwjaar.stukken} sluit={nieuwjaar.sluit} />}
      {hoera && !nieuwjaar.wacht && <DagelijksHoera kind={kind} hoera={hoera} sluit={sluitHoera} />}
      {data && <OuderSterrenMelding kindId={kind.id} regels={data.ouderLog} />}
      {gekozen && bron && (
        <Afvinken kind={kind} taak={gekozen} sluit={() => setGekozen(null)}
                  klaar={async (foto) => { await bron.taakIndienen(kind.id, gekozen.id, foto); setGekozen(null); await ververs() }} />
      )}
    </div>
  )
}
