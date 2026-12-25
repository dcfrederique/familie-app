import { useEffect, useRef, useState } from 'react'
import type { Gebruiker } from '../data/gezin.ts'
import { middernachtInstellingen, type MiddernachtNiveau } from '../data/middernacht.ts'
import { middernachtNiveaus, startMiddernachtNiveau } from '../data/spelletjes.ts'
import { zin } from '../data/zinnen.ts'
import { useSessie } from '../lib/sessie.tsx'
import { geluid } from '../lib/spelletjes/geluid.ts'
import { herstart, nieuwSpel, tikSpel, tipVakje, volgendeRonde, type MiddernachtSpel } from '../lib/spelletjes/middernacht.ts'
import { gekozenNiveau, niveauBewaren } from '../lib/spelletjes/opslag.ts'
import { leesVoor } from '../lib/voorlezen.ts'
import SpelKader, { Chips, EindKnoppen } from './SpelKader.tsx'
import './middernacht.css'

export default function Middernacht() {
  return (
    <SpelKader titel="Middernachtlampjes" terug={(id) => `/kind/${id}/spelen`}>
      {(kind) => <MiddernachtScherm kind={kind} />}
    </SpelKader>
  )
}

const rand = () => Math.random()
const minder = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const KLEUREN = ['rood', 'goud', 'blauw']

/** Een gloeilampje: aan in rood, goud of blauw (per plek), uit is donker; een kapot lampje is grijs met een kruisje. */
function Lamp({ aan, kapot, kleur }: { aan: boolean; kapot: boolean; kleur: string }) {
  return (
    <svg viewBox="-1 -1 2 2" aria-hidden="true" className={`mid-lamp ${kapot ? 'kapot' : aan ? `aan ${kleur}` : 'uit'}`}>
      <rect x="-0.26" y="0.5" width="0.52" height="0.28" rx="0.06" className="mid-voet" />
      <circle cx="0" cy="-0.05" r="0.62" className="mid-glas" />
      {!kapot && <ellipse cx="-0.22" cy="-0.28" rx="0.16" ry="0.1" className="mid-glans" transform="rotate(-30 -0.22 -0.28)" />}
      {kapot && <path d="M-0.28 -0.3L0.28 0.2M0.28 -0.3L-0.28 0.2" className="mid-kruis" />}
    </svg>
  )
}

