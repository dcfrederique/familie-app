import { useCallback, useEffect, useRef, useState } from 'react'
import { deunen, type DeunSleutel } from '../../data/filmstudio.ts'
import type { Gebruiker } from '../../data/gezin.ts'
import { MAX_DUUR, MAX_STICKERS, MAX_STUKJES, nieuweSticker, nieuwStukje, verplaats, wiebel, type Film, type Sticker, type Stukje } from '../../lib/filmstudio/film.ts'
import { deunBuffer, startDeun } from '../../lib/filmstudio/muziek.ts'
import { meet, opnieuwGeopend, spoel } from '../../lib/filmstudio/opname.ts'
import type { FilmOpslag } from '../../lib/filmstudio/opslag.ts'
import { kiek, type Prenten } from '../../lib/filmstudio/prenten.ts'
import { klank, Speler } from '../../lib/filmstudio/speler.ts'
import { geluid } from '../../lib/spelletjes/geluid.ts'
import { leesVoor } from '../../lib/voorlezen.ts'
import StukPrent from '../StukPrent.tsx'
import { Pad, PADEN } from './delen.tsx'
import Filmen from './Filmen.tsx'
import Knippen from './Knippen.tsx'
import Stickers from './Stickers.tsx'
import Strook from './Strook.tsx'

type Uitslag = NonNullable<Awaited<ReturnType<Speler['maakBestand']>>>
const UITLEG = 'Tik op de rode knop en film je eerste stukje.'

