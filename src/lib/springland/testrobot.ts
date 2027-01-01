// Testrobot voor Springland: hij kiest telkens de beste van enkele zetten door op een kopie van het spel vooruit te
// spelen. Zo bewijst springland.test.ts dat elk level uit te spelen is.
import type { SpringlandLevel } from '../../data/springland.ts'
import { maakMotor, STAP, T } from './motor.ts'

/** Een zet is een rij blokjes van 0,1 s: [richting, springknop ingedrukt, stampen]. */
type Zet = [richting: number, sprong: boolean, stamp?: boolean][]
const KORT = 14, LANG = 24

export interface Uitslag { klaar: boolean; tegel: string; tijd: number; keren: number; sterren: number; harten: number; spoor: string[] }

export function speelUit(level: SpringlandLevel, { zweven = false, stampen = false, vanzelf = false, zaad = 7, zetten = 16, maxTijd = 260 } = {}): Uitslag {
  // Met de zweefsjaal duurt een sprong langer, dus dan kijkt de robot verder vooruit.
  const BLOKJES = zweven && !level.baas ? LANG : KORT
  const m = maakMotor(level, { zweven, stampen, vanzelf, stil: true }), { h, spel, inv, baas } = m
  const kans = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647
  const speel = (z: Zet, n: number) => {
    for (let i = 0; i < n; i++) {
      const [d, j, st] = z[i]
      if (!vanzelf) { inv.r = d > 0; inv.l = d < 0 }
      if (st) m.stamp()
      if (j && !inv.sp) m.druk(); else if (!j && inv.sp) m.los()
      for (let k = 0; k < 0.1 / STAP - 0.01; k++) m.stap(STAP)
    }
  }
  const verzin = (): Zet => {
    const t = kans(), arena = baas.aan, d = arena ? (t < 0.38 ? 1 : t < 0.76 ? -1 : 0) : t < 0.75 ? 1 : t < 0.88 ? 0 : -1
    let j1 = Math.floor(kans() * 9), j2 = 99
    const l1 = 1 + Math.floor(kans() * 5)
    if (kans() < 0.6) j2 = j1 + l1 + 1 + Math.floor(kans() * 4)
    if (kans() < 0.2) j1 = j2 = 99
    const l2 = zweven && kans() < 0.7 ? 6 + Math.floor(kans() * 14) : 1 + Math.floor(kans() * 4), wissel = kans() < 0.3 ? Math.floor(kans() * BLOKJES) : 99, na = kans() < 0.5 ? 0 : kans() < 0.7 ? 1 : -1
    const klap = stampen && kans() < (baas.aan ? .6 : .3) ? j1 + 2 + Math.floor(kans() * 6) : -1
    return Array.from({ length: BLOKJES }, (_, i) => [i >= wissel ? na : d, (i >= j1 && i < j1 + l1) || (i >= j2 && i < j2 + l2), i === klap])
  }
  /** Lopen, dubbel springen en daarna de knop vasthouden. */
  const zweefsprong = (): Zet => { const j = Math.floor(kans() * 7), k = j + 4 + Math.floor(kans() * 2); return Array.from({ length: BLOKJES }, (_, i) => [1, (i >= j && i < k - 1) || i >= k]) }
  const steunOnder = () => {
    const cx = Math.floor(h.x / T)
    for (let cy = Math.max(0, Math.floor((h.y - 4) / T)); cy < level.rijen; cy++) if (m.steun(cx, cy)) return true
    return m.platen.some((p) => h.x > p.x - 20 && h.x < p.x + p.w + 20 && h.y <= p.y + 4)
      || m.winden.some((w) => zweven && Math.abs(h.x - w.x) < w.w / 2 && h.y > w.op)
  }
  let vorig: Zet | null = null, stil = 0, verst = 0
  const spoor: string[] = []
  while (!spel.klaar && spel.tijd < maxTijd && stil < 240) {
    const s = m.bewaar(), x0 = h.x, h0 = spel.harten, k0 = spel.keren, s0 = spel.sterren, b0 = baas.hits, g0 = m.barsten.filter((b) => b.weg).length
    let beste: Zet = verzin(), bw = -1e9
    for (let q = 0; q < zetten; q++) {
      const zet: Zet = q === 0 && vorig ? [...vorig.slice(2), [1, false], [1, false]] : q === 1 ? Array.from({ length: BLOKJES }, () => [1, false]) : q < 6 && zweven ? zweefsprong() : verzin()
      m.zet(s); speel(zet, BLOKJES)
      let w = (spel.harten - h0) * 900 + (spel.sterren - s0) * 10 - (spel.keren - k0) * 3000 + kans() * (stil > 20 ? 300 : 5)
      if (baas.aan) w += (baas.hits - b0) * 4000 - (baas.fase === 'klem' || baas.fase === 'vol' ? Math.abs(h.x - baas.x) : 0) * 0.5; else w += h.x - x0
      if (m.wis.fase === 1) w -= 2500
      w += (m.barsten.filter((b) => b.weg).length - g0) * 900
      if (!h.grond && !steunOnder() && !(zweven && h.zweefT > 0.5 && h.y < 9 * T)) w -= 500 + Math.max(0, h.y - 6 * T)
      if (spel.klaar) w += 5000
      if (w > bw) { bw = w; beste = zet }
    }
    const kv = spel.keren
    m.zet(s); speel(beste, 2); vorig = beste
    if (spel.keren > kv) spoor.push(`weer:${(x0 / T).toFixed(0)}`)
    if (h.x > verst + 4 || baas.aan) { verst = Math.max(verst, h.x); stil = baas.aan ? 0 : 0 } else stil++
  }
  return { klaar: spel.klaar, tegel: (h.x / T).toFixed(1), tijd: Math.round(spel.tijd), keren: spel.keren, sterren: spel.sterren, harten: spel.harten, spoor }
}
