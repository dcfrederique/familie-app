// De racebaan van Racen op een canvas. De spelregels staan in racen.ts; dit bestand tekent,
// laat de klok lopen en luistert naar tikken (links of rechts van de auto) en de pijltjestoetsen.
import autoBlauw from '../../assets/spelen/race-blauw.webp'
import bloem from '../../assets/spelen/race-bloem.webp'
import boom from '../../assets/spelen/race-boom.webp'
import autoGroen from '../../assets/spelen/race-groen.webp'
import kegel from '../../assets/spelen/race-kegel.webp'
import olie from '../../assets/spelen/race-olie.webp'
import autoRood from '../../assets/spelen/race-rood.webp'
import ster from '../../assets/spelen/race-ster.webp'
import struik from '../../assets/spelen/race-struik.webp'
import vilt from '../../assets/spelen/vilt.webp'
import { laadBeelden, steek, vulStof, zet } from './beelden.ts'
import { geluid } from './geluid.ts'
import { AUTO_LENGTE, AUTO_Y, BANEN, DING_LENGTE, nieuweRace, stap, stuur, type Ding, type Race, type RaceNiveau } from './racen.ts'

interface Opties {
  opStand: (race: Race) => void
  opKlaar: (race: Race) => void
}

const PRENTEN = { autoBlauw, autoGroen, autoRood, bloem, boom, kegel, olie, ster, struik, vilt }
/** Na zoveel punten herhaalt de achtergrond zich: twee tegels vilt en één strook bomen en bloemen. */
const HERHAAL = 480

export class RaceVeld {
  private ctx: CanvasRenderingContext2D
  private W = 0
  private H = 0
  private race: Race = nieuweRace('rustig')
  private rijdt = false
  private laatst = 0
  private raf = 0
  private standKlok = 0
  private beelden = laadBeelden(PRENTEN, () => { this.schilderBaan(); if (!this.rijdt) this.teken() })
  /** De baan met het gras, één keer geschilderd en daarna alleen nog verschoven. */
  private baan: HTMLCanvasElement | null = null
  private readonly maatKijker: ResizeObserver
  private readonly canvas: HTMLCanvasElement
  private readonly opties: Opties

  constructor(canvas: HTMLCanvasElement, opties: Opties) {
    this.canvas = canvas
    this.opties = opties
    this.ctx = canvas.getContext('2d')!
    this.maatKijker = new ResizeObserver(() => { this.indeling(); this.teken() })
    this.maatKijker.observe(canvas)
    canvas.addEventListener('pointerdown', this.tik)
    window.addEventListener('keydown', this.toets)
    this.indeling()
    this.teken()
  }

  stop() {
    cancelAnimationFrame(this.raf)
    this.maatKijker.disconnect()
    this.canvas.removeEventListener('pointerdown', this.tik)
    window.removeEventListener('keydown', this.toets)
  }

  start(niveau: RaceNiveau) {
    this.race = nieuweRace(niveau)
    this.rijdt = true
    this.laatst = performance.now()
    cancelAnimationFrame(this.raf)
    this.raf = requestAnimationFrame(this.beeld)
    this.opties.opStand(this.race)
  }

  private indeling() {
    const r = this.canvas.getBoundingClientRect()
    if (!r.width || !r.height) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.W = r.width; this.H = r.height
    this.canvas.width = Math.round(this.W * dpr); this.canvas.height = Math.round(this.H * dpr)
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.schilderBaan()
  }

  private get weg() {
    const breed = Math.min(this.W * 0.62, this.H * 0.8)
    return { links: (this.W - breed) / 2, breed, baan: breed / BANEN }
  }
  private baanX(baan: number) { const w = this.weg; return w.links + w.baan * (baan + 0.5) }

  private tik = (e: PointerEvent) => {
    if (!this.rijdt) return
    const r = this.canvas.getBoundingClientRect()
    this.race = stuur(this.race, e.clientX - r.left < this.baanX(this.race.x) ? -1 : 1)
  }
  private toets = (e: KeyboardEvent) => {
    if (!this.rijdt) return
    if (e.key === 'ArrowLeft') this.race = stuur(this.race, -1)
    if (e.key === 'ArrowRight') this.race = stuur(this.race, 1)
  }

  private beeld = (nu: number) => {
    const dt = Math.min(0.05, (nu - this.laatst) / 1000)
    this.laatst = nu
    const { race, gebeurtenissen } = stap(this.race, dt)
    this.race = race
    for (const g of gebeurtenissen) {
      if (g === 'ster') geluid.paar()
      if (g === 'bots') geluid.oei()
    }
    this.teken()
    if (gebeurtenissen.length || nu - this.standKlok > 250) { this.standKlok = nu; this.opties.opStand(race) }
    if (race.gedaan) {
      this.rijdt = false
      this.opties.opKlaar(race)
      return
    }
    this.raf = requestAnimationFrame(this.beeld)
  }

