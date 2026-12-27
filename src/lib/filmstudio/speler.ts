// De film afspelen op twee videolagen om beurten, zodat het volgende stukje al klaarstaat; en diezelfde vertoning opnemen als één videobestand.
import type { DeunSleutel } from '../../data/filmstudio.ts'
import { geluidAan } from '../spelletjes/opslag.ts'
import { lengte, type Stukje } from './film.ts'
import { deunBuffer, startDeun } from './muziek.ts'
import { meet, neemOp, opnieuwGeopend, type Opname } from './opname.ts'
import { tekenBeeld, type Prenten } from './prenten.ts'

let audio: AudioContext | null = null
/** Oproepen vanuit een tik, anders houdt de browser het stil. */
export function klank(): AudioContext {
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
  return audio
}
const wacht = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms) })
/** Wacht op een van deze gebeurtenissen, maar nooit eeuwig. */
const tot = (el: HTMLElement, namen: string[], ms: number) => Promise.race([wacht(ms), ...namen.map((n) => new Promise<void>((r) => { el.addEventListener(n, () => r(), { once: true }) }))])

/** Een videovlak kan maar één keer aan het geluid gehangen worden. */
const bronnen = new WeakMap<HTMLVideoElement, MediaElementAudioSourceNode>()
function bronVan(a: AudioContext, v: HTMLVideoElement) { let b = bronnen.get(v); if (!b) bronnen.set(v, b = a.createMediaElementSource(v)); return b }

/** Zachter dan de stemmen in de film. */
const MUZIEK = .26

export interface Vertoning {
  stukjes: Stukje[]
  adres: (id: string) => string
  muziek: DeunSleutel | null
  /** Een nieuw stukje begint. */
  bij?: (stukje: Stukje, nr: number) => void
  /** Elk beeld: `t` is de tijd in de hele film. */
  beeld?: (v: HTMLVideoElement, stukje: Stukje, t: number) => void
}

export class Speler {
  private lagen: [HTMLVideoElement, HTMLVideoElement]
  private menger: DynamicsCompressorNode | null = null
  private boxen: GainNode | null = null
  private opnameUit: MediaStreamAudioDestinationNode | null = null
  private beurt: { stop: boolean } | null = null

  constructor(a: HTMLVideoElement, b: HTMLVideoElement) { this.lagen = [a, b] }

  get bezig() { return this.beurt !== null }
  stop() { if (this.beurt) this.beurt.stop = true }

  private geluid() {
    const a = klank()
    if (!this.menger) {
      // Stemmen en muziek samen: de menger houdt roepen en juichen onder de grens, zodat het niet kraakt.
      const menger = this.menger = new DynamicsCompressorNode(a, { threshold: -9, knee: 6, ratio: 12, attack: .003, release: .2 })
      this.boxen = a.createGain(); this.opnameUit = a.createMediaStreamDestination()
      menger.connect(this.boxen).connect(a.destination); menger.connect(this.opnameUit)
      for (const v of this.lagen) bronVan(a, v).connect(menger)
    }
    this.boxen!.gain.value = geluidAan() ? 1 : 0
    return { a, menger: this.menger, uit: this.opnameUit! }
  }

  /** Zet een laag stil op een tijdstip van een stukje. */
  private async zet(v: HTMLVideoElement, id: string, adres: string, t: number) {
    if (v.dataset.van !== id) { v.dataset.van = id; v.src = adres }
    if (v.readyState < 1) await tot(v, ['loadedmetadata', 'error'], 4000)
    if (v.dataset.van !== id) return
    if (Math.abs(v.currentTime - t) > .02) { v.currentTime = t; await tot(v, ['seeked', 'error'], 2500) }
    if (v.readyState < 2) await tot(v, ['loadeddata', 'canplay', 'error'], 2500)
  }

  private toonLaag(nr: number | null) { this.lagen.forEach((v, i) => v.classList.toggle('aan', i === nr)) }
  /** Toont één stilstaand beeld; zonder stukje blijft het vlak leeg. */
  async toon(s: { id: string; adres: string; t: number } | null) {
    if (this.beurt) return
    for (const v of this.lagen) v.pause()
    if (!s) return this.toonLaag(null)
    this.toonLaag(0)
    await this.zet(this.lagen[0], s.id, s.adres, s.t)
  }

