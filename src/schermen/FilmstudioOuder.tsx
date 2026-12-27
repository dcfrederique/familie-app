import { useState } from 'react'
import { useGegevens } from '../lib/gegevens.ts'
import { foutmelding, useSessie } from '../lib/sessie.tsx'
import OuderKader, { KindAvatar, ouderPin, pinOpnieuw } from './OuderKader.tsx'
import './dagboek-ouder.css'

// Filmstudio voor de ouders (docs/filmstudio.md): per kind aan of uit.
export default function FilmstudioOuder() {
  const { bron, account, kinderen } = useSessie()
  const { data: aan, ververs } = useGegevens(bron ? () => bron.filmstudio() : null, [bron])
  const [fout, setFout] = useState('')

  async function zet(kindId: string, waarde: boolean) {
    if (!bron) return
    setFout('')
    try {
      if ((await bron.filmstudioInstellen(kindId, waarde, ouderPin(account?.soort))) === 'pincode_fout') return pinOpnieuw()
      await ververs()
    } catch (e) { setFout(foutmelding(e as Error)) }
  }

  return (
    <OuderKader titel="Filmstudio">
      <p className="dagboek-uitleg">Een kind filmt korte stukjes, zet ze in volgorde, knipt eraf wat niet goed is en plakt er stickers en muziek bij. Er zijn geen sterren mee te verdienen en het telt niet mee voor de app-tijd.</p>
      <p className="dagboek-uitleg">De films blijven op de tablet waarop ze gemaakt zijn: er gaat geen beeld of geluid naar het internet en er is geen knop om te delen. Met het pijltje op het beeld maakt een kind er één video van, die het kan bewaren in de map Downloads van de tablet. Wie de gegevens van de app op de tablet wist, wist ook de films.</p>
      {fout && <p className="dagboek-fout" role="alert">{fout}</p>}
      {kinderen.map((k) => (
        <section key={k.id} className="kaart dagboek-kind">
          <div className="dagboek-kop">
            <KindAvatar kind={k} grootte={40} /><h2 className="display">{k.naam}</h2>
            <label className="dagboek-aan"><input type="checkbox" checked={!!aan?.[k.id]} onChange={(e) => zet(k.id, e.target.checked)} /><span>{aan?.[k.id] ? 'Aan' : 'Uit'}</span></label>
          </div>
        </section>
      ))}
      <p className="dagboek-uitleg">De tablet vraagt de eerste keer of de camera en de microfoon mogen: tik op Toestaan.</p>
    </OuderKader>
  )
}
