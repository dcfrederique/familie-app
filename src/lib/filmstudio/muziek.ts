// De muziekjes van de Filmstudio: één keer uitgerekend tot een lus en daarna gewoon afgespeeld, op het scherm en in het videobestand.
import { deunen, type Deun, type DeunSleutel } from '../../data/filmstudio.ts'

export const hoogte = (d: Deun, trap: number) => {
  const n = d.ladder.length, octaaf = Math.floor(trap / n)
  return d.grond * 2 ** ((d.ladder[trap - octaaf * n] + 12 * octaaf) / 12)
}
export const deunLengte = (d: Deun) => d.melodie.length * 30 / d.tempo

const HZ = 32000
async function reken(d: Deun): Promise<AudioBuffer> {
  const lang = deunLengte(d), a = new OfflineAudioContext(1, Math.round(lang * HZ), HZ), stap = 30 / d.tempo
  const noot = (f: number, t: number, duur: number, hard: number, golf: OscillatorType) => {
    // Wat over het einde klinkt, zou in een lus afgekapt worden.
    const eind = Math.min(lang - .005, t + duur), o = a.createOscillator(), g = a.createGain()
    o.type = golf; o.frequency.value = f
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(hard, t + .012); g.gain.exponentialRampToValueAtTime(.0008, eind)
    o.connect(g).connect(a.destination); o.start(t); o.stop(eind)
    return o
  }
  const hard = d.golf === 'square' ? .13 : .34
  d.melodie.forEach((n, i) => {
    if (n === null) return
    let vol = 1
    while (vol < 4 && d.melodie[i + vol] === null) vol++
    noot(hoogte(d, n + 7), i * stap, stap * vol * 1.15, hard, d.golf)
  })
  d.bas.forEach((n, i) => { if (n !== null) noot(hoogte(d, n) / 2, i * stap, stap * 1.6, .34, 'triangle') })
  const ruis = a.createBuffer(1, HZ * .05, HZ), r = ruis.getChannelData(0)
  for (let i = 0; i < r.length; i++) r[i] = (Math.random() * 2 - 1) * (1 - i / r.length) ** 3
  ;[...d.slag].forEach((s, i) => {
    if (s === 'b') noot(130, i * stap, .16, .55, 'sine').frequency.exponentialRampToValueAtTime(45, i * stap + .12)
    if (s === 't') { const b = a.createBufferSource(), g = a.createGain(); b.buffer = ruis; g.gain.value = .16; b.connect(g).connect(a.destination); b.start(i * stap) }
  })
  return a.startRendering()
}
const klaar = new Map<DeunSleutel, Promise<AudioBuffer>>()
export function deunBuffer(s: DeunSleutel): Promise<AudioBuffer> {
  let p = klaar.get(s)
  if (!p) { p = reken(deunen[s]); klaar.set(s, p); p.catch(() => klaar.delete(s)) }
  return p
}

/** Speelt een muziekje in een lus; geeft terug hoe het zacht stopt. */
export function startDeun(a: AudioContext, buffer: AudioBuffer, volume: number, uit: AudioNode): () => void {
  const b = a.createBufferSource(), g = a.createGain()
  b.buffer = buffer; b.loop = true; g.gain.value = volume
  b.connect(g).connect(uit)
  b.start()
  return () => { const t = a.currentTime; g.gain.setValueAtTime(volume, t); g.gain.linearRampToValueAtTime(0, t + .25); try { b.stop(t + .3) } catch { /* al gestopt */ } }
}