  /** Speelt alles na elkaar. Geeft false als er onderweg gestopt is. */
  async speel({ stukjes, adres, muziek, bij, beeld }: Vertoning): Promise<boolean> {
    if (this.beurt) return false
    const beurt = this.beurt = { stop: false }
    let stil: (() => void) | null = null
    try {
      const { a, menger } = this.geluid()
      const lus = muziek ? await deunBuffer(muziek).catch(() => null) : null
      const klaarzetten = (nr: number, s: Stukje) => this.zet(this.lagen[nr], s.id, adres(s.id), s.van)
      let laag = 0, gedaan = 0
      await klaarzetten(0, stukjes[0])
      for (let i = 0; i < stukjes.length && !beurt.stop; i++) {
        const s = stukjes[i], v = this.lagen[laag], straks = stukjes[i + 1] ? klaarzetten(1 - laag, stukjes[i + 1]) : null
        await v.play()
        if (lus && !stil) stil = startDeun(a, lus, MUZIEK, menger)
        this.toonLaag(laag); bij?.(s, i)
        const begin = gedaan
        await new Promise<void>((goed, fout) => {
          let vorig = -1, sinds = performance.now()
          const tik = () => {
            const t = v.currentTime, nu = performance.now()
            if (t !== vorig) { vorig = t; sinds = nu }
            if (v.error) return fout(new Error('Een stukje kan niet afgespeeld worden'))
            beeld?.(v, s, begin + Math.max(0, t - s.van))
            // De echte lengte wijkt soms een fractie af van wat bij het filmen gemeten werd: een heel stukje loopt gewoon tot zijn einde.
            const eind = s.tot >= s.duur - .05 ? s.duur + .4 : s.tot
            if (beurt.stop || v.ended || t >= eind || nu - sinds > 3000) return goed()
            requestAnimationFrame(tik)
          }
          tik()
        })
        v.pause(); gedaan += lengte(s); await straks; laag = 1 - laag
      }
    } finally {
      stil?.(); this.beurt = null
      for (const v of this.lagen) v.pause()
    }
    return !beurt.stop
  }

  /** Speelt de film één keer af op een doek van 1280 op 720 en neemt dat op. Geeft null als er gestopt is. */
  async maakBestand(film: Vertoning, prenten: Prenten, vordering: (deel: number) => void): Promise<{ blob: Blob; url: string; goed: boolean; uitleg: string } | null> {
    const doek = document.createElement('canvas'), B = doek.width = 1280, H = doek.height = 720, g = doek.getContext('2d', { alpha: false })!
    const totaal = film.stukjes.reduce((n, s) => n + lengte(s), 0), { uit } = this.geluid()
    const beelden = doek.captureStream(30), mix = new MediaStream([...beelden.getVideoTracks(), ...uit.stream.getAudioTracks()])
    const slot = await navigator.wakeLock?.request('screen').catch(() => null)
    const loopt: { opname?: Opname } = {}
    let n = 0, start = 0
    try {
      const af = await this.speel({ ...film, beeld: (v, s, t) => {
        if (v.videoWidth) tekenBeeld(g, B, H, v, v.videoWidth, v.videoHeight, prenten, s.stickers, t)
        if (!loopt.opname) { loopt.opname = neemOp(mix, 4_000_000); start = performance.now() }
        n++; vordering(Math.min(1, t / totaal)); film.beeld?.(v, s, t)
      } })
      if (!loopt.opname) throw new Error('de film speelt niet')
      const duurde = (performance.now() - start) / 1000
      // Even wachten: het laatste beeld en het wegsterven van de muziek horen er ook bij.
      if (af) await wacht(250)
      loopt.opname.stop()
      const blob = await loopt.opname.klaar
      if (!af) return null
      // Nakijken: opent het toestel zijn eigen bestand, en is het even lang als de film?
      const v = await opnieuwGeopend(blob), lang = await meet(v), komma = (x: number) => x.toFixed(1).replace('.', ',')
      return {
        blob, url: v.src, goed: v.videoWidth === B && Math.abs(lang - totaal) < 1.5 + film.stukjes.length * .4,
        uitleg: `${blob.type.includes('mp4') ? 'MP4' : 'WebM'}, ${komma(blob.size / 1e6)} MB, ${komma(lang)} s van ${komma(totaal)} s, ${Math.min(30, Math.round(n / duurde))} beelden per seconde`,
      }
    } finally {
      loopt.opname?.stop(); beelden.getTracks().forEach((t) => t.stop()); void slot?.release().catch(() => {})
    }
  }

  /** Bij het sluiten van het scherm. */
  weg() {
    this.stop(); this.menger?.disconnect(); this.boxen?.disconnect(); this.menger = null
    for (const v of this.lagen) { bronnen.get(v)?.disconnect(); v.pause(); v.removeAttribute('src'); delete v.dataset.van; v.load() }
  }
}
