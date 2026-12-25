// Treinrennen: het speelveld. Laat de rit lopen, tekent elk beeld en luistert naar tikken en toetsen.
import type { Figuurtje } from '../../data/figuurtje.ts'
import { maakBlokPop } from '../springland/blokpop.ts'
import { klank as springKlank, maakDeun, wekGeluid } from '../springland/geluid.ts'
import { klem, STAP } from '../springland/motor.ts'
import { laadTrein } from './beelden.ts'
import { maakRit, type Rit, type RitGebeurtenis, type RitKlank } from './rit.ts'
import { maakTreinTekenaar, type Landschap, type TreinTekenaar } from './tekenen.ts'
import type { Vraag } from './vragen.ts'

export interface TreinOpties {
  figuurtje: Figuurtje
  vragen: Vraag[]
  landschap: Landschap
  tikken: boolean
  kroko: boolean
  opGebeurtenis: (g: RitGebeurtenis, r: Rit) => void
  /** Er is op het bord getikt: lees de vraag nog eens voor. */
  opBord: () => void
  opGeladen: () => void
  opFout: () => void
}
const LOPEN: Record<string, 'l' | 'r'> = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }
const SPRINGEN = ['Space', 'ArrowUp', 'KeyW']

/** De klanken van Springland, met enkele combinaties voor de trein. */
function klank(naam: RitKlank, kracht?: number) {
  if (naam === 'goed') { springKlank.tandwiel() } else if (naam === 'fout') { springKlank.niet(); springKlank.au() } else if (naam === 'fluit') { springKlank.poef(); springKlank.grom() }
  else if (naam === 'hap') { springKlank.dreun(); springKlank.knap(); springKlank.au() } else springKlank[naam](kracht)
}

export class TreinVeld {
  rit!: Rit
  private tekenaar: TreinTekenaar | null = null
  private readonly deun = maakDeun()
  private readonly doek: HTMLCanvasElement
  private readonly opties: TreinOpties
  private readonly kijker: ResizeObserver
  private readonly kant = { l: false, r: false }
  private raf = 0
  private vorige = 0
  private rest = 0
  private traag = 0
  private gestopt = false

  constructor(doek: HTMLCanvasElement, opties: TreinOpties) {
    this.doek = doek; this.opties = opties
    this.kijker = new ResizeObserver(() => this.maat())
    doek.addEventListener('pointerdown', this.neer)
    for (const e of ['pointerup', 'pointercancel'] as const) doek.addEventListener(e, this.op)
    window.addEventListener('keydown', this.toetsNeer); window.addEventListener('keyup', this.toetsOp); window.addEventListener('blur', this.allesLos)
    Promise.all([laadTrein(opties.figuurtje), document.fonts?.load('800 40px "Baloo 2"').catch(() => [])]).then(([beelden]) => {
      if (this.gestopt) return
      const { vragen, tikken, kroko, figuurtje, landschap } = opties
      this.rit = maakRit({ vragen, tikken, kroko, klank, opGebeurtenis: (g) => opties.opGebeurtenis(g, this.rit) })
      this.tekenaar = maakTreinTekenaar(doek, this.rit, beelden, landschap, figuurtje.soort === 'robot' ? undefined : maakBlokPop(figuurtje, beelden))
      this.maat(); this.kijker.observe(doek)
      this.vorige = performance.now(); opties.opGeladen()
      this.raf = requestAnimationFrame(this.lus)
    }).catch((e) => { console.error(e); if (!this.gestopt) opties.opFout() })
  }
  stop() {
    this.gestopt = true; cancelAnimationFrame(this.raf); this.kijker.disconnect()
    this.doek.removeEventListener('pointerdown', this.neer)
    for (const e of ['pointerup', 'pointercancel'] as const) this.doek.removeEventListener(e, this.op)
    window.removeEventListener('keydown', this.toetsNeer); window.removeEventListener('keyup', this.toetsOp); window.removeEventListener('blur', this.allesLos)
  }
  loop(links: boolean, rechts: boolean) { wekGeluid(); Object.assign(this.kant, { l: links, r: rechts }); this.rit?.loop(links, rechts) }
  spring() { wekGeluid(); if (!this.opties.tikken) this.rit?.spring() }
  los() { this.rit?.los() }
  /** Voor de schermafdrukken: een aantal seconden vooruit spelen en één beeld tekenen. */
  vooruit(sec: number) { for (let t = 0; t < sec; t += STAP) this.stap(); this.tekenaar?.teken() }

  private stap() { if (!this.rit.bezig()) this.rit.loop(this.kant.l, this.kant.r); this.rit.stap(STAP) }
  private readonly lus = (nu: number) => {
    // eerst het volgende beeld aanvragen: één mislukt beeld legt het spel dan niet stil
    this.raf = requestAnimationFrame(this.lus)
    const dt = klem((nu - this.vorige) / 1000, 0, .05); this.vorige = nu
    if (this.doek.clientWidth <= 40 || this.doek.clientHeight <= 40) return
    this.traag = klem(this.traag + (dt > .024 ? dt : -dt * .5), 0, 2)
    if (this.traag > 1.2) { this.traag = 0; if (this.tekenaar?.minderScherp()) this.maat() }
    for (this.rest += dt; this.rest >= STAP; this.rest -= STAP) this.stap()
    this.tekenaar?.teken()
    this.deun(!document.hidden && !this.rit.M.spel.klaar && !this.rit.rit.op, this.rit.kroko.aan && this.rit.kroko.dreig > .3)
  }
  /** Sommige apps openen de pagina voor ze een afmeting heeft; de kijker meldt het zodra die er is. */
  private maat() { const { clientWidth: b, clientHeight: h } = this.doek; if (b > 40 && h > 40) { this.tekenaar?.maat(b, h, window.devicePixelRatio || 1); this.tekenaar?.teken() } }
  private readonly neer = (e: PointerEvent) => {
    e.preventDefault(); wekGeluid(); if (!this.tekenaar) return
    const v = this.doek.getBoundingClientRect(), x = e.clientX - v.left, y = e.clientY - v.top, b = this.tekenaar.bordVak
    if (x > b.x && x < b.x + b.b && y < b.h) { this.opties.opBord(); return }
    if (this.opties.tikken) { const w = this.tekenaar.wereld(x, y); this.rit.kies(w.x) } else this.spring()
  }
  private readonly op = () => this.los()
  private readonly toetsNeer = (e: KeyboardEvent) => {
    if (!this.rit || (e.target instanceof Element && e.target.closest('button, a'))) return
    const k = LOPEN[e.code]
    if (k) { this.kant[k] = true; wekGeluid(); e.preventDefault() } else if (SPRINGEN.includes(e.code)) { if (!e.repeat) this.spring(); e.preventDefault() }
    else if (this.opties.tikken && /^Digit[123]$/.test(e.code)) { const { rit } = this.rit, w = this.rit.wagons[this.rit.antwoord(rit.nr, Number(e.code[5]) - 1)]; if (w) this.rit.kies(w.x + 5) }
  }
  private readonly toetsOp = (e: KeyboardEvent) => { const k = LOPEN[e.code]; if (k) this.kant[k] = false; else if (SPRINGEN.includes(e.code)) this.los() }
  private readonly allesLos = () => { this.kant.l = this.kant.r = false; this.rit?.los() }
}
