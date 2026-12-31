import dieren from '../assets/kamers/dieren.webp'
import dingen from '../assets/kamers/dingen.webp'
import klein from '../assets/kamers/klein.webp'
import buiten from '../assets/kamers/buiten.webp'
import muur from '../assets/kamers/taakkamer.webp'
import taken from '../assets/kamers/taken.webp'
import type { HuisdierSoort, Stadium } from '../data/huisdier.ts'
import type { Kleur } from '../data/gezin.ts'
import { themaIllustratie } from '../data/themaIllustraties.ts'
import { dierSvg, eiSvg, kamerSvg, type Stemming } from '../lib/huisdierTekening.ts'

/** Het huisdier zelf (ei, baby, kind of groot) als prent. */
export function HuisdierPrent({ soort, stadium, stemming = 'blij', klas = '' }: { soort: HuisdierSoort; stadium: Stadium; stemming?: Stemming; klas?: string }) {
  return <span className={`hd-prent ${klas}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: stadium === 'ei' ? eiSvg(soort, false, dieren) : dierSvg(soort, stadium, stemming, dieren) }} />
}

/** Het huisdier in zijn geschilderde kamer; door het raam zie je het thema van het kind. */
export function HuisdierKamer({ thema, soort, stadium, stemming, bubbel, bijna }: {
  thema: Kleur | null | undefined; soort: HuisdierSoort; stadium: Stadium; stemming: Stemming; bubbel: 'eten' | 'hart' | null; bijna?: boolean
}) {
  return <span className="hd-kamer-prent" aria-hidden="true" dangerouslySetInnerHTML={{ __html: kamerSvg({ muur, dingen, taken, klein, dieren, raam: (thema && themaIllustratie(thema)) || buiten }, soort, stadium, stemming, bubbel, bijna) }} />
}

export const Hartje = ({ g = 26, vol = true }: { g?: number; vol?: boolean }) => (
  <svg className={vol ? undefined : 'hartje-leeg'} viewBox="906 6 232 206" width={g} height={g} aria-hidden="true"><image href={klein} width="1200" height="600" /></svg>
)
export const Pootje = ({ g = 30, vol = true }: { g?: number; vol?: boolean }) => (
  <svg viewBox="0 0 24 24" width={g} height={g} aria-hidden="true">
    <g fill={vol ? '#8A5A2B' : '#fff'} stroke={vol ? '#5E3A15' : '#9AA6B5'} strokeWidth="1.3">
      <ellipse cx="12" cy="16" rx="5" ry="4" /><circle cx="6" cy="10" r="2.2" /><circle cx="10" cy="6.5" r="2.2" /><circle cx="14" cy="6.5" r="2.2" /><circle cx="18" cy="10" r="2.2" />
    </g>
  </svg>
)
export const hartjes = (n: number, g: number) => [1, 2, 3, 4, 5].map((i) => <Hartje key={i} g={g} vol={i <= n} />)