  // ---------- tekenen ----------
  private schilderBaan() {
    if (!this.W) return
    const { W, beelden: b } = this, w = this.weg, d = this.canvas.width / W
    const doek = document.createElement('canvas')
    doek.width = this.canvas.width; doek.height = Math.round(HERHAAL * d)
    const c = doek.getContext('2d')!
    c.setTransform(d, 0, 0, d, 0, 0)
    vulStof(c, b.vilt, '#7DB356', 0, 0, W, HERHAAL, 120)
    // De baan is een lap grijs vilt, met een rood-witte rand en een stiksel.
    const rand = Math.max(10, w.breed * 0.03)
    c.save(); c.shadowColor = 'rgba(40, 14, 6, .5)'; c.shadowBlur = 12 * d; c.fillStyle = '#3B1811'; c.fillRect(w.links - rand - 3, -40, w.breed + 2 * rand + 6, HERHAAL + 80); c.restore()
    vulStof(c, b.vilt, '#8B7F8C', w.links, 0, w.breed, HERHAAL, 80)
    for (let i = 0; i < HERHAAL / 40; i++) {
      for (const x of [w.links - rand, w.links + w.breed]) vulStof(c, b.vilt, i % 2 ? '#D8443A' : '#FFF6E2', x, i * 40, rand, 40, 120)
    }
    c.fillStyle = 'rgba(59, 24, 17, .8)'; c.fillRect(w.links - 1, 0, 3, HERHAAL); c.fillRect(w.links + w.breed - 2, 0, 3, HERHAAL)
    for (let n = 1; n < BANEN; n++) {
      for (let y = 14; y < HERHAAL; y += 60) steek(c, [[w.links + w.baan * n, y], [w.links + w.baan * n, y + 32]], Math.max(5, w.breed * 0.014), [100, 0], '#FFF6E2')
    }
    // Bomen, struiken en bloemen langs de kant; wat over de rand valt, komt er aan de andere kant bij.
    const kant = w.links - rand, groot = Math.min(kant * 0.72, 130)
    const langs: [keyof typeof PRENTEN, number, number, number][] = [
      ['boom', 0.4, 90, 1], ['bloem', 0.78, 190, 0.32], ['struik', 0.52, 300, 0.95], ['bloem', 0.24, 215, 0.3], ['bloem', 0.76, 410, 0.32],
    ]
    if (kant > 24) for (const [naam, x, y, maat] of langs) for (const dy of [-HERHAAL, 0, HERHAAL]) {
      zet(c, b[naam], kant * x, y + dy, groot * maat)
      zet(c, b[naam], W - kant * x, ((y + 230) % HERHAAL) + dy, groot * maat)
    }
    this.baan = doek
  }

  private teken() {
    const { ctx, W, H } = this
    if (!W || !this.baan) return
    const schuif = (this.race.afstand * H) % HERHAAL
    for (let y = schuif - HERHAAL; y < H; y += HERHAAL) ctx.drawImage(this.baan, 0, y, W, HERHAAL)

    for (const d of this.race.dingen) this.tekenDing(d)
    const knipper = this.race.botsKlok > 0 && Math.floor(this.race.botsKlok * 10) % 2 === 0
    if (!knipper) this.tekenAuto(this.baanX(this.race.x), AUTO_Y * H, 'autoRood', AUTO_LENGTE)
  }

  private tekenDing(d: Ding) {
    const { ctx, H, beelden: b } = this
    const x = this.baanX(d.baan), y = d.y * H, s = DING_LENGTE * H
    if (d.soort === 'kegel') zet(ctx, b.kegel, x, y, s * 1.15)
    else if (d.soort === 'olie') zet(ctx, b.olie, x, y, s * 1.45)
    else if (d.soort === 'auto') this.tekenAuto(x, y, d.baan === 1 ? 'autoGroen' : 'autoBlauw', DING_LENGTE * 1.3)
    else {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(Math.sin(y / 40) * 0.3)
      zet(ctx, b.ster, 0, 0, s * 1.35)
      ctx.restore()
    }
  }

  /** Speelgoedauto van bovenaf, met een schaduw op het vilt. */
  private tekenAuto(x: number, y: number, beeld: 'autoRood' | 'autoGroen' | 'autoBlauw', lengte: number) {
    const { ctx, H } = this
    const breed = lengte * H * 0.64
    ctx.fillStyle = 'rgba(40, 14, 20, .32)'
    ctx.beginPath(); ctx.roundRect(x - breed * 0.44, y - breed * 0.72, breed * 0.96, breed * 1.56, breed * 0.25); ctx.fill()
    zet(ctx, this.beelden[beeld], x, y, breed)
  }
}