/** De montagetafel: beeld met stickers, de bak ernaast en de filmstrook eronder (docs/filmstudio.md). */
export default function Montage({ kind, begin, beelden, opslag, prenten }: { kind: Gebruiker; begin: Film; beelden: Map<string, Blob>; opslag: FilmOpslag; prenten: Prenten }) {
  const lezer = kind.kan_lezen
  const [film, setFilm] = useState(begin)
  const [nr, setNr] = useState(0)
  const [gekozen, setGekozen] = useState<number | null>(null)
  const [modus, setModus] = useState<'maken' | 'filmen' | 'knippen'>('maken')
  const [speelt, setSpeelt] = useState(false)
  const [tab, setTab] = useState<'stickers' | 'muziek'>('stickers')
  const [raak, setRaak] = useState(false)
  const [melding, setMelding] = useState('')
  const [terug, setTerug] = useState<{ film: Film; nr: number } | null>(null)
  const [vordering, setVordering] = useState<number | null>(null)
  const [uitslag, setUitslag] = useState<Uitslag | null>(null)
  const laagA = useRef<HTMLVideoElement>(null), laagB = useRef<HTMLVideoElement>(null), speler = useRef<Speler | null>(null)
  const bak = useRef<HTMLButtonElement>(null), elementen = useRef(new Map<number, HTMLElement>()), adressen = useRef(new Map<string, string>())
  const filmNu = useRef(film), gewaarschuwd = useRef(false), stilDeun = useRef<(() => void) | null>(null)
  const stukje = film.stukjes[nr] as Stukje | undefined, leeg = film.stukjes.length === 0, vol = film.stukjes.length >= MAX_STUKJES

  const meld = useCallback((tekst: string) => { setMelding(tekst); if (!lezer) leesVoor(tekst) }, [lezer])
  const adres = useCallback((id: string) => {
    let a = adressen.current.get(id)
    if (!a) { const b = beelden.get(id); if (!b) return ''; adressen.current.set(id, a = URL.createObjectURL(b)) }
    return a
  }, [beelden])

  /** Elke verandering gaat meteen naar de tablet. */
  const zet = useCallback((nieuw: Film, beeld?: { id: string; blob: Blob }) => {
    const f = { ...nieuw, gewijzigd: Date.now() }
    filmNu.current = f; setFilm(f)
    void opslag.bewaar(f, beeld).then((goed) => {
      if (goed || gewaarschuwd.current) return
      gewaarschuwd.current = true; meld('De tablet kan deze film niet bewaren. Er is misschien geen plaats meer.')
    })
  }, [opslag, meld])
  const zetStukje = (s: Stukje) => zet({ ...filmNu.current, stukjes: filmNu.current.stukjes.map((x) => (x.id === s.id ? s : x)) })

  useEffect(() => {
    const s = speler.current = new Speler(laagA.current!, laagB.current!), urls = adressen.current
    const verborgen = () => { if (document.hidden) s.stop() }
    document.addEventListener('visibilitychange', verborgen)
    return () => {
      document.removeEventListener('visibilitychange', verborgen)
      s.weg(); stilDeun.current?.()
      for (const u of urls.values()) URL.revokeObjectURL(u)
      urls.clear()
      const f = filmNu.current
      void (f.stukjes.length ? opslag.ruimOp(f) : opslag.weg(f.id)).catch(() => {})
    }
  }, [opslag])
  // Stilstaand beeld van het gekozen stukje. Tijdens het afspelen doet de speler het zelf.
  const id = stukje?.id, van = stukje?.van ?? 0
  useEffect(() => { if (!speelt) void speler.current?.toon(id ? { id, adres: adres(id), t: van } : null) }, [id, van, speelt, adres])
  useEffect(() => { if (!terug) return; const k = setTimeout(() => setTerug(null), 7000); return () => clearTimeout(k) }, [terug])
  useEffect(() => { if (leeg && !lezer) leesVoor(UITLEG) }, [leeg, lezer])
  useEffect(() => () => { if (uitslag) URL.revokeObjectURL(uitslag.url) }, [uitslag])

  const kies = (i: number) => { if (i !== nr) setGekozen(null); setNr(i) }
  const wiebelMee = (_: unknown, s: Stukje, t: number) => { for (const st of s.stickers) { const el = elementen.current.get(st.id); if (el) el.style.rotate = `${wiebel(st, t)}rad` } }

  async function speel(lijst: Stukje[]) {
    const s = speler.current!
    if (s.bezig) return s.stop()
    klank(); stilDeun.current?.()
    const terugNaar = nr
    setSpeelt(true); setGekozen(null)
    try { await s.speel({ stukjes: lijst, adres, muziek: modus === 'knippen' ? null : film.muziek, bij: (st) => setNr(filmNu.current.stukjes.findIndex((x) => x.id === st.id)), beeld: wiebelMee }) } catch { meld('Dit stukje speelt niet af op deze tablet.') } finally { setSpeelt(false); setNr(terugNaar) }
  }
  async function maak() {
    klank(); stilDeun.current?.()
    setGekozen(null); setSpeelt(true); setVordering(0)
    try {
      const uit = await speler.current!.maakBestand({ stukjes: film.stukjes, adres, muziek: film.muziek, bij: (_, i) => setNr(i), beeld: wiebelMee }, prenten, setVordering)
      if (uit) { setUitslag(uit); geluid.hoera(); if (!lezer) leesVoor('Je film is klaar!') }
    } catch { meld('Er kan geen video van gemaakt worden op deze tablet. Je film blijft hier wel staan.') } finally { setSpeelt(false); setVordering(null); setNr(0) }
  }

  function erbij(blob: Blob, duur: number, prent: string) {
    const s = nieuwStukje(duur, prent)
    beelden.set(s.id, blob); setModus('maken'); setNr(filmNu.current.stukjes.length); setGekozen(null); geluid.paar()
    zet({ ...filmNu.current, stukjes: [...filmNu.current.stukjes, s] }, { id: s.id, blob })
  }
  async function vanTablet(f: File | undefined) {
    if (!f) return
    if (f.size > 200e6) return meld('Dit filmpje is te groot. Kies een korter filmpje.')
    try {
      const v = await opnieuwGeopend(f), duur = Math.min(MAX_DUUR, await meet(v) || MAX_DUUR)
      await spoel(v, Math.min(.5, duur / 2))
      const prent = kiek(v)
      URL.revokeObjectURL(v.src); erbij(f, duur, prent)
    } catch { meld('Dit filmpje kan de tablet niet tonen.') }
  }

  /** Wat weg is, kan enkele seconden terug. */
  function weg(doe: () => void) { setTerug({ film: filmNu.current, nr }); geluid.toon(260); setGekozen(null); doe() }
  const gooiSticker = (sid: number) => weg(() => stukje && zetStukje({ ...stukje, stickers: stukje.stickers.filter((s) => s.id !== sid) }))
  const gooiStukje = (i: number) => weg(() => { const over = filmNu.current.stukjes.filter((_, j) => j !== i); setNr(Math.max(0, Math.min(i, over.length - 1))); zet({ ...filmNu.current, stukjes: over }) })
  function plak(prent: string) {
    if (!stukje || stukje.stickers.length >= MAX_STICKERS) return
    const s = nieuweSticker(stukje, prent)
    zetStukje({ ...stukje, stickers: [...stukje.stickers, s] }); setGekozen(s.id); geluid.draai()
  }
  async function kiesMuziek(m: DeunSleutel | null) {
    zet({ ...filmNu.current, muziek: m })
    stilDeun.current?.(); stilDeun.current = null
    if (!m) return
    const a = klank(), lus = await deunBuffer(m).catch(() => null)
    // Even laten horen, tenzij het kind intussen iets anders koos of de film al speelt.
    if (!lus || filmNu.current.muziek !== m || speler.current?.bezig || stilDeun.current) return
    const stil = startDeun(a, lus, .4, a.destination), k = setTimeout(() => { stil(); if (stilDeun.current === uit) stilDeun.current = null }, 5000)
    const uit = () => { clearTimeout(k); stil() }
    stilDeun.current = uit
  }
  function bewaar() {
    if (!uitslag) return
    const a = document.createElement('a')
    a.href = uitslag.url; a.download = `film-${kind.naam.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${uitslag.blob.type.includes('mp4') ? 'mp4' : 'webm'}`; a.click()
  }

  const stil = modus !== 'maken' || speelt
  return (
    <div className={`fs-tafel${modus === 'filmen' ? ' filmt' : ''}`}>
      <div className="fs-beeldvak">
        <div className="fs-beeld">
          <video ref={laagA} playsInline /><video ref={laagB} playsInline />
          {leeg && <div className="fs-leeg"><StukPrent naam="film" />{lezer ? <p>{UITLEG}</p> : <button type="button" className="fs-knop" onClick={() => leesVoor(UITLEG)} aria-label="Voorlezen"><Pad d={PADEN.luid} /></button>}</div>}
          {stukje && <Stickers key={`${stukje.id} ${speelt}`} stickers={stukje.stickers} prenten={prenten} gekozen={gekozen} vast={stil} bak={bak} kies={setGekozen} raak={setRaak} elementen={elementen} gooi={gooiSticker} zet={(s: Sticker) => zetStukje({ ...stukje, stickers: stukje.stickers.map((x) => (x.id === s.id ? s : x)) })} />}
          {terug && !speelt && <button type="button" className="fs-knop links-onder" onClick={() => { setTerug(null); setNr(terug.nr); zet(terug.film) }} aria-label="Terugzetten"><Pad d={PADEN.ongedaan} /></button>}
          {!leeg && <button type="button" className="fs-knop groen rechts-onder" onClick={() => void speel(modus === 'knippen' && stukje ? [stukje] : film.stukjes)} aria-label={speelt ? 'Stoppen' : modus === 'knippen' ? 'Stukje afspelen' : 'Film afspelen'}><Pad d={speelt ? PADEN.stop : PADEN.speel} vol /></button>}
          {!leeg && !stil && <button type="button" className="fs-knop rechts-boven" onClick={() => void maak()} aria-label="Film klaar: maak er een video van"><Pad d={PADEN.bewaar} /></button>}
        </div>
      </div>

      <div className="fs-bak">
        <div className="fs-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'stickers'} aria-label="Stickers" onClick={() => setTab('stickers')}><Pad d={PADEN.ster} /></button>
          <button type="button" role="tab" aria-selected={tab === 'muziek'} aria-label="Muziek" onClick={() => setTab('muziek')}><Pad d={PADEN.noot} /></button>
        </div>
        {tab === 'stickers' ? (
          <div className="fs-keuzes">
            {[...prenten.values()].map((p) => <button key={p.id} type="button" disabled={leeg || stil} onClick={() => plak(p.id)} aria-label={`Sticker ${p.naam}`}><img src={p.url} alt="" draggable={false} /></button>)}
          </div>
        ) : (
          <div className="fs-keuzes muziek">
            <button type="button" disabled={leeg || stil} aria-pressed={!film.muziek} onClick={() => void kiesMuziek(null)} aria-label="Geen muziek"><Pad d={PADEN.stil} g={44} />{lezer && <b>Geen</b>}</button>
            {(Object.keys(deunen) as DeunSleutel[]).map((d) => <button key={d} type="button" disabled={leeg || stil} aria-pressed={film.muziek === d} onClick={() => void kiesMuziek(d)} aria-label={`Muziek ${deunen[d].naam}`}><StukPrent naam={deunen[d].stuk} />{lezer && <b>{deunen[d].naam}</b>}</button>)}
          </div>
        )}
      </div>

      {modus === 'knippen' && stukje && beelden.has(stukje.id) ? (
        <Knippen key={stukje.id} stukje={stukje} blob={beelden.get(stukje.id)!} zet={zetStukje} klaar={() => { speler.current?.stop(); setModus('maken') }} kijk={(t) => { speler.current?.stop(); void speler.current?.toon({ id: stukje.id, adres: adres(stukje.id), t }) }} />
      ) : (
        <div className="fs-strook">
          <button type="button" className={`fs-rec${leeg ? ' klopt' : ''}`} disabled={vol || speelt} onClick={() => { klank(); stilDeun.current?.(); setGekozen(null); setModus('filmen') }} aria-label="Filmen"><span /></button>
          <Strook stukjes={film.stukjes} nu={nr} prenten={prenten} vast={stil} bak={bak} raak={setRaak} kies={kies} gooi={gooiStukje} verplaats={(a, b) => { setNr(b); geluid.toon(520); zet({ ...filmNu.current, stukjes: verplaats(filmNu.current.stukjes, a, b) }) }} />
          {!speelt && (
            <div className="fs-gereedschap">
              {lezer && <button type="button" className="fs-knop" disabled={!stukje} onClick={() => { setGekozen(null); setModus('knippen') }} aria-label="Knippen"><Pad d={PADEN.schaar} /></button>}
              <label className={`fs-knop${vol ? ' uit' : ''}`} aria-label="Filmpje van de tablet kiezen"><Pad d={PADEN.plus} /><input type="file" accept="video/*" disabled={vol} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void vanTablet(f) }} /></label>
              <button type="button" ref={bak} className={`fs-knop${raak ? ' raak' : ''}`} disabled={leeg} onClick={() => (gekozen !== null ? gooiSticker(gekozen) : gooiStukje(nr))} aria-label="Weggooien"><Pad d={PADEN.bak} /></button>
            </div>
          )}
        </div>
      )}

      {modus === 'filmen' && <Filmen lezer={lezer} klaar={erbij} weg={() => setModus('maken')} meld={meld} />}
      {melding && <div className="fs-melding" role="alert"><p>{melding}</p><button type="button" className="fs-knop groen" onClick={() => setMelding('')} aria-label="Begrepen"><Pad d={PADEN.vink} /></button></div>}
      {vordering !== null && (
        <div className="fs-bezig" role="status">
          <b>{lezer ? 'Je film wordt gemaakt' : <StukPrent naam="film" />}</b><progress max={1} value={vordering} />
          <button type="button" className="fs-knop" onClick={() => speler.current?.stop()} aria-label="Stoppen met maken"><Pad d={PADEN.kruis} /></button>
        </div>
      )}
      {uitslag && (
        <div className="dialoog-achtergrond" role="dialog" aria-modal="true" aria-label="Je film is klaar!">
          <div className="dialoog fs-uitslag">
            <h2 className="display">Je film is klaar!</h2>
            <video src={uitslag.url} controls playsInline controlsList="nodownload noremoteplayback" disablePictureInPicture />
            <div className="fs-rij">
              <button type="button" className="groot-knop licht" onClick={() => setUitslag(null)}><Pad d={PADEN.terug} /> Verder</button>
              <button type="button" className="groot-knop" onClick={bewaar}><Pad d={PADEN.bewaar} /> Bewaren</button>
            </div>
            <small>{uitslag.goed ? uitslag.uitleg : `Niet helemaal gelukt: ${uitslag.uitleg}`}</small>
          </div>
        </div>
      )}
    </div>
  )
}