function MiddernachtScherm({ kind }: { kind: Gebruiker }) {
  const { bron, kinderen } = useSessie()
  const [niveau, setNiveau] = useState<MiddernachtNiveau>(() => gekozenNiveau(kind.id, 'middernacht', startMiddernachtNiveau(kind, kinderen), Object.keys(middernachtNiveaus)))
  const [spel, setSpel] = useState<MiddernachtSpel>(() => nieuwSpel(niveau))
  const spelRef = useRef(spel)
  const [tip, setTip] = useState<number | null>(null)
  const [hint, setHint] = useState<number | null>(null)
  const [tipsOver, setTipsOver] = useState(() => middernachtInstellingen[niveau].tips)
  const [begintijd, setBegintijd] = useState(() => Date.now())
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const lezer = kind.kan_lezen
  const inst = middernachtInstellingen[niveau]
  const n = spel.bord.n

  function bewaar(na: MiddernachtSpel) { spelRef.current = na; setSpel(na) }
  function wacht(ms: number, f: () => void) { timers.current.push(setTimeout(f, ms)) }
  useEffect(() => { if (!lezer) leesVoor(zin.middernachtUitleg) }, [lezer])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  // Makkelijk: na tien seconden zonder tik wiebelt een lampje uit de kortste oplossing.
  useEffect(() => {
    setHint(null)
    if (!inst.hulp || spel.klaar || spel.opgelost) return
    const t = setTimeout(() => setHint(tipVakje(spelRef.current.bord, rand)), 10000)
    return () => clearTimeout(t)
  }, [inst.hulp, spel])

  function opnieuw(nv: MiddernachtNiveau = niveau) {
    timers.current.forEach(clearTimeout); timers.current = []
    bewaar(nieuwSpel(nv)); setTip(null); setHint(null); setTipsOver(middernachtInstellingen[nv].tips); setBegintijd(Date.now())
  }
  function kiesNiveau(nv: MiddernachtNiveau) { setNiveau(nv); niveauBewaren(kind.id, 'middernacht', nv); opnieuw(nv) }

  function tikOp(v: number) {
    const s = spelRef.current
    if (s.klaar || s.opgelost) return
    setTip(null); setHint(null); geluid.draai()
    const na = tikSpel(s, v)
    bewaar(na)
    if (!na.opgelost) return
    geluid.hoera()
    wacht(minder() ? 600 : 1800, () => {
      const v2 = volgendeRonde(spelRef.current)
      bewaar(v2)
      if (v2.klaar) {
        if (!lezer) wacht(400, () => leesVoor(zin.middernachtKlaar))
        // Spelletjes leveren geen sterren op, maar komen wel in het activiteitlog (telt mee als speeltijd).
        void bron?.activiteitOpslaan(kind.id, 'middernacht', { niveau }, Math.max(1, Math.round((Date.now() - begintijd) / 1000))).catch(() => {})
      }
    })
  }
  function tipKnop() {
    if (tipsOver <= 0 || spel.opgelost || spel.klaar) return
    setTipsOver(tipsOver - 1); setTip(tipVakje(spel.bord, rand)); wacht(3000, () => setTip(null))
  }

  const pluimenTotaal = spel.pluimen.reduce((a, b) => a + b, 0)
  const maxPluimen = inst.rondes.length * 3
  const wijs = tip ?? hint

  return (
    <div className={`mid mid-${niveau}`}>
      <Chips label="Niveau" opties={middernachtNiveaus} gekozen={niveau} kies={kiesNiveau} />
      {spel.klaar ? (
        <div className="mid-eind">
          <div className="mid-feest" aria-hidden="true">
            {KLEUREN.concat(KLEUREN).map((k, i) => <Lamp key={i} aan kapot={false} kleur={k} />)}
          </div>
          <div className="hoera display">{lezer ? 'Mooi gespeeld!' : 'Hoera!'}</div>
          {inst.pluimen && (
            <div className="mid-pluimen" aria-label={`${pluimenTotaal} van ${maxPluimen} pluimen`}>
              {Array.from({ length: maxPluimen }, (_, i) => <span key={i} className={i < pluimenTotaal ? 'aan' : ''}>★</span>)}
            </div>
          )}
          <EindKnoppen kind={kind} opnieuw={() => opnieuw()} />
        </div>
      ) : (
        <>
          <div className="mid-balk">
            <div className="mid-teller" aria-label={`Puzzel ${spel.ronde + 1} van ${inst.rondes.length}`}>
              {inst.rondes.map((_, i) => <span key={i} className={i < spel.ronde ? 'af' : i === spel.ronde ? 'nu' : ''} />)}
            </div>
            {spel.opgelost && inst.pluimen ? (
              <div className="mid-ronde" aria-label={`${spel.pluimen[spel.pluimen.length - 1]} pluimen`}>
                {[0, 1, 2].map((i) => <span key={i} className={i < spel.pluimen[spel.pluimen.length - 1] ? 'aan' : ''}>★</span>)}
              </div>
            ) : (
              <div className="mid-tikken" aria-label={`${spel.tikken} tikken`}>👆 {spel.tikken}</div>
            )}
            {inst.rondes[spel.ronde].regel === 'kruis' && (
              <svg className="mid-patroon" viewBox="0 0 3 3" role="img" aria-label="Een tik wisselt het lampje en de lampjes schuin ernaast">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((v) => <circle key={v} cx={(v % 3) + 0.5} cy={Math.floor(v / 3) + 0.5} r="0.36" className={[0, 2, 4, 6, 8].includes(v) ? 'aan' : ''} />)}
              </svg>
            )}
            {inst.tips > 0 && <button type="button" className="groot-knop mid-tip-knop" onClick={tipKnop} disabled={tipsOver <= 0 || spel.opgelost}>💡 <span>Tip {tipsOver}</span></button>}
            <button type="button" className="groot-knop licht mid-weer-knop" onClick={() => bewaar(herstart(spelRef.current))} disabled={spel.opgelost || spel.tikken === 0} aria-label="Opnieuw beginnen met deze puzzel">↺</button>
          </div>
          <div className={`mid-tafel${spel.opgelost ? ' klaar' : ''}`} style={{ ['--n' as string]: n }}>
            <div className="mid-bord" role="group" aria-label="De lampjes">
              {spel.bord.aan.map((aan, v) => (
                <button key={v} type="button" aria-label={`Lampje ${Math.floor(v / n) + 1}, ${(v % n) + 1}: ${spel.bord.kapot[v] ? 'kapot' : aan ? 'aan' : 'uit'}`}
                        className={`mid-vak${wijs === v ? ' wiebel' : ''}${spel.opgelost ? ' gedaan' : ''}`} onClick={() => tikOp(v)}>
                  <Lamp aan={aan} kapot={spel.bord.kapot[v]} kleur={KLEUREN[(Math.floor(v / n) + (v % n)) % 3]} />
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
