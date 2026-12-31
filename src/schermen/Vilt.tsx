import type { ReactNode } from 'react'
import vilt from '../assets/kamers/vilt.webp'

/** Een ronde lap vilt met een geborduurd lijnicoontje (24 × 24): zo passen ook de getekende icoontjes bij de geschilderde kamers. */
export default function Vilt({ kleur, paden, className, children }: { kleur: string; paden?: string[]; className?: string; children?: ReactNode }) {
  return (
    <svg className={`vilt${className ? ` ${className}` : ''}`} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="48.5" fill={kleur} />
      <image href={vilt} width="100" height="100" className="vilt-stof" />
      <circle cx="50" cy="50" r="42" className="vilt-steek" />
      {children ?? (
        <svg x="23" y="23" width="54" height="54" viewBox="0 0 24 24" className="vilt-draad">
          <g transform="translate(0 .9)" stroke="#3A1408" opacity=".45">{paden?.map((d) => <path key={d} d={d} />)}</g>
          <g stroke="#FFF6E0">{paden?.map((d) => <path key={d} d={d} />)}</g>
        </svg>
      )}
    </svg>
  )
}

/** De verffilter: een donkere omlijning, korrel en zacht licht over een vlakke tekening. Eén keer per scherm; css verwijst ernaar met url(#schilder). */
export function SchilderFilter() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <filter id="schilder" x="-8%" y="-8%" width="116%" height="116%" colorInterpolationFilters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius="2" result="dik" />
        <feFlood floodColor="#4A1E12" /><feComposite in2="dik" operator="in" result="rand" />
        <feTurbulence type="fractalNoise" baseFrequency=".05 .13" numOctaves="3" seed="4" />
        <feColorMatrix values=".5 0 0 0 .76  .5 0 0 0 .76  .5 0 0 0 .76  0 0 0 0 1" result="korrel" />
        <feGaussianBlur in="SourceAlpha" stdDeviation="7" />
        <feDiffuseLighting surfaceScale="7" diffuseConstant="1.3" lightingColor="#FFF4DC" result="licht"><feDistantLight azimuth="235" elevation="62" /></feDiffuseLighting>
        <feBlend in="SourceGraphic" in2="korrel" mode="multiply" /><feBlend in2="licht" mode="multiply" />
        <feComposite in2="SourceAlpha" operator="in" result="verf" />
        <feMerge><feMergeNode in="rand" /><feMergeNode in="verf" /></feMerge>
      </filter>
      {/* Mijn huis is zelf al geschilderd (tegels, licht): enkel de omlijning en wat bolling voor de vlakke extraatjes. */}
      <filter id="omlijnd" x="-8%" y="-8%" width="116%" height="116%" colorInterpolationFilters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius="2" result="dik" />
        <feFlood floodColor="#3B1811" /><feComposite in2="dik" operator="in" result="rand" />
        <feMerge><feMergeNode in="rand" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </svg>
  )
}
