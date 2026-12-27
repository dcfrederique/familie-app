import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { figuurtjeVan } from '../data/figuurtje.ts'
import Figuurtje, { hoofdUitsnede } from './Figuurtje.tsx'
import { kleurKlasse, type Gebruiker } from '../data/gezin.ts'
import type { KamerStuk } from '../data/kamers.ts'
import { themaVan, type ThemaScherm } from '../data/thema.ts'
import { geluidAan, geluidBewaren } from '../lib/spelletjes/opslag.ts'
import { useSessie } from '../lib/sessie.tsx'
import { gebruikStem } from '../lib/voorlezen.ts'
import StukPrent from './StukPrent.tsx'
import { FeestBron, ThemaBron, ThemaFeest, ThemaKop } from './ThemaDelen.tsx'
import './schermen.css'
import './spelletjes.css'
import { SchilderFilter } from './Vilt.tsx'
import './kamer-schermen.css'

// Kader rond een spelletje: terugknop, titel en geluid aan of uit.
// Met `kamer` krijgt het scherm de geschilderde stijl van de speelgoedkamers (docs/startscherm-kamer.md): een houten bord aan de muur van die kamer.
// Met een thema (race, kasteel, tuin) krijgt de kop de prent van dat thema en kleurt het hele scherm mee.
export default function SpelKader({ titel, terug, scherm = 'spel', kamer, stuk, vol = !!kamer || scherm !== 'spel', speler, wereldDeur = false, themaKiezer = false, children }: {
  /** Achter welke deur het scherm ligt: geschilderde muur, houten bord en papieren kaarten. */
  kamer?: 'leren' | 'spelen' | 'eigen'
  /** Het geschilderde voorwerp naast de titel, hetzelfde als in de kamer. */
  stuk?: KamerStuk
  /** Rustige kop met het eigen figuurtje voor de themagalerij. */
  themaKiezer?: boolean
  titel: string; terug: (kindId: string) => string; scherm?: ThemaScherm
  /** Het spelletje heeft een eigen gebouw in de wereld: wie daarvandaan kwam (`?van=wereld`), gaat daar ook terug naartoe. */
  wereldDeur?: boolean
  /** Speelt iemand anders dan het kind uit de link (een ouder in Springland op de gsm). */
  speler?: Gebruiker
  /** Vult op tablet en pc precies het scherm (voor Bladzijden); standaard voor alles behalve een spelletje. */
  vol?: boolean
  children: (kind: Gebruiker) => ReactNode
}) {
  const { id } = useParams()
  const [zoek] = useSearchParams()
  const { kinderen } = useSessie()
  const kind = speler ?? kinderen.find((k) => k.id === id)
  const [geluid, setGeluid] = useState(geluidAan)
  useEffect(() => { if (kind) gebruikStem(kind.voorleesstem) }, [kind])
  if (!kind) return <Navigate to="/kinderen" replace />
  const eigenThema = themaVan(kind), thema = kamer ? null : eigenThema
  // Wie vanuit de wereld kwam (docs/wereld.md) gaat daar ook weer naartoe, maar alleen vanaf het scherm dat de deur opent.
  const naarWereld = zoek.get('van') === 'wereld' && (wereldDeur || terug(kind.id) === `/kind/${kind.id}`)

  const terugKnop = (
    <Link to={naarWereld ? `/kind/${kind.id}/wereld` : terug(kind.id)} className="rond" aria-label={naarWereld ? 'Terug naar de wereld' : 'Terug'}>
      <svg className="ic" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
    </Link>
  )
  const geluidKnop = (
    <button type="button" className="rond" aria-pressed={geluid} aria-label={geluid ? 'Geluid uit' : 'Geluid aan'}
            onClick={() => { geluidBewaren(!geluid); setGeluid(!geluid) }}>
      <svg className="ic" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
        <path d={geluid ? 'M4 10h4l5-4v12l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11' : 'M4 10h4l5-4v12l-5-4H4zM16 9l5 6M21 9l-5 6'} />
      </svg>
    </button>
  )

  return (
    <ThemaBron value={thema}><FeestBron value={eigenThema}>
      <div className={`kind ${kleurKlasse(kind)}${vol ? ' kind-vol' : ''}${kamer ? ` kamer-scherm kamer-${kamer}` : ''}${themaKiezer ? ' kind-thema-kiezer' : ''}${thema && !themaKiezer ? ` thema thema-${thema} thema-scherm-${scherm}` : ''}`}>
        {kamer ? (
          <header className="kamer-kop">
            {terugKnop}
            <span className="kamer-titel">
              {stuk && <StukPrent naam={stuk} className="kamer-titel-stuk" />}
              <h1 className={`display${kind.kan_lezen ? '' : ' kamer-stil'}`}>{titel}</h1>
            </span>
            {geluidKnop}
          </header>
        ) : themaKiezer ? (
          <header className="thema-kiezer-kop">
            <Link to={`/kind/${kind.id}/figuurtje`} className="thema-kiezer-avatar met-figuurtje" aria-label="Mijn figuurtje aankleden">
              <Figuurtje figuurtje={figuurtjeVan(kind)} uitsnede={hoofdUitsnede} />
            </Link>
            {terugKnop}
            <h1 className="display">{kind.kan_lezen ? titel : <span aria-label={titel}>🎨</span>}</h1>
            {geluidKnop}
          </header>
        ) : thema ? (
          <ThemaKop thema={thema} scherm={scherm} titel={titel} lezer={kind.kan_lezen} links={terugKnop} rechts={geluidKnop} />
        ) : (
          <header className="balk">
            {terugKnop}
            <h1 className="display balk-titel">{titel}</h1>
            {geluidKnop}
          </header>
        )}
        {kamer && <SchilderFilter />}
        <main className="kind-inhoud">{children(kind)}</main>
      </div>
    </FeestBron></ThemaBron>
  )
}

/** Niveaukeuze als rij chips. */
export function Chips<T extends string>({ label, opties, gekozen, kies }: {
  label: string; opties: Record<T, { label: string }>; gekozen: T; kies: (n: T) => void
}) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {(Object.keys(opties) as T[]).map((n) => (
        <button key={n} type="button" className="chip" aria-pressed={n === gekozen} onClick={() => kies(n)}>
          {opties[n].label}
        </button>
      ))}
    </div>
  )
}

/** Stoppen of nog eens, na een spelletje. Wie niet leest ziet alleen de iconen. */
export function EindKnoppen({ kind, opnieuw, stop = `/kind/${kind.id}/spelen` }: { kind: Gebruiker; opnieuw: () => void; stop?: string }) {
  const lezer = kind.kan_lezen
  return (
    <div className="knoppen-rij">
      <ThemaFeest />
      <Link to={stop} className="groot-knop licht" aria-label="Stoppen">
        <svg className="ic" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        {lezer && 'Stoppen'}
      </Link>
      <button type="button" className="groot-knop" aria-label="Nog eens" onClick={opnieuw}>
        <svg className="ic" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5" /></svg>
        {lezer && 'Nog eens'}
      </button>
    </div>
  )
}
