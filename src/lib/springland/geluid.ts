// Springland: alle klanken en het deuntje, live gemaakt met Web Audio (geen geluidsbestanden). Luistert naar de
// geluidsknop van de app. Uitleg: docs/springland.md.
import { geluidAan } from '../spelletjes/opslag.ts'
import type { KlankNaam } from './motor.ts'

let ac: AudioContext | null = null
/** Maakt het geluid wakker; mag van de browser pas na een tik of een toets. */
export function wekGeluid() {
  try { ac ??= new AudioContext() } catch { return }
  if (ac.state === 'suspended') void ac.resume()
}
function toon(van: number, naar: number, duur: number, type: OscillatorType = 'sine', vol = .12, wacht = 0) {
  if (!ac || ac.state !== 'running' || !geluidAan()) return
  const t0 = ac.currentTime + wacht, o = ac.createOscillator(), g = ac.createGain()
  o.type = type; o.frequency.setValueAtTime(van, t0); o.frequency.exponentialRampToValueAtTime(naar, t0 + duur)
  g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + duur)
  o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + duur + .02)
}

export const klank: Record<KlankNaam, (kracht?: number) => void> = {
  sprong: () => toon(330, 640, .14, 'triangle', .1),
  dubbel: () => { toon(560, 1250, .18, 'sine', .09); toon(1500, 2200, .12, 'sine', .04, .06) },
  land: (k = .5) => toon(170, 60, .1 + k * .06, 'sine', .08 + k * .1),
  stap: () => toon(420 + Math.random() * 80, 210, .03, 'triangle', .035),
  veer: () => toon(180, 820, .32, 'sine', .12),
  remmen: () => toon(900, 500, .12, 'sawtooth', .015),
  ster: () => { toon(880, 1320, .1, 'sine', .06); toon(1320, 1760, .12, 'sine', .045, .06) },
  au: () => { toon(420, 130, .28, 'triangle', .13); toon(250, 90, .3, 'sine', .09, .08) },
  plof: () => { toon(260, 90, .13, 'triangle', .13); toon(520, 980, .12, 'sine', .06, .05) },
  kraak: () => toon(190, 150, .12, 'sawtooth', .03),
  knap: () => { toon(1300, 240, .07, 'square', .03); toon(180, 70, .16, 'triangle', .09, .03) },
  tandwiel: () => [660, 880, 1100, 1320].forEach((f, i) => toon(f, f * 1.01, .22, 'triangle', .08, i * .07)),
  vlag: () => [523, 659, 784].forEach((f, i) => toon(f, f, .2, 'triangle', .09, i * .09)),
  feest: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => toon(f, f, .26, 'triangle', .1, i * .12)),
  grom: () => { toon(70, 42, .9, 'sawtooth', .05); toon(300, 620, .16, 'square', .03); toon(300, 620, .16, 'square', .03, .2) },
  dreun: () => toon(95, 34, .3, 'sine', .2),
  poef: () => { toon(500, 900, .1, 'sine', .07); toon(900, 1400, .12, 'sine', .05, .08) },
  zweef: () => [0, .09, .18, .27].forEach((w, i) => toon(300 + i * 60, 420 + i * 60, .12, 'sine', .05, w)),
  niet: () => { toon(1500, 500, .07, 'square', .03); toon(700, 260, .1, 'triangle', .07, .02) },
  stamp: () => { toon(150, 32, .34, 'triangle', .22); toon(420, 90, .12, 'square', .03) },
  zuig: () => { toon(120, 520, 1.1, 'sawtooth', .035); toon(240, 980, 1.3, 'triangle', .03, .1); toon(980, 900, .9, 'sine', .015, 1) },
  hik: () => toon(300, 760, .09, 'triangle', .09),
  klem: () => { toon(120, 60, .25, 'sawtooth', .06); [0, .16, .32].forEach((w) => toon(900, 1500, .1, 'sine', .05, w)) },
}

// Een klein marimbadeuntje: vier maten van acht noten, sneller en lager als het spannend is.
const DEUN = [[0, 4, 7, 12, 7, 4, 9, 7], [5, 9, 12, 17, 12, 9, 7, 5], [9, 12, 16, 21, 16, 12, 14, 12], [7, 11, 14, 19, 14, 11, 7, 2]], BAS = [0, 5, -3, -5]
export function maakDeun() {
  let tijd = 0, nr = 0
  /** Elk beeld oproepen: plant de noten van de komende 0,2 seconden in. */
  return (aan: boolean, spannend: boolean) => {
    if (!ac || !aan || !geluidAan()) { tijd = 0; return }
    if (tijd < ac.currentTime) tijd = ac.currentTime + .05
    while (tijd < ac.currentTime + .2) {
      const maat = Math.floor(nr / 8) % 4, n = nr % 8, w = tijd - ac.currentTime
      const f = (q: number) => 261.6 * 2 ** ((q + (spannend ? -3 : 0)) / 12)
      if (n % 2 === 0 || (nr * 37) % 64 > 28) toon(f(DEUN[maat][n]), f(DEUN[maat][n]) * .998, .2, 'triangle', .022, w)
      if (n % 4 === 0) toon(f(BAS[maat] - 12), f(BAS[maat] - 12) * .995, .3, 'sine', .05, w)
      if (spannend) toon(110, 50, .06, 'sine', .05, w)
      nr++; tijd += spannend ? .135 : .19
    }
  }
}
