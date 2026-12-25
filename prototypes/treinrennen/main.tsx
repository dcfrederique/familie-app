// De speelbare proef van Treinrennen buiten de app: kies een kind en speel. `npx vite prototypes/treinrennen`.
import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/baloo-2/latin-700.css'
import '@fontsource/baloo-2/latin-800.css'
import '@fontsource/nunito/latin-700.css'
import '@fontsource/nunito/latin-800.css'
import { basisFiguurtje } from '../../src/data/figuurtje.ts'
import TreinSpel, { type TreinSpeler } from '../../src/schermen/TreinSpel.tsx'
import './proef.css'

// Voorbeeldfiguurtjes: de echte kleren van de kinderen staan in de app.
const spelers: TreinSpeler[] = [
  { naam: 'Luca', figuurtje: { ...basisFiguurtje('blauw'), haar: 'stekels', shirt: 'dino', shirtKleur: 'groen', extra: 'cape' }, lezer: true, oefeningen: ['sommen', 'tafels', 'tot1000'], tikken: false, kroko: true },
  { naam: 'Yuna', figuurtje: { ...basisFiguurtje('paars'), haar: 'staartjes', haarKleur: 'kastanje', shirt: 'ster', shirtKleur: 'paars', broek: 'rok', broekKleur: 'roze' }, lezer: false, oefeningen: ['lezen', 'woorden'], tikken: true, kroko: false },
  { naam: 'Feline', figuurtje: { ...basisFiguurtje('roze'), haar: 'lang', haarKleur: 'blond', shirtKleur: 'geel', broek: 'salopette' }, lezer: false, oefeningen: ['kijken', 'tellen'], tikken: true, kroko: false },
]

function Proef() {
  const [wie, setWie] = useState(() => Math.max(0, spelers.findIndex((s) => `#${s.naam.toLowerCase()}` === location.hash)))
  return (
    <>
      <nav className="proef-wie" aria-label="Wie speelt er?">
        {spelers.map((s, i) => <button key={s.naam} type="button" aria-pressed={i === wie} onClick={() => setWie(i)}>{s.naam}</button>)}
      </nav>
      <main><TreinSpel key={wie} speler={spelers[wie]} /></main>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<StrictMode><Proef /></StrictMode>)
