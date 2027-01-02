import { Link } from 'react-router-dom'
import type { Gebruiker } from '../data/gezin.ts'
import { useGegevens } from '../lib/gegevens.ts'
import { useSessie } from '../lib/sessie.tsx'
import { leesVoor } from '../lib/voorlezen.ts'
import StukPrent from './StukPrent.tsx'
import './sterrenpot.css'

/** De oefening van vandaag op het eenvoudige startscherm; in de kamers hangt ze als kaartje op het prikbord. */
export default function OefenChip({ kind }: { kind: Gebruiker }) {
  const { bron } = useSessie()
  const { data } = useGegevens(bron ? () => bron.oefeningVandaag(kind.id) : null, [bron, kind.id])
  if (!data?.aan) return null
  return (
    <Link to={`/kind/${kind.id}/oefening`} className={`pot-chip${data.klaar ? ' vol' : ''}`} aria-label={`Oefening van vandaag${data.klaar ? ': gedaan' : ''}`}
          onClick={() => { if (!kind.kan_lezen) leesVoor('Oefening van vandaag') }}>
      <span style={{ width: 40, height: 48, display: 'grid' }}><StukPrent naam="bord" /></span>
      {kind.kan_lezen && <span><span className="display">Oefening</span><small>{data.klaar ? 'Gedaan!' : 'Van vandaag'}</small></span>}
    </Link>
  )
}
