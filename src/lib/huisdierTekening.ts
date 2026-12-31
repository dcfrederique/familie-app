// Tekeningen van het huisdier (eigen ontwerp, docs/huisdier.md): ei, vier soorten in drie stadia en de kamer eromheen.
import type { HuisdierSoort, Stadium } from '../data/huisdier.ts'

const HART_PAD = 'M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z'
const ETEN_PAD = 'M3 12h18a9 9 0 0 1-18 0zM8 8c0-2 1-2 1-4M12 8c0-2 1-2 1-4M16 8c0-2 1-2 1-4'
const hart = (g: number) => `<svg viewBox="0 0 24 24" width="${g}" height="${g}"><path d="${HART_PAD}" fill="#EF5A7A" stroke="#B02A4A" stroke-width="1.5" stroke-linejoin="round"/></svg>`

const KLEUREN: Record<HuisdierSoort, { naam: string; kleur: string; buik: string; donker: string }> = {
  hond: { naam: 'Hondje', kleur: '#D9A25F', buik: '#F6DDB5', donker: '#8B5A2B' },
  kat: { naam: 'Katje', kleur: '#F29A5B', buik: '#FFE3C8', donker: '#B85F22' },
  konijn: { naam: 'Konijntje', kleur: '#C9B8F0', buik: '#F3EDFF', donker: '#8A6FD0' },
  dino: { naam: 'Dinootje', kleur: '#7CCB7A', buik: '#E4F6C8', donker: '#3F8F47' },
  leeuw: { naam: 'Leeuwtje', kleur: '#F2B94B', buik: '#FFE7A8', donker: '#B8691E' },
  uil: { naam: 'Uiltje', kleur: '#A8785A', buik: '#F1DDBF', donker: '#6B4430' },
  olifant: { naam: 'Olifantje', kleur: '#9DB0C4', buik: '#D9E4EE', donker: '#6F859C' },
  aap: { naam: 'Aapje', kleur: '#A9733C', buik: '#F3D3A6', donker: '#6B4423' },
  beer: { naam: 'Beertje', kleur: '#8B5E3C', buik: '#D9B48A', donker: '#5C3B22' },
  pinguin: { naam: 'Pinguïn', kleur: '#2F3E57', buik: '#FFFFFF', donker: '#F2A33A' },
  vos: { naam: 'Vosje', kleur: '#E8793A', buik: '#FFF1E0', donker: '#8A3B14' },
  eenhoorn: { naam: 'Eenhoorntje', kleur: '#F3EAFB', buik: '#FFFFFF', donker: '#E58AC8' },
}

