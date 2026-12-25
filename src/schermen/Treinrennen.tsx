import { figuurtjeVan } from '../data/figuurtje.ts'
import type { Gebruiker } from '../data/gezin.ts'
import { treinOefeningen, treinOefeningenVoor, type TreinOefening } from '../data/treinrennen.ts'
import { useSessie } from '../lib/sessie.tsx'
import { gekozenNiveau, niveauBewaren } from '../lib/spelletjes/opslag.ts'
import SpelKader from './SpelKader.tsx'
import { Draai } from './Springen.tsx'
import TreinSpel from './TreinSpel.tsx'

// Treinrennen in de app (docs/treinrennen.md): elk kind speelt met zijn eigen figuurtje en zijn eigen oefeningen.
export default function Treinrennen() {
  return (
    <SpelKader titel="Treinrennen" vol terug={(id) => `/kind/${id}/kiezen`}>
      {(kind) => <Spel key={kind.id} kind={kind} />}
    </SpelKader>
  )
}

function Spel({ kind }: { kind: Gebruiker }) {
  const { bron, kinderen } = useSessie()
  const { oefeningen, kroko } = treinOefeningenVoor(kind, kinderen)
  const speler = { naam: kind.naam, figuurtje: figuurtjeVan(kind), lezer: kroko, oefeningen, kroko }
  return (
    <div className="spring-scherm">
      <Draai />
      <TreinSpel speler={speler} eigenTerug={false}
                 begin={{ oefening: gekozenNiveau<TreinOefening>(kind.id, 'treinrennen', oefeningen[0], oefeningen), kroko: gekozenNiveau(kind.id, 'treinrennen-kroko', kroko ? 'ja' : 'nee', ['ja', 'nee']) === 'ja' }}
                 opKeuze={(o, k) => { niveauBewaren(kind.id, 'treinrennen', o); niveauBewaren(kind.id, 'treinrennen-kroko', k ? 'ja' : 'nee') }}
                 // Een spelletje: geen sterren uit de pot, wel in het activiteitlog voor de ouders.
                 opEinde={(o, u, sec) => { void bron?.activiteitOpslaan(kind.id, 'treinrennen', { titel: treinOefeningen[o].naam, goed: u.goed }, sec).catch(() => {}) }} />
    </div>
  )
}
