// Geschilderde stukken omkleuren naar de keuze van het kind. De verfstreken blijven: elk punt houdt zijn helderheid
// tegenover het gemiddelde van het vlak, en de donkere lijn eromheen blijft donker. Werkt op gewone beeldpunten (geen DOM).
export type Rgb = [r: number, g: number, b: number]
export interface Punten { data: Uint8ClampedArray; width: number; height: number }

export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb
const helder = (r: number, g: number, b: number) => .3 * r + .59 * g + .11 * b
/** Tint in graden, verzadiging 0 tot 1. */
function tintVan(r: number, g: number, b: number): [tint: number, verzadigd: number] {
  const hoog = Math.max(r, g, b), d = hoog - Math.min(r, g, b)
  if (!d) return [0, 0]
  const t = hoog === r ? ((g - b) / d + 6) % 6 : hoog === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [t * 60, d / hoog]
}

export type Test = (r: number, g: number, b: number) => boolean
const binnen = (van: number, tot: number, minstens: number): Test => (r, g, b) => { const [t, v] = tintVan(r, g, b); return v >= minstens && (van <= tot ? t >= van && t <= tot : t >= van || t <= tot) }
export const isHuid = binnen(25, 56, .55)
export const isRood = binnen(340, 14, .45)
export const isBlauw = binnen(200, 250, .3)
export const isOranje = binnen(16, 40, .5)
export const isTurkoois = binnen(160, 205, .2)
export const isPaars = binnen(265, 335, .12)
export const isGroen = binnen(55, 105, .3)
export const isGlitter = binnen(300, 350, .1)
const isBruinig = binnen(0, 36, .4)
/** Bruin haar of bruine wol, niet het felle oranje van een helm. */
export const isBruin: Test = (r, g, b) => Math.max(r, g, b) < 244 && isBruinig(r, g, b)
/** Het grijze metaal van de robottrui. */
export const isGrijs: Test = (r, g, b) => tintVan(r, g, b)[1] < .3 && (b >= g - 4)
/** Witte en crème opdruk. */
export const isWit: Test = (r, g, b) => Math.min(r, g, b) > 100 && tintVan(r, g, b)[1] < .36

/** Welke punten horen erbij: 1 of 0 per punt. */
export type Masker = Uint8Array
export function maskerVan(p: Punten, test: Test, mag?: (x: number, y: number) => boolean): Masker {
  const uit = new Uint8Array(p.width * p.height), d = p.data
  for (let i = 0; i < uit.length; i++) {
    const j = i * 4
    if (d[j + 3] > 8 && (!mag || mag(i % p.width, Math.floor(i / p.width))) && test(d[j], d[j + 1], d[j + 2])) uit[i] = 1
  }
  return uit
}
/** Alleen het deel van een masker dat aan een van de startpunten vastzit (de huid, en niet de gouden kroon erboven). */
export function vastAan(m: Masker, breed: number, start: [x: number, y: number][]): Masker {
  const uit = new Uint8Array(m.length), rij: number[] = []
  const zet = (i: number) => { if (m[i] && !uit[i]) { uit[i] = 1; rij.push(i) } }
  for (const [x, y] of start) zet(Math.round(y) * breed + Math.round(x))
  while (rij.length) {
    const i = rij.pop()!, x = i % breed
    if (x > 0) zet(i - 1)
    if (x < breed - 1) zet(i + 1)
    if (i >= breed) zet(i - breed)
    if (i + breed < m.length) zet(i + breed)
  }
  return uit
}

/** Verft de punten van het masker in de nieuwe kleur. */
export function verf(p: Punten, m: Masker, naar: Rgb) {
  const d = p.data
  let som = 0, n = 0
  for (let i = 0; i < m.length; i++) if (m[i]) { const j = i * 4, l = helder(d[j], d[j + 1], d[j + 2]); if (l > 45) { som += l; n++ } }
  if (!n) return
  const midden = som / n
  for (let i = 0; i < m.length; i++) if (m[i]) {
    const j = i * 4, l = helder(d[j], d[j + 1], d[j + 2])
    // de donkere rand vloeit vanzelf over in de oude lijnkleur
    const w = Math.min(1, Math.max(0, (l / midden - .28) / .3)), f = l / midden
    for (let k = 0; k < 3; k++) {
      const nieuw = f <= 1 ? naar[k] * f : naar[k] + (255 - naar[k]) * Math.min(1, (f - 1) * .55)
      d[j + k] = d[j + k] * (1 - w) + nieuw * w
    }
  }
}

/** Ligt een punt binnen een veelhoek? */
export function binnenVeelhoek(x: number, y: number, hoeken: [x: number, y: number][]) {
  let erin = false
  for (let i = 0, j = hoeken.length - 1; i < hoeken.length; j = i++) {
    const [ax, ay] = hoeken[i], [bx, by] = hoeken[j]
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) erin = !erin
  }
  return erin
}