interface Onderdelen { staart?: string; achter?: string; snuit?: string; voor?: string; zonderMond?: boolean }
const L = UIT_LIJN()
function UIT_LIJN() { return 'stroke="#1C2433" stroke-width="2.5" stroke-linejoin="round"' }
/** Wat elke nieuwe soort anders heeft dan het basisjasje (staart, oren, snuit, mannetje, slurf, horen). */
const NIEUW: Partial<Record<HuisdierSoort, (k: string, b: string, d: string) => Onderdelen>> = {
  leeuw: (k, b, d) => ({
    staart: `<path d="M142 150q34 4 30-38" stroke="${k}" stroke-width="12" stroke-linecap="round" fill="none"/><circle cx="172" cy="108" r="12" fill="${d}" ${L}/>`,
    achter: `<circle cx="100" cy="94" r="62" fill="${d}" ${L}/><circle cx="62" cy="48" r="13" fill="${k}" ${L}/><circle cx="138" cy="48" r="13" fill="${k}" ${L}/>`,
    snuit: `<ellipse cx="100" cy="110" rx="22" ry="15" fill="${b}"/><path d="M93 101q7-6 14 0q-2 7-7 7t-7-7z" fill="#1C2433"/>`,
  }),
  uil: (_k, _b, d) => ({
    staart: '',
    achter: `<path d="M60 70l-10-34l32 16z" fill="${d}" ${L}/><path d="M140 70l10-34l-32 16z" fill="${d}" ${L}/><ellipse cx="50" cy="146" rx="14" ry="30" transform="rotate(12 50 146)" fill="${d}" ${L}/><ellipse cx="150" cy="146" rx="14" ry="30" transform="rotate(-12 150 146)" fill="${d}" ${L}/>`,
    snuit: `<circle cx="80" cy="94" r="17" fill="#fff" ${L}/><circle cx="120" cy="94" r="17" fill="#fff" ${L}/><path d="M91 104l9 16l9-16z" fill="#F2A33A" ${L}/>`,
    zonderMond: true,
  }),
  olifant: (k, _b, d) => ({
    staart: `<path d="M142 150q16-4 14-22" stroke="${k}" stroke-width="7" stroke-linecap="round" fill="none"/>`,
    achter: `<ellipse cx="46" cy="94" rx="28" ry="36" fill="${k}" ${L}/><ellipse cx="46" cy="94" rx="16" ry="24" fill="#F5B3C3"/><ellipse cx="154" cy="94" rx="28" ry="36" fill="${k}" ${L}/><ellipse cx="154" cy="94" rx="16" ry="24" fill="#F5B3C3"/>`,
    snuit: `<path d="M88 104h24q4 40 -6 52q-6 6 -12 -2q4 -20 -6 -50z" fill="${k}" ${L}/><path d="M92 128h14M92 140h12" stroke="${d}" stroke-width="2" stroke-linecap="round"/>`,
    voor: `<path d="M70 112q-8 16 4 22q6-8 2-20z" fill="#fff" ${L}/><path d="M130 112q8 16 -4 22q-6-8 -2-20z" fill="#fff" ${L}/>`,
    zonderMond: true,
  }),
  aap: (k, b, d) => ({
    staart: `<path d="M142 156q40 8 34-36q-4-14 -16-8" stroke="${k}" stroke-width="10" stroke-linecap="round" fill="none"/>`,
    achter: `<circle cx="52" cy="92" r="18" fill="${k}" ${L}/><circle cx="52" cy="92" r="10" fill="#F5B3C3"/><circle cx="148" cy="92" r="18" fill="${k}" ${L}/><circle cx="148" cy="92" r="10" fill="#F5B3C3"/>`,
    snuit: `<path d="M64 84q36-22 72 0q8 30-6 44q-30 12-60 0q-14-14-6-44z" fill="${b}"/><circle cx="94" cy="110" r="2.6" fill="${d}"/><circle cx="106" cy="110" r="2.6" fill="${d}"/>`,
  }),
  beer: (k, b, _d) => ({
    staart: `<circle cx="144" cy="158" r="9" fill="${k}" ${L}/>`,
    achter: `<circle cx="62" cy="58" r="17" fill="${k}" ${L}/><circle cx="62" cy="58" r="9" fill="${b}"/><circle cx="138" cy="58" r="17" fill="${k}" ${L}/><circle cx="138" cy="58" r="9" fill="${b}"/>`,
    snuit: `<ellipse cx="100" cy="110" rx="22" ry="16" fill="${b}"/><path d="M92 102q8-6 16 0q-2 7-8 7t-8-7z" fill="#1C2433"/>`,
  }),
  pinguin: (k, _b, d) => ({
    staart: `<path d="M140 168l18 8l-6-18z" fill="${k}" ${L}/>`,
    achter: `<ellipse cx="50" cy="146" rx="12" ry="28" transform="rotate(16 50 146)" fill="${k}" ${L}/><ellipse cx="150" cy="146" rx="12" ry="28" transform="rotate(-16 150 146)" fill="${k}" ${L}/>`,
    snuit: `<path d="M66 84q34-22 68 0q4 34-34 40q-38-6-34-40z" fill="#fff"/><path d="M90 104q10-6 20 0l-10 14z" fill="${d}" ${L}/>`,
    voor: `<ellipse cx="76" cy="182" rx="17" ry="7" fill="${d}" ${L}/><ellipse cx="124" cy="182" rx="17" ry="7" fill="${d}" ${L}/>`,
    zonderMond: true,
  }),
  vos: (k, b, d) => ({
    staart: `<path d="M142 150q46-6 36-44q-18 16-36 10z" fill="${k}" ${L}/><path d="M168 116q10-2 12 6q-8 4-14 0z" fill="#fff"/>`,
    achter: `<path d="M56 72l-10-40l38 20z" fill="${k}" ${L}/><path d="M56 56l-4-16l16 8z" fill="${d}"/><path d="M144 72l10-40l-38 20z" fill="${k}" ${L}/><path d="M144 56l4-16l-16 8z" fill="${d}"/>`,
    snuit: `<path d="M62 100q38-12 76 0q-8 22 -38 28q-30-6 -38-28z" fill="${b}"/><circle cx="100" cy="112" r="6" fill="#1C2433"/>`,
  }),
  eenhoorn: (k, b, d) => ({
    staart: `<path d="M142 150q34 8 30-30q-12 14-30 10z" fill="${d}" ${L}/>`,
    achter: `<path d="M64 56q-24 4-24 36q12-10 24-12z" fill="${d}" ${L}/><path d="M60 70l-8-28l26 12z" fill="${k}" ${L}/><path d="M140 70l8-28l-26 12z" fill="${k}" ${L}/>`,
    snuit: `<ellipse cx="100" cy="112" rx="20" ry="13" fill="${b}"/><circle cx="92" cy="112" r="2.6" fill="${d}"/><circle cx="108" cy="112" r="2.6" fill="${d}"/>`,
    voor: `<path d="M90 54l10-40l10 40z" fill="#F6C84C" ${L}/><path d="M92 40l16-4M94 28l12-3" stroke="#B8800F" stroke-width="2" stroke-linecap="round"/>`,
  }),
}
const SCHAAL: Record<string, number> = { baby: 0.6, kind: 0.8, groot: 1 }
const INKT = '#1C2433'
// Het geschilderde blad (src/assets/kamers/dieren.webp, gemaakt met scripts/schilder): twaalf dieren, twaalf eieren, sjaal, halsband en slurf.
const VOLGORDE: HuisdierSoort[] = ['hond', 'kat', 'konijn', 'dino', 'leeuw', 'uil', 'olifant', 'aap', 'beer', 'pinguin', 'vos', 'eenhoorn']
const CEL = 400, KOLOM = 6, SJAAL = 24, BAND = 25, SLURF = 26
const cel = (blad: string, n: number) =>
  `<svg width="200" height="200" viewBox="${(n % KOLOM) * CEL} ${Math.floor(n / KOLOM) * CEL} ${CEL} ${CEL}"><image href="${blad}" width="${KOLOM * CEL}" height="${5 * CEL}"/></svg>`
