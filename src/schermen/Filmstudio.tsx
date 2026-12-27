import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Gebruiker } from '../data/gezin.ts'
import { filmLengte, MAX_FILMS, nieuweFilm, type Film } from '../lib/filmstudio/film.ts'
import { geheugenOpslag, tabletOpslag, type FilmOpslag } from '../lib/filmstudio/opslag.ts'
import { laadPrenten, type Prenten } from '../lib/filmstudio/prenten.ts'
import { useGegevens } from '../lib/gegevens.ts'
import { useProef } from '../lib/proef.tsx'
import { useSessie } from '../lib/sessie.tsx'
import { leesVoor } from '../lib/voorlezen.ts'
import { FilmBeeld, Pad, PADEN } from './filmstudio/delen.tsx'
import Montage from './filmstudio/Montage.tsx'
import SpelKader from './SpelKader.tsx'
import StukPrent from './StukPrent.tsx'
import './filmstudio/filmstudio.css'

// Filmstudio (docs/filmstudio.md): een plank met eigen films, en per film de montagetafel (?film=id).
// De films staan enkel op de tablet. Geen sterren en geen app-tijd.
export default function Filmstudio() {
  const [zoek] = useSearchParams()
  const { actief } = useProef()
  const film = zoek.get('film')
  return (
    <SpelKader titel={film ? 'Mijn film' : 'Filmstudio'} kamer="eigen" stuk="film" terug={(id) => (film ? `/kind/${id}/filmstudio` : actief ? `/kind/${id}` : `/kind/${id}/ik`)}>
      {(kind) => <Inhoud key={kind.id} kind={kind} filmId={film} />}
    </SpelKader>
  )
}

const VRAAG = 'Vraag aan mama of papa om de Filmstudio aan te zetten.'

function Inhoud({ kind, filmId }: { kind: Gebruiker; filmId: string | null }) {
  const { bron, kinderen } = useSessie()
  const { actief } = useProef()
  const { data: aan } = useGegevens(bron ? () => bron.filmstudio().catch(() => ({} as Record<string, boolean>)) : null, [bron])
  const [opslag] = useState<FilmOpslag>(() => (actief ? geheugenOpslag() : tabletOpslag(kind.id)))
  const [prenten, setPrenten] = useState<Prenten | null>(null)
  const [open, setOpen] = useState<{ film: Film; beelden: Map<string, Blob> } | null>(null)

  useEffect(() => {
    let weg = false
    void laadPrenten(kind, kinderen).then((p) => { if (!weg) setPrenten(p) })
    return () => { weg = true }
    // Eén keer per bezoek: de figuurtjes veranderen hier niet.
  }, [])
  useEffect(() => {
    if (!filmId) return
    let weg = false
    void (async () => {
      const film = (await opslag.films().catch(() => [])).find((f) => f.id === filmId) ?? { ...nieuweFilm(), id: filmId }
      const beelden = await opslag.beelden(film).catch(() => new Map<string, Blob>())
      // Een stukje waarvan het beeld weg is, kan niet meer getoond worden.
      if (!weg) setOpen({ film: { ...film, stukjes: film.stukjes.filter((s) => beelden.has(s.id)) }, beelden })
    })()
    return () => { weg = true; setOpen(null) }
  }, [filmId, opslag])

  if (!prenten || (!aan && !actief) || (filmId && open?.film.id !== filmId)) return <div className="fs-wacht" aria-busy="true"><StukPrent naam="film" /></div>
  if (!actief && !aan?.[kind.id]) return (
    <div className="fs-wacht">
      <StukPrent naam="film" />
      <p>{VRAAG}</p>
      {!kind.kan_lezen && <button type="button" className="groot-knop" aria-label="Voorlezen" onClick={() => leesVoor(VRAAG)}><Pad d={PADEN.luid} /></button>}
    </div>
  )
  return open && filmId ? <Montage key={filmId} kind={kind} begin={open.film} beelden={open.beelden} opslag={opslag} prenten={prenten} /> : <Kast kind={kind} opslag={opslag} prenten={prenten} />
}

/** De plank met films, de nieuwste eerst. */
function Kast({ kind, opslag, prenten }: { kind: Gebruiker; opslag: FilmOpslag; prenten: Prenten }) {
  const [, zetZoek] = useSearchParams()
  const [films, setFilms] = useState<Film[] | null>(null)
  const [weg, setWeg] = useState<Film | null>(null)
  useEffect(() => { let stop = false; void opslag.films().catch(() => []).then((f) => { if (!stop) setFilms(f) }); return () => { stop = true } }, [opslag])
  if (!films) return <div className="fs-wacht" aria-busy="true"><StukPrent naam="film" /></div>
  const open = (id: string) => zetZoek({ film: id })
  const vol = films.length >= MAX_FILMS, leeg = films.length === 0
  const VOL = 'De plank is vol. Gooi eerst een oude film weg.'

  return (
    <>
      <div className={`fs-kast${leeg ? ' leeg-kast' : ''}`}>
        <button type="button" className="fs-film nieuw" disabled={vol} onClick={() => open(crypto.randomUUID())} aria-label="Een nieuwe film maken">
          <StukPrent naam="film" className="fs-klap" />
          <b>{kind.kan_lezen ? 'Nieuwe film' : <Pad d={PADEN.plus} />}</b>
        </button>
        {films.map((f, i) => (
          <div key={f.id} className="fs-film">
            <button type="button" className="fs-open" onClick={() => open(f.id)} aria-label={`Film ${i + 1} openen, ${Math.round(filmLengte(f))} seconden`}>
              <FilmBeeld stukje={f.stukjes[0]} prenten={prenten} />
              <span className="fs-speelmerk"><Pad d={PADEN.speel} vol /></span>
            </button>
            <button type="button" className="fs-weg" onClick={() => { setWeg(f); if (!kind.kan_lezen) leesVoor('Deze film weggooien?') }} aria-label={`Film ${i + 1} weggooien`}><Pad d={PADEN.bak} g={26} /></button>
          </div>
        ))}
      </div>
      {vol && <p className="fs-vol">{VOL}</p>}
      {weg && (
        <div className="dialoog-achtergrond" role="dialog" aria-modal="true" aria-label="Film weggooien?">
          <div className="dialoog fs-zeker">
            <h2 className="display">Deze film weggooien?</h2>
            <FilmBeeld stukje={weg.stukjes[0]} prenten={prenten} />
            <div className="fs-rij">
              <button type="button" className="groot-knop licht" onClick={() => setWeg(null)}><Pad d={PADEN.terug} /> Houden</button>
              <button type="button" className="groot-knop fs-rood" onClick={() => { const { id } = weg; setWeg(null); void opslag.weg(id).then(() => setFilms((l) => l!.filter((f) => f.id !== id)), () => {}) }}><Pad d={PADEN.bak} /> Weg</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
