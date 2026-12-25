// Muziek en klanken van de Dansvloer, live gemaakt met Web Audio (geen geluidsbestanden). Volgt de geluidsknop van de app.
import { geluidAan } from '../spelletjes/opslag.ts'

let ac: AudioContext | null = null, uit: AudioNode | null = null, ruis: AudioBuffer | null = null
/** De browser laat geluid pas toe na een tik; roep dit dus op bij elke tik. */
export function wekGeluid() {
  if (!geluidAan()) return
  try {
    if (!ac) {
      ac = new AudioContext()
      const pers = ac.createDynamicsCompressor(); pers.connect(ac.destination); uit = pers
      ruis = ac.createBuffer(1, ac.sampleRate * .2, ac.sampleRate)
      const d = ruis.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    }
    if (ac.state === 'suspended') void ac.resume().catch(() => {})
  } catch { /* zonder geluid gaat het ook */ }
}
const klaar = () => ac && uit && ac.state === 'running' && geluidAan()
function toon(f: number, wacht: number, duur: number, soort: OscillatorType, luid: number, naar = f) {
  if (!klaar()) return
  const t = ac!.currentTime + Math.max(0, wacht), o = ac!.createOscillator(), g = ac!.createGain()
  o.type = soort; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(naar, t + duur)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(luid, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + duur)
  o.connect(g).connect(uit!); o.start(t); o.stop(t + duur + .02)
}
function tss(wacht: number, duur: number, luid: number, hoog: number) {
  if (!klaar()) return
  const t = ac!.currentTime + Math.max(0, wacht), b = ac!.createBufferSource(), g = ac!.createGain(), f = ac!.createBiquadFilter()
  b.buffer = ruis; f.type = 'highpass'; f.frequency.value = hoog
  g.gain.setValueAtTime(luid, t); g.gain.exponentialRampToValueAtTime(.0008, t + duur)
  b.connect(f).connect(g).connect(uit!); b.start(t); b.stop(t + duur)
}
const noot = (n: number) => 261.63 * 2 ** (n / 12)

export const klank = {
  pas: (n: number) => { toon(noot(n), 0, .42, 'triangle', .2); toon(noot(n + 12), 0, .25, 'sine', .07); toon(noot(n - 12), 0, .3, 'sine', .08) },
  oeps: () => { toon(330, 0, .16, 'sine', .13, 250); toon(250, .15, .24, 'sine', .13, 180) },
  goed: () => [12, 16, 19].forEach((n, i) => toon(noot(n), i * .08, .24, 'triangle', .1)),
  tik: () => toon(520, 0, .09, 'sine', .14, 760),
  feest: () => [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => toon(noot(n + 12), i * .1, .3, 'triangle', .1)),
}

// Vier maten, akkoorden C, Am, F, G. Zacht tijdens het nadoen (de tonen van de pasjes zijn dan het liedje), vol bij het optreden.
const AKKOORD = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], LIED = [12, 0, 16, 14, 12, 0, 7, 0, 9, 0, 12, 9, 7, 0, 4, 0, 5, 0, 9, 12, 14, 0, 12, 0, 11, 0, 14, 11, 7, 9, 11, 0]
/** Roep elk beeld op met de spelklok (`tijd`); `tel` is de duur van één tel. Plant steeds 0,15 seconden vooruit. */
export function maakMuziek() {
  let nr = -1
  return (tijd: number, tel: number, vol: number) => {
    const half = tel / 2, tot = Math.floor((tijd + .15) / half)
    if (nr < 0 || tot - nr > 4) nr = tot - 1
    while (nr < tot) {
      nr++
      const w = nr * half - tijd, maat = Math.floor(nr / 8) % 4, n = nr % 8, a = AKKOORD[maat]
      if (vol <= 0) continue
      if (n % 2 === 0) toon(120, w, .16, 'sine', .3 * vol, 45)
      if (n % 4 === 2) tss(w, .12, .1 * vol, 1500)
      if (n % 2 === 1) tss(w, .04, .05 * vol, 7000)
      if (n % 4 === 0 || n === 3 || n === 7) toon(noot(a[0] - 24), w, tel * .7, 'triangle', .16 * vol)
      if (vol > .7) {
        if (n % 2 === 1) for (const q of a) toon(noot(q), w, .14, 'triangle', .035)
        const l = LIED[maat * 8 + n]
        if (l) toon(noot(l + 12), w, .24, 'triangle', .075)
      }
    }
  }
}
