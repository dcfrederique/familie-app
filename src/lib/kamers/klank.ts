// Korte klankjes voor de kamers, zonder geluidsbestanden. Volgt de geluidsknop van de app.
import { geluidAan } from '../spelletjes/opslag.ts'

let ac: AudioContext | null = null
/** Een browser laat geluid pas toe na een tik; roep dit dus op bij elke tik. */
export function wekGeluid() {
  if (!geluidAan()) return
  try { ac ??= new AudioContext(); if (ac.state === 'suspended') void ac.resume().catch(() => {}) } catch { /* zonder geluid gaat het ook */ }
}
function toon(f: number, wacht = 0, duur = .18, soort: OscillatorType = 'triangle', luid = .12, naar = f) {
  if (!ac || ac.state !== 'running' || !geluidAan()) return
  const t = ac.currentTime + wacht, o = ac.createOscillator(), g = ac.createGain()
  o.type = soort; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(naar, t + duur)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(luid, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + duur)
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + duur + .02)
}
export const klank = {
  tik: () => toon(520, 0, .09, 'sine', .14, 760),
  hop: () => toon(260, 0, .22, 'sine', .14, 620),
  plof: () => toon(180, 0, .14, 'sine', .25, 90),
  ster: (i = 0) => { toon(880 * 1.122 ** (i % 8), 0, .25, 'triangle', .09); toon(1320 * 1.122 ** (i % 8), .05, .3, 'sine', .06) },
  fluit: () => { for (const d of [0, .32]) { toon(740, d, .24, 'triangle', .09); toon(932, d, .24, 'triangle', .08) } },
  tsjoek: () => toon(120, 0, .08, 'square', .025, 70),
  feest: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => toon(f, i * .12, .3, 'triangle', .1)),
}
