import { useEffect, useMemo, useRef, useState } from 'react'
import type { Gebruiker } from '../data/gezin.ts'
import { damInstellingen, type DamNiveau } from '../data/dammen.ts'
import { damNiveaus, startDamNiveau } from '../data/spelletjes.ts'
import { zin } from '../data/zinnen.ts'
import { useSessie } from '../lib/sessie.tsx'
import { geluid } from '../lib/spelletjes/geluid.ts'
import { gekozenNiveau, niveauBewaren } from '../lib/spelletjes/opslag.ts'
import { computerZet, isKoning, kiesDiep, kindZet, nieuwSpel, tellen, volgendeRonde, zetten, type DamSpel, type Steen, type Zet } from '../lib/spelletjes/dammen.ts'
import { leesVoor } from '../lib/voorlezen.ts'
import SpelKader, { Chips, EindKnoppen } from './SpelKader.tsx'
import './dam.css'

export default function Dammen() {
  return (
    <SpelKader titel="Dammen met kerstballen" terug={(id) => `/kind/${id}/spelen`}>
      {(kind) => <DamScherm kind={kind} />}
    </SpelKader>
  )
}

const rand = () => Math.random()
const minder = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const STER = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.1 : 0.22
  return `${(Math.cos(a) * r).toFixed(3)} ${(Math.sin(a) * r).toFixed(3)}`
}).join('L')

/** Een kerstbal in een vak van 1 × 1: rood voor het kind, goud voor de computer; een koning heeft een ster op zijn kop. */
function Bal({ steen, klein }: { steen: Steen; klein?: boolean }) {
  const kind = steen === 1 || steen === 2
  const kleur = kind ? '#D93A3F' : '#E3A82B', rand = kind ? '#9A1F27' : '#A87510', licht = kind ? '#F58C8F' : '#FFE08A'
  return (
    <g className={klein ? 'dam-bal klein' : 'dam-bal'}>
      <circle cx="0" cy="0.04" r="0.35" fill={kleur} stroke={rand} strokeWidth="0.05" />
      <ellipse cx="-0.12" cy="-0.1" rx="0.1" ry="0.06" fill={licht} opacity=".85" transform="rotate(-30 -0.12 -0.1)" />
      <path d="M-0.1 -0.3H0.1V-0.4H-0.1Z" fill="#D9D9D9" stroke="#8A8A8A" strokeWidth="0.03" />
      <circle cx="0" cy="-0.44" r="0.04" fill="none" stroke="#8A8A8A" strokeWidth="0.03" />
      {isKoning(steen) && <path d={`M${STER}Z`} transform="translate(0 0.08)" fill="#FFF4B0" stroke="#B88A00" strokeWidth="0.03" strokeLinejoin="round" />}
    </g>
  )
}

