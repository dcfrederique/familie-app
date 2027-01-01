// Springland: het speelveld. Laat de klok van de motor lopen, tekent elk beeld en luistert naar tikken en toetsen.
import type { SpringlandLevel } from '../../data/springland.ts'
import { blokBladen } from '../../data/blokfiguur.ts'
import type { Figuurtje } from '../../data/figuurtje.ts'
import { laadBeelden } from './beelden.ts'
import { maakBlokPop, type BlokPop } from './blokpop.ts'
import { klank, maakDeun, wekGeluid } from './geluid.ts'
import { klem, maakMotor, STAP, T, type Gebeurtenis, type Motor } from './motor.ts'
import { maakTraagmeter, opwarmen } from './opwarmen.ts'
import { beeldenVoor, maakTekenaar, type Tekenaar } from './tekenen.ts'

export interface VeldOpties {
  level: SpringlandLevel
  /** Het eigen figuurtje van het kind; wie voor een robot koos, speelt met het robotje. */
  figuurtje: Figuurtje
  /** Het figuurtje loopt zelf; een tik is springen. */
  vanzelf: boolean
  /** De zweefsjaal is al verdiend. */
  zweven: boolean
  /** De dinosloffen om te stampen zijn al verdiend. */
  stampen: boolean
  opGebeurtenis: (g: Gebeurtenis) => void
  opKlaar: (m: Motor) => void
  opGeladen: () => void
  opFout: () => void
}
const LOPEN: Record<string, 'l' | 'r'> = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }
const SPRINGEN = ['Space', 'ArrowUp', 'KeyW'], STAMPEN = ['ArrowDown', 'KeyS']

export class SpringlandVeld {
  /** Openbaar voor de schermtests en schermafdrukken (alleen in ontwikkeling te bereiken). */
  motor!: Motor
  private pop: BlokPop | undefined
  private tekenaar: Tekenaar | null = null
  private beelden: Awaited<ReturnType<typeof laadBeelden>> | null = null
  private readonly deun = maakDeun()
  private readonly vingers = new Set<number>()
  private readonly kijker: ResizeObserver
  private readonly doek: HTMLCanvasElement
  private readonly opties: VeldOpties
  private raf = 0
  private vorige = 0
  private rest = 0
  private readonly teTraag = maakTraagmeter()
  private gestopt = false

  constructor(doek: HTMLCanvasElement, opties: VeldOpties) {
    this.doek = doek
    this.opties = opties
    this.kijker = new ResizeObserver(() => this.maat())
    doek.addEventListener('pointerdown', this.neer)
    for (const e of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) doek.addEventListener(e, this.op)
    window.addEventListener('keydown', this.toetsNeer)
    window.addEventListener('keyup', this.toetsOp)
    window.addEventListener('blur', this.allesLos)
    if (import.meta.env.DEV) Object.assign(window, { springlandVeld: this })
    void laadBeelden([...beeldenVoor(opties.level, opties.stampen), ...(opties.figuurtje.soort === 'robot' ? [] : blokBladen(opties.figuurtje))]).then(async (b) => {
      if (this.gestopt) return
      this.beelden = b
      if (opties.figuurtje.soort !== 'robot') this.pop = maakBlokPop(opties.figuurtje, b)
      this.opnieuw()
      this.tekenaar?.voorteken()
      await opwarmen(() => this.tekenaar?.teken(), () => this.minderScherp(), () => this.gestopt)
      if (this.gestopt) return
      this.kijker.observe(doek)
      this.vorige = performance.now()
      opties.opGeladen()
      this.raf = requestAnimationFrame(this.lus)
    }).catch(() => { if (!this.gestopt) opties.opFout() })
  }

  /** Begint het level van voren af aan. */
  opnieuw() {
    if (!this.beelden) return
    const { level, vanzelf, zweven, stampen, opGebeurtenis, opKlaar } = this.opties
    this.motor = maakMotor(level, { vanzelf, zweven, stampen, opGebeurtenis, opKlaar: () => opKlaar(this.motor), klank: (n, k) => klank[n](k) })
    this.tekenaar = maakTekenaar(this.doek, this.motor, this.beelden, this.pop)
    this.maat()
    const { cam, h, zicht, BREED, RIJ } = this.motor
    cam.x = klem(h.x - zicht.w * .4, 0, BREED * T - zicht.w); cam.y = RIJ * T - zicht.h
    this.vorige = performance.now(); this.rest = 0; this.vingers.clear()
  }

  stop() {
    this.gestopt = true
    cancelAnimationFrame(this.raf)
    this.kijker.disconnect()
    this.doek.removeEventListener('pointerdown', this.neer)
    for (const e of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) this.doek.removeEventListener(e, this.op)
    window.removeEventListener('keydown', this.toetsNeer)
    window.removeEventListener('keyup', this.toetsOp)
    window.removeEventListener('blur', this.allesLos)
  }

  /** De pijltjes op het scherm. */
  loop(links: boolean, rechts: boolean) {
    wekGeluid()
    if (!this.motor) return
    this.motor.inv.l = links; this.motor.inv.r = rechts
  }
  spring() { wekGeluid(); this.motor?.druk() }
  los() { this.motor?.los() }
  stamp() { wekGeluid(); this.motor?.stamp() }

  private readonly lus = (nu: number) => {
    const dt = klem((nu - this.vorige) / 1000, 0, .05)
    this.vorige = nu
    // een trage tablet tekent iets minder scherp, zodat het spel vlot blijft
    if (this.teTraag(dt)) this.minderScherp()
    for (this.rest += dt; this.rest >= STAP; this.rest -= STAP) this.motor.stap(STAP)
    this.tekenaar?.teken()
    this.deun(!document.hidden && !this.motor.spel.klaar, this.motor.jacht.aan || this.motor.baas.aan)
    this.raf = requestAnimationFrame(this.lus)
  }
  private minderScherp() { const kan = !!this.tekenaar?.minderScherp(); if (kan) this.maat(); return kan }
  private maat() {
    const { clientWidth: b, clientHeight: h } = this.doek
    if (b && h) { this.tekenaar?.maat(b, h, window.devicePixelRatio || 1); this.tekenaar?.teken() }
  }
  private readonly neer = (e: PointerEvent) => {
    e.preventDefault()
    try { this.doek.setPointerCapture(e.pointerId) } catch { /* al weer los */ }
    this.vingers.add(e.pointerId); this.spring()
  }
  private readonly op = (e: PointerEvent) => { if (this.vingers.delete(e.pointerId) && !this.vingers.size) this.los() }
  private readonly toetsNeer = (e: KeyboardEvent) => {
    const kant = LOPEN[e.code]
    // op een knop (bv. Nog eens) blijft de spatiebalk gewoon tikken
    if (!this.motor || (e.target instanceof Element && e.target.closest('button, a'))) return
    if (kant) { wekGeluid(); this.motor.inv[kant] = true; e.preventDefault() }
    else if (SPRINGEN.includes(e.code)) { if (!e.repeat) this.spring(); e.preventDefault() }
    else if (STAMPEN.includes(e.code)) { if (!e.repeat) this.stamp(); e.preventDefault() }
  }
  private readonly toetsOp = (e: KeyboardEvent) => {
    const kant = LOPEN[e.code]
    if (!this.motor) return
    if (kant) this.motor.inv[kant] = false
    else if (SPRINGEN.includes(e.code)) this.los()
  }
  private readonly allesLos = () => { this.vingers.clear(); if (this.motor) { this.loop(false, false); this.los() } }
}