/** Met `blad` is het het geschilderde ei, zonder blad de vectortekening (voor wie geen beelden kan laden, zoals het dorp). */
export function eiSvg(soort: HuisdierSoort, bijna = false, blad?: string): string {
  if (blad) return `<svg viewBox="0 0 200 200" aria-hidden="true"><ellipse cx="100" cy="184" rx="48" ry="8" fill="rgba(58,20,8,.22)"/>${cel(blad, 12 + VOLGORDE.indexOf(soort))}${bijna ? '<path d="M50 104l16-10 12 16 14-18 13 19 14-17 13 14 18-10" fill="none" stroke="#3B1811" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/><path d="M50 106.5l16-10 12 16 14-18 13 19 14-17 13 14 18-10" fill="none" stroke="#FFF3D8" stroke-width="1.6" opacity=".7" stroke-linejoin="round"/>' : ''}</svg>`
  const s = KLEUREN[soort]
  return `<svg viewBox="0 0 200 200" aria-hidden="true">
    <ellipse cx="100" cy="184" rx="48" ry="8" fill="rgba(0,0,0,.14)"/>
    <path d="M100 18c36 0 54 54 54 94 0 36-24 70-54 70s-54-34-54-70c0-40 18-94 54-94z" fill="${s.buik}" stroke="${INKT}" stroke-width="3"/>
    <g fill="${s.kleur}" opacity=".95"><circle cx="78" cy="70" r="11"/><circle cx="124" cy="96" r="14"/><circle cx="86" cy="130" r="13"/><circle cx="122" cy="150" r="9"/><circle cx="106" cy="46" r="7"/></g>
    ${bijna ? `<path d="M64 98l16 14 12-16 14 16 14-14 16 14" fill="none" stroke="${INKT}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
    <path d="M70 52q12-14 28-16" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".75"/>
  </svg>`
}
export type Stemming = 'blij' | 'honger' | 'slaap' | 'wassen' | 'eten' | 'trots'
export function dierSvg(soort: HuisdierSoort, stadium: Stadium, stemming: Stemming = 'blij', blad?: string): string {
  const UIT = blad ? '#3B1811' : INKT
  if (stadium === 'ei') return eiSvg(soort, false, blad)
  const s = KLEUREN[soort], k = s.kleur, b = s.buik, d = s.donker, sc = SCHAAL[stadium]
  const nw = NIEUW[soort]?.(k, b, d)
  const staart = nw ? nw.staart ?? '' : ({
    hond: `<path d="M142 142q26-6 24-34" stroke="${d}" stroke-width="13" stroke-linecap="round" fill="none"/>`,
    kat: `<path d="M142 156q36 6 28-40" stroke="${k}" stroke-width="13" stroke-linecap="round" fill="none"/><path d="M168 126q4 12 0 22" stroke="${d}" stroke-width="13" stroke-linecap="round" fill="none"/>`,
    konijn: `<circle cx="146" cy="156" r="12" fill="${b}" stroke="${UIT}" stroke-width="2.5"/>`,
    dino: `<path d="M138 150q40 6 46-24q-8 12-26 12z" fill="${k}" stroke="${UIT}" stroke-width="2.5" stroke-linejoin="round"/>`,
  } as Record<string, string>)[soort]
  const rug = soort === 'dino' ? `<g fill="${d}" stroke="${UIT}" stroke-width="2" stroke-linejoin="round"><path d="M138 120l14-16 4 22z"/><path d="M142 140l18-10 0 22z"/></g>` : ''
  const oorAchter = nw ? nw.achter ?? '' : ({
    hond: `<ellipse cx="58" cy="90" rx="15" ry="28" transform="rotate(14 58 90)" fill="${d}" stroke="${UIT}" stroke-width="2.5"/><ellipse cx="142" cy="90" rx="15" ry="28" transform="rotate(-14 142 90)" fill="${d}" stroke="${UIT}" stroke-width="2.5"/>`,
    kat: `<path d="M58 70l-8-40 38 22z" fill="${k}" stroke="${UIT}" stroke-width="2.5" stroke-linejoin="round"/><path d="M60 62l-3-20 18 12z" fill="#F59AC8"/><path d="M142 70l8-40-38 22z" fill="${k}" stroke="${UIT}" stroke-width="2.5" stroke-linejoin="round"/><path d="M140 62l3-20-18 12z" fill="#F59AC8"/>`,
    konijn: `<ellipse cx="76" cy="34" rx="13" ry="38" transform="rotate(-6 76 34)" fill="${k}" stroke="${UIT}" stroke-width="2.5"/><ellipse cx="76" cy="38" rx="6" ry="26" transform="rotate(-6 76 38)" fill="#F59AC8"/><ellipse cx="124" cy="34" rx="13" ry="38" transform="rotate(6 124 34)" fill="${k}" stroke="${UIT}" stroke-width="2.5"/><ellipse cx="124" cy="38" rx="6" ry="26" transform="rotate(6 124 38)" fill="#F59AC8"/>`,
    dino: `<g fill="${d}" stroke="${UIT}" stroke-width="2.5" stroke-linejoin="round"><path d="M72 56l6-22 10 18z"/><path d="M90 50l10-26 10 26z"/><path d="M112 52l10-18 6 22z"/></g>`,
  } as Record<string, string>)[soort]
  const snuit = nw ? nw.snuit ?? '' : soort === 'dino'
    ? `<ellipse cx="100" cy="110" rx="26" ry="16" fill="${b}"/><circle cx="92" cy="106" r="2.4" fill="${d}"/><circle cx="108" cy="106" r="2.4" fill="${d}"/>`
    : `<ellipse cx="100" cy="110" rx="22" ry="15" fill="${b}"/><path d="M93 101q7-6 14 0q-2 7-7 7t-7-7z" fill="${soort === 'konijn' ? '#E56A9A' : UIT}"/>` +
      (soort === 'kat' ? `<path d="M64 108l-24-4M64 114l-24 6M136 108l24-4M136 114l24 6" stroke="${UIT}" stroke-width="2" stroke-linecap="round"/>` : '')
  const streep = soort === 'kat' ? `<path d="M92 52l4 14M100 50v16M108 52l-4 14" stroke="${d}" stroke-width="5" stroke-linecap="round"/>` : ''
  const open = (dx: number) => blad
    ? `<ellipse cx="${dx}" cy="94.5" rx="8" ry="9" fill="${UIT}"/><ellipse cx="${dx + 0.6}" cy="97" rx="5.4" ry="5.6" fill="#7A4226"/><ellipse cx="${dx}" cy="94" rx="5" ry="6" fill="#1D0C0A"/><ellipse cx="${dx - 2.6}" cy="90.5" rx="2.7" ry="3.1" fill="#fff"/><circle cx="${dx + 3}" cy="98.5" r="1.3" fill="#fff" opacity=".7"/>`
    : `<ellipse cx="${dx}" cy="94" rx="7" ry="8.5" fill="${UIT}"/><circle cx="${dx + 2.5}" cy="90.5" r="2.6" fill="#fff"/>`
  let ogen: string, mond: string, extra = ''
  if (stemming === 'slaap') {
    ogen = `<path d="M70 96q9 7 18 0M112 96q9 7 18 0" fill="none" stroke="${UIT}" stroke-width="3.4" stroke-linecap="round"/>`
    mond = `<path d="M94 122q6 3 12 0" fill="none" stroke="${UIT}" stroke-width="3" stroke-linecap="round"/>`
    extra = `<g font-family="Baloo 2" font-weight="800" fill="#6A4FB0"><text x="140" y="56" font-size="22">z</text><text x="154" y="40" font-size="16">z</text></g>`
  } else if (stemming === 'wassen') {
    ogen = `<path d="M70 98q9-9 18 0M112 98q9-9 18 0" fill="none" stroke="${UIT}" stroke-width="3.4" stroke-linecap="round"/>`
    mond = `<path d="M88 118q12 12 24 0z" fill="#7A2E2E" stroke="${UIT}" stroke-width="2.4" stroke-linejoin="round"/>`
    extra = `<g fill="#fff" stroke="#58B7E8" stroke-width="2.4" opacity=".95"><circle cx="46" cy="60" r="12"/><circle cx="154" cy="52" r="9"/><circle cx="38" cy="108" r="7"/><circle cx="164" cy="104" r="12"/><circle cx="96" cy="30" r="8"/></g><path d="M60 62l-6-6" stroke="#58B7E8" stroke-width="2" stroke-linecap="round"/>`
  } else if (stemming === 'eten') {
    ogen = open(80) + open(120)
    mond = `<ellipse cx="100" cy="124" rx="11" ry="10" fill="#7A2E2E" stroke="${UIT}" stroke-width="2.4"/><path d="M92 128q8 6 16 0" fill="#F59AC8"/>`
  } else if (stemming === 'honger') {
    ogen = open(80) + open(120) + `<path d="M68 78q12-8 22-2M132 78q-12-8-22-2" fill="none" stroke="${UIT}" stroke-width="3" stroke-linecap="round"/>`
    mond = `<path d="M92 126q8-7 16 0" fill="none" stroke="${UIT}" stroke-width="3.2" stroke-linecap="round"/>`
  } else if (stemming === 'trots') {
    ogen = `<path d="M70 98q9-9 18 0M112 98q9-9 18 0" fill="none" stroke="${UIT}" stroke-width="3.4" stroke-linecap="round"/>`
    mond = `<path d="M86 116q14 16 28 0z" fill="#7A2E2E" stroke="${UIT}" stroke-width="2.4" stroke-linejoin="round"/><path d="M92 124q8 5 16 0" fill="#F59AC8"/>`
  } else {
    ogen = open(80) + open(120)
    mond = `<path d="M90 120q10 9 20 0" fill="none" stroke="${UIT}" stroke-width="3.2" stroke-linecap="round"/>`
  }
  const wangen = `<circle cx="64" cy="112" r="8" fill="#F29A9A" opacity=".6"/><circle cx="136" cy="112" r="8" fill="#F29A9A" opacity=".6"/>`
  const sjaal = stadium === 'groot' ? `<path d="M58 128q42 22 84 0l-4 16q-38 18-76 0z" fill="#E23B3B" stroke="${UIT}" stroke-width="2.5" stroke-linejoin="round"/><path d="M128 138l8 26 12-4-8-24z" fill="#E23B3B" stroke="${UIT}" stroke-width="2.5" stroke-linejoin="round"/>`
    : stadium === 'kind' ? `<path d="M64 128q36 16 72 0" fill="none" stroke="#2D6BD6" stroke-width="7" stroke-linecap="round"/>` : ''
  if (blad) {
    const hals = stadium === 'groot' ? cel(blad, SJAAL) : stadium === 'kind' ? cel(blad, BAND) : ''
    return `<svg viewBox="0 0 200 200" aria-hidden="true"><ellipse cx="100" cy="184" rx="${58 * sc}" ry="${8 * sc}" fill="rgba(58,20,8,.22)"/><g transform="translate(100 183) scale(${sc}) translate(-100 -183)">${cel(blad, VOLGORDE.indexOf(soort))}${hals}${hals && soort === 'olifant' ? cel(blad, SLURF) : ''}${ogen}${nw?.zonderMond ? '' : mond}${extra}</g></svg>`
  }
  return `<svg viewBox="0 0 200 200" aria-hidden="true">
    <ellipse cx="100" cy="184" rx="${50 * sc}" ry="${8 * sc}" fill="rgba(0,0,0,.14)"/>
    <g transform="translate(100 183) scale(${sc}) translate(-100 -183)">
      ${staart}
      ${oorAchter}
      <ellipse cx="100" cy="142" rx="44" ry="40" fill="${k}" stroke="${UIT}" stroke-width="3"/>
      ${rug}
      <ellipse cx="100" cy="152" rx="27" ry="26" fill="${b}"/>
      <ellipse cx="74" cy="178" rx="17" ry="9" fill="${k}" stroke="${UIT}" stroke-width="2.8"/><ellipse cx="126" cy="178" rx="17" ry="9" fill="${k}" stroke="${UIT}" stroke-width="2.8"/>
      ${sjaal}
      <ellipse cx="100" cy="92" rx="47" ry="43" fill="${k}" stroke="${UIT}" stroke-width="3"/>
      ${streep}${snuit}${wangen}${ogen}${nw?.zonderMond ? '' : mond}${extra}${nw?.voor ?? ''}
    </g>
  </svg>`
}


/** De beelden voor de kamer: de geschilderde muur, de voorwerpen en de prent van het thema (die staat buiten het raam). */
export interface KamerBeelden { muur: string; dingen: string; taken: string; klein: string; dieren: string; raam: string }

/** De geschilderde kamer van het huisdier: raam met het thema van het kind, speelgoedkist, tapijt, eetbak en (voor het ei) het mandje. */
export function kamerSvg(beelden: KamerBeelden, soort: HuisdierSoort, stadium: Stadium, stemming: Stemming, bubbel: 'eten' | 'hart' | null, bijna = false): string {
  const ei = stadium === 'ei', fig = ei ? eiSvg(soort, bijna, beelden.dieren) : dierSvg(soort, stadium, stemming, beelden.dieren), grootte = ei ? 210 : 320
  // Een stuk van een blad op zijn plaats: vak [x, y, breed, hoog], uitsnede op het blad en de maat van dat blad.
  const stuk = (href: string, [x, y, b, h]: number[], [ux, uy, ub, uh]: number[], [bb, bh]: number[]) =>
    `<svg x="${x}" y="${y}" width="${b}" height="${h}" viewBox="${ux} ${uy} ${ub} ${uh}"><image href="${href}" width="${bb}" height="${bh}"/></svg>`
  const schaduw = (x: number, y: number, r: number) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.16}" fill="#3A1408" opacity=".28"/>`
  const bol = bubbel === 'eten' ? `<g transform="translate(396 56)"><path d="M0 0h140a22 22 0 0 1 22 22v52a22 22 0 0 1-22 22H72l-26 26 2-26H22A22 22 0 0 1 0 74z" fill="#fff" stroke="${INKT}" stroke-width="3" stroke-linejoin="round"/><g transform="translate(40 18) scale(3)" fill="none" stroke="#E56A5A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${ETEN_PAD}"/></g></g>`
    : bubbel === 'hart' ? `<g transform="translate(396 70)">${[0, 1, 2].map((i) => `<g transform="translate(${i * 44} ${i % 2 ? 12 : 0})">${hart(40)}</g>`).join('')}</g>` : ''
  return `<svg class="kamer-svg" viewBox="60 0 520 420" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <rect x="-900" y="-900" width="2400" height="1500" fill="#2F7F6E"/>
    <image href="${beelden.muur}" x="-355" y="-315" width="1351" height="760"/>
    <defs><clipPath id="hd-ruit"><circle cx="150" cy="96" r="66"/></clipPath><clipPath id="hd-lijst"><circle cx="150" cy="96" r="78"/></clipPath></defs>
    <image href="${beelden.raam}" x="70" y="30" width="160" height="132" preserveAspectRatio="xMidYMid slice" clip-path="url(#hd-ruit)"/>
    <g clip-path="url(#hd-lijst)">${stuk(beelden.muur, [68, 14, 164, 164], [190, 145, 330, 330], [2048, 1152])}</g>
    ${schaduw(142, 318, 82)}${stuk(beelden.taken, [66, 186, 150, 144], [733, 0, 555, 532], [2048, 1536])}
    ${ei ? schaduw(330, 398, 150) + stuk(beelden.dingen, [180, 218, 300, 198], [1537, 830, 482, 319], [2048, 1536]) : schaduw(330, 366, 108)}
    <svg class="hd-dier" x="${330 - grootte / 2}" y="${ei ? 104 : 74}" width="${grootte}" height="${grootte}" viewBox="0 0 200 200">${fig.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>
    ${schaduw(520, 398, 62)}<g${stemming === 'honger' ? ' class="hd-kom-leeg"' : ''}>${stuk(beelden.klein, [464, 330, 112, 74], [306, 6, 288, 190], [1200, 600])}</g>
    ${bol}
  </svg>`
}

