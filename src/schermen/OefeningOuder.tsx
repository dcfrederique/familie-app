import { useState } from 'react'
import { oefenNiveaus, oefenSoorten, vanzelfNiveau, type OefenNiveau, type OefenSoort } from '../data/oefening.ts'
import type { Gebruiker } from '../data/gezin.ts'
import type { OefenInstelling, OefeningStand } from '../lib/bron/types.ts'
import { useGegevens } from '../lib/gegevens.ts'
import { trapVan } from '../lib/oefening/plan.ts'
import { leesbaar } from '../lib/oefening/vragen.ts'
import { foutmelding, useSessie } from '../lib/sessie.tsx'
import OuderKader, { KindAvatar, ouderPin, pinOpnieuw } from './OuderKader.tsx'
import './dagboek-ouder.css'
import './oefening-ouder.css'

// Oefening van vandaag voor de ouders (docs/oefening.md): per kind aan of uit, het leerjaar, welke soorten, en hoe het gaat.
export default function OefeningOuder() {
  const { bron, account, kinderen } = useSessie()
  const { data, fout: laadFout, ververs } = useGegevens(bron ? async () => Object.fromEntries(await Promise.all(kinderen.map(async (k) => [k.id, await bron.oefening(k.id)] as const))) : null, [bron, kinderen])
  const [fout, setFout] = useState('')

  async function zet(kindId: string, inst: OefenInstelling) {
    if (!bron) return
    setFout('')
    try {
      if ((await bron.oefeningInstellen(kindId, inst, ouderPin(account?.soort))) === 'pincode_fout') return pinOpnieuw()
      await ververs()
    } catch (e) { setFout(foutmelding(e as Error)) }
  }

  return (
    <OuderKader titel="Oefening van vandaag">
      <p className="dagboek-uitleg">Elke dag hangt er op het prikbord van elk kind een kaartje met een korte oefening op maat. Wie ze afwerkt, krijgt één keer per dag 5 sterren, ook als er fouten in zitten. Ze tellen mee voor het dagplafond voor activiteiten.</p>
      <p className="dagboek-uitleg">Een vraag die fout ging, komt de volgende dag terug, en na een goed antwoord nog eens na 3 en na 7 dagen. Ook foute sommen uit Rekenen komen zo terug. Gaat een soort drie keer na elkaar goed, dan worden de vragen moeilijker.</p>
      {(fout || laadFout) && <p className="dagboek-fout" role="alert">{fout || laadFout}</p>}
      {data && kinderen.map((k) => data[k.id] && <KindKaart key={k.id} kind={k} stand={data[k.id]} vanzelf={vanzelfNiveau(k, kinderen)} zet={(i) => zet(k.id, i)} />)}
    </OuderKader>
  )
}

function KindKaart({ kind, stand, vanzelf, zet }: { kind: Gebruiker; stand: OefeningStand; vanzelf: OefenNiveau; zet: (i: OefenInstelling) => void }) {
  const inst: OefenInstelling = { aan: stand.aan, niveau: stand.niveau, uit: stand.uit }, niveau = stand.niveau ?? vanzelf
  const soorten = Object.keys(oefenNiveaus[niveau].soorten) as OefenSoort[], laatste = stand.dagen.at(-1)
  const aan = soorten.filter((s) => !stand.uit.includes(s))
  return (
    <section className="kaart dagboek-kind">
      <div className="dagboek-kop">
        <KindAvatar kind={kind} grootte={40} /><h2 className="display">{kind.naam}</h2>
        <label className="dagboek-aan"><input type="checkbox" checked={stand.aan} onChange={(e) => zet({ ...inst, aan: e.target.checked })} /><span>{stand.aan ? 'Aan' : 'Uit'}</span></label>
      </div>
      {stand.aan && <>
        <p className="tip">{laatste ? `De laatste twee weken ${stand.dagen.length} keer geoefend, laatst op ${new Date(`${laatste}T12:00`).toLocaleDateString('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' })}.` : 'Nog niet geoefend.'}</p>
        <label className="veld"><span>Niveau</span>
          <select value={stand.niveau ?? ''} onChange={(e) => zet({ ...inst, niveau: (e.target.value || null) as OefenNiveau | null })}>
            <option value="">Vanzelf ({oefenNiveaus[vanzelf].naam.toLowerCase()})</option>
            {(Object.keys(oefenNiveaus) as OefenNiveau[]).map((n) => <option key={n} value={n}>{oefenNiveaus[n].naam}, {oefenNiveaus[n].vragen} vragen</option>)}
          </select>
        </label>
        <ul className="oefo-lijst" aria-label={`Soorten vragen voor ${kind.naam}`}>
          {soorten.map((s) => {
            const a = stand.antwoorden.filter((q) => q.sleutel.startsWith(`${s}:`)).slice(-20), goed = a.filter((q) => q.goed).length, mee = !stand.uit.includes(s)
            const [, tot] = oefenNiveaus[niveau].soorten[s]!
            return (
              <li key={s}>
                <label><input type="checkbox" checked={mee} disabled={mee && aan.length === 1} onChange={(e) => zet({ ...inst, uit: e.target.checked ? stand.uit.filter((x) => x !== s) : [...stand.uit, s] })} /><span>{oefenSoorten[s].naam}</span></label>
                <small>{a.length ? `${goed} van ${a.length} in één keer goed` : 'nog niet geoefend'}{mee && tot > 1 ? `, trap ${trapVan(stand.trappen, s, niveau)} van ${tot}` : ''}</small>
                {a.length > 0 && <span className="oefo-balk" aria-hidden="true"><i style={{ width: `${goed / a.length * 100}%` }} /></span>}
              </li>
            )
          })}
        </ul>
        {stand.fouten.length > 0 && <>
          <h3 className="oefo-kop">Komt nog terug ({stand.fouten.length})</h3>
          <ul className="oefo-terug">{stand.fouten.slice(0, 12).map((f) => <li key={f.sleutel}>{leesbaar(f.sleutel)}</li>)}{stand.fouten.length > 12 && <li>en nog {stand.fouten.length - 12}</li>}</ul>
        </>}
      </>}
    </section>
  )
}