function DamScherm({ kind }: { kind: Gebruiker }) {
  const { bron, kinderen } = useSessie()
  const [niveau, setNiveau] = useState<DamNiveau>(() => gekozenNiveau(kind.id, 'dammen', startDamNiveau(kind, kinderen), Object.keys(damNiveaus)))
  const [spel, setSpel] = useState<DamSpel>(() => nieuwSpel(niveau))
  const spelRef = useRef(spel)
  const [gekozen, setGekozen] = useState<number | null>(null)
  const [valt, setValt] = useState<{ vak: number; steen: Steen }[]>([])
  const [aan, setAan] = useState<number | null>(null)
  const [fout, setFout] = useState<number | null>(null)
  const [hint, setHint] = useState<Zet | null>(null)
  const [tip, setTip] = useState<Zet | null>(null)
  const [tipsOver, setTipsOver] = useState(() => damInstellingen[niveau].tips)
  const [feest, setFeest] = useState(false)
  const [bezig, setBezigS] = useState(false)
  const bezigRef = useRef(false)
  const [begintijd, setBegintijd] = useState(() => Date.now())
  const rooster = useRef<SVGSVGElement>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const lezer = kind.kan_lezen
  const inst = damInstellingen[niveau]
  const n = spel.bord.n
  const stand = tellen(spel.bord)
  const mijnZetten = useMemo(() => (spel.beurt === 1 && !spel.einde ? zetten(spel.bord, 1) : []), [spel])
  const kanVan = useMemo(() => new Set(mijnZetten.map((z) => z.pad[0])), [mijnZetten])
  const moetSpringen = useMemo(() => new Set(mijnZetten.filter((z) => z.pakt.length).map((z) => z.pad[0])), [mijnZetten])
  const doelen = useMemo(() => new Set(gekozen === null ? [] : mijnZetten.filter((z) => z.pad[0] === gekozen).map((z) => z.pad[z.pad.length - 1])), [gekozen, mijnZetten])

  const zetBezig = (b: boolean) => { bezigRef.current = b; setBezigS(b) }
  function bewaar(na: DamSpel) { spelRef.current = na; setSpel(na) }
  function wacht(ms: number, f: () => void) { timers.current.push(setTimeout(f, ms)) }
  useEffect(() => { if (!lezer) leesVoor(zin.dammenUitleg) }, [lezer])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  // Makkelijk: na tien seconden zonder tik wiebelt de zet die de meeste ballen pakt.
  useEffect(() => {
    setHint(null)
    if (!inst.hulp || spel.klaar || spel.einde || spel.beurt !== 1 || bezig) return
    const t = setTimeout(() => {
      const l = zetten(spelRef.current.bord, 1).sort((a, b) => b.pakt.length - a.pakt.length)
      if (l.length) setHint(l[0])
    }, 10000)
    return () => clearTimeout(t)
  }, [inst.hulp, spel, bezig])

  function opnieuw(nv: DamNiveau = niveau) {
    timers.current.forEach(clearTimeout); timers.current = []
    bewaar(nieuwSpel(nv)); setGekozen(null); setValt([]); setAan(null); setFout(null); setHint(null); setTip(null)
    zetBezig(false); setTipsOver(damInstellingen[nv].tips); setFeest(false); setBegintijd(Date.now())
  }
  function kiesNiveau(nv: DamNiveau) { setNiveau(nv); niveauBewaren(kind.id, 'dammen', nv); opnieuw(nv) }

  /** Het bord toont de nieuwe stelling; gepakte ballen vallen even weg. */
  function toon(oud: DamSpel, nieuw: DamSpel, zet: Zet, klaar: () => void) {
    bewaar(nieuw)
    setAan(zet.pad[zet.pad.length - 1])
    if (zet.pakt.length) {
      setValt(zet.pakt.map((vak) => ({ vak, steen: oud.bord.v[vak] })))
      geluid.draai()
      wacht(minder() ? 0 : 450, () => { setValt([]); klaar() })
    } else wacht(minder() ? 0 : 200, klaar)
  }

  /** Na elke zet: de ronde is klaar, of de computer of het kind is aan de beurt. */
  function volg(s: DamSpel) {
    bewaar(s)
    if (s.einde) {
      zetBezig(true)
      if (s.uitslag === 'kind') { setFeest(true); geluid.hoera() }
      wacht(2000, () => {
        const v = volgendeRonde(spelRef.current)
        setFeest(false); setAan(null); bewaar(v)
        if (v.klaar) {
          if (!lezer) wacht(400, () => leesVoor(zin.dammenKlaar))
          // Spelletjes leveren geen sterren op, maar komen wel in het activiteitlog (telt mee als speeltijd).
          void bron?.activiteitOpslaan(kind.id, 'dammen', { niveau }, Math.max(1, Math.round((Date.now() - begintijd) / 1000))).catch(() => {})
        } else zetBezig(false)
      })
      return
    }
    if (s.beurt === 2) {
      zetBezig(true)
      wacht(700, () => {
        const voor = spelRef.current
        const c = computerZet(voor, rand)
        if (!c) { zetBezig(false); return }
        toon(voor, c.spel, c.zet, () => volg(c.spel))
      })
    } else zetBezig(false)
  }

  function speel(z: Zet) {
    const voor = spelRef.current
    const na = kindZet(voor, z)
    if (!na) return
    zetBezig(true); setGekozen(null); setHint(null); setTip(null)
    toon(voor, na, z, () => volg(na))
  }

  function vakBij(e: React.PointerEvent): number {
    const r = rooster.current!.getBoundingClientRect()
    const c = Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * n)))
    const rij = Math.min(n - 1, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * n)))
    return rij * n + c
  }
  function tik(e: React.PointerEvent) {
    const s = spelRef.current
    if (bezigRef.current || s.einde || s.klaar || s.beurt !== 1) return
    const vak = vakBij(e)
    const l = zetten(s.bord, 1)
    if (gekozen !== null) {
      const doel = l.filter((z) => z.pad[0] === gekozen && z.pad[z.pad.length - 1] === vak).sort((a, b) => b.pakt.length - a.pakt.length)
      if (doel.length) { speel(doel[0]); return }
    }
    const eigen = s.bord.v[vak] === 1 || s.bord.v[vak] === 2
    if (eigen && l.some((z) => z.pad[0] === vak)) { setGekozen(vak === gekozen ? null : vak); setHint(null); setTip(null); return }
    geluid.oei(); setFout(vak); wacht(500, () => setFout(null))
    if (!eigen) setGekozen(null)
  }
  function tipKnop() {
    if (bezig || tipsOver <= 0 || spel.beurt !== 1 || spel.einde) return
    setTipsOver(tipsOver - 1); setTip(kiesDiep(spel.bord, 1, 2, rand)); wacht(3000, () => setTip(null))
  }

  const pluimenTotaal = spel.pluimen.reduce((a, b) => a + b, 0)
  const maxPluimen = inst.rondes.length * 3
  const plek = (v: number): [number, number] => [(v % n) + 0.5, Math.floor(v / n) + 0.5]
  const wijs = tip ?? hint
  const gloeiVan = inst.gloed && !bezig && spel.beurt === 1 && !spel.einde

  return (
    <div className={`dam dam-${niveau}`}>
      <Chips label="Niveau" opties={damNiveaus} gekozen={niveau} kies={kiesNiveau} />
      {spel.klaar ? (
        <div className="dam-eind">
          <div className="dam-feest" aria-hidden="true">
            {[1, 3, 1, 3].map((s, k) => <svg key={k} viewBox="-0.5 -0.5 1 1"><Bal steen={s as Steen} /></svg>)}
          </div>
          <div className="hoera display">{lezer ? 'Mooi gespeeld!' : 'Hoera!'}</div>
          {inst.pluimen && (
            <div className="dam-pluimen" aria-label={`${pluimenTotaal} van ${maxPluimen} pluimen`}>
              {Array.from({ length: maxPluimen }, (_, i) => <span key={i} className={i < pluimenTotaal ? 'aan' : ''}>★</span>)}
            </div>
          )}
          <EindKnoppen kind={kind} opnieuw={() => opnieuw()} />
        </div>
      ) : (
        <>
          <div className="dam-balk">
            <div className="dam-teller" aria-label={`Ronde ${spel.ronde + 1} van ${inst.rondes.length}`}>
              {inst.rondes.map((_, i) => <span key={i} className={i < spel.ronde ? 'af' : i === spel.ronde ? 'nu' : ''} />)}
            </div>
            <div className="dam-stand" aria-label={`Rode ballen ${stand.kind}, gouden ballen ${stand.computer}`}>
              <span className={stand.kind > stand.computer ? 'voor' : ''}><svg className="dam-klein" viewBox="-0.5 -0.5 1 1" aria-hidden="true"><Bal steen={1} klein /></svg> {stand.kind}</span>
              <span className={stand.computer > stand.kind ? 'voor' : ''}><svg className="dam-klein" viewBox="-0.5 -0.5 1 1" aria-hidden="true"><Bal steen={3} klein /></svg> {stand.computer}</span>
            </div>
            {spel.einde && spel.uitslag === 'gelijk' && <div className="dam-slaap" aria-label="Gelijkspel">💤</div>}
            {inst.tips > 0 && <button type="button" className="groot-knop dam-tip-knop" onClick={tipKnop} disabled={bezig || tipsOver <= 0 || spel.beurt !== 1}>💡 <span>Tip {tipsOver}</span></button>}
          </div>
          <div className={`dam-tafel${feest ? ' klaar' : ''}`} style={{ ['--n' as string]: n }}>
            <svg ref={rooster} className="dam-bord" viewBox={`0 0 ${n} ${n}`} role="img" aria-label="Het bord met rode en gouden kerstballen" onPointerDown={tik}>
              {Array.from({ length: n * n }, (_, v) => {
                const r = Math.floor(v / n), c = v % n
                const donker = (r + c) % 2 === 1
                return (
                  <rect key={v} x={c} y={r} width="1" height="1"
                        className={`dam-vak ${donker ? 'donker' : 'licht'}${gloeiVan && doelen.has(v) ? ' gloed' : ''}${wijs && wijs.pad[wijs.pad.length - 1] === v ? ' tip' : ''}${fout === v ? ' fout' : ''}${gekozen === v ? ' gekozen' : ''}`} />
                )
              })}
              {spel.bord.v.map((s, v) => s !== 0 && (
                <g key={`${v}-${s}`} transform={`translate(${plek(v).join(' ')})`}>
                  <g className={`dam-stuk${gloeiVan && kanVan.has(v) ? ' gloed' : ''}${gekozen === v ? ' op' : ''}${aan === v ? ' aan' : ''}${wijs && wijs.pad[0] === v ? ' wiebel' : ''}${fout === v ? ' wiebel' : ''}`}>
                    <Bal steen={s} />
                    {inst.springMerk && moetSpringen.has(v) && !bezig && <path d={`M${STER}Z`} transform="translate(0.3 -0.3) scale(.8)" fill="#FFF4B0" stroke="#B88A00" strokeWidth="0.04" />}
                  </g>
                </g>
              ))}
              {valt.map((x) => (
                <g key={`val-${x.vak}`} transform={`translate(${plek(x.vak).join(' ')})`}><g className="dam-val"><Bal steen={x.steen} /></g></g>
              ))}
            </svg>
          </div>
        </>
      )}
    </div>
  )
}
