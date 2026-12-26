// Treinrennen: het speelveld. Laat de rit lopen, tekent elk beeld en luistert naar tikken.
import type { Figuurtje } from '../../data/figuurtje.ts'
import { maakBlokPop } from '../springland/blokpop.ts'
import { maakTraagmeter, opwarmen } from '../springland/opwarmen.ts'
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
  kroko: boolean
  opGebeurtenis: (g: RitGebeurtenis, r: Rit) => void
  /** Er is op het bord getikt: lees de vraag nog eens voor. */
  opBord: () => void
  opGeladen: () => void
  opFout: () => void
}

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
  private raf = 0
  private vorige = 0
  private rest = 0
  private readonly teTraag = maakTraagmeter()
  private gestopt = false

  constructor(doek: HTMLCanvasElement, opties: TreinOpties) {
    this.doek = doek; this.opties = opties
    this.kijker = new ResizeObserver(() => this.maat())
    doek.addEventListener('pointerdown', this.neer)
    window.addEventListener('keydown', this.toets)
    Promise.all([laadTrein(opties.figuurtje), document.fonts?.load('800 40px "Baloo 2"').catch(() => [])]).then(async ([beelden]) => {
      if (this.gestopt) return
      const { vragen, kroko, figuurtje, landschap } = opties
      this.rit = maakRit({ vragen, kroko, klank, opGebeurtenis: (g) => opties.opGebeurtenis(g, this.rit) })
      this.tekenaar = maakTreinTekenaar(doek, this.rit, beelden, landschap, figuurtje.soort === 'robot' ? undefined : maakBlokPop(figuurtje, beelden))
      this.maat()
      await opwarmen(() => this.tekenaar?.teken(), () => this.minderScherp(), () => this.gestopt)
      if (this.gestopt) return
      this.kijker.observe(doek)
      this.vorige = performance.now(); opties.opGeladen()
      this.raf = requestAnimationFrame(this.lus)
    }).catch((e) => { console.error(e); if (!this.gestopt) opties.opFout() })
  }
  stop() {
    this.gestopt = true; cancelAnimationFrame(this.raf); this.kijker.disconnect()
    this.doek.removeEventListener('pointerdown', this.neer)
    window.removeEventListener('keydown', this.toets)
  }
  /** Voor de schermafdrukken: een aantal seconden vooruit spelen en één beeld tekenen. */
  vooruit(sec: number) { for (let t = 0; t < sec; t += STAP) this.rit.stap(STAP); this.tekenaar?.teken() }

  private readonly lus = (nu: number) => {
    // eerst het volgende beeld aanvragen: één mislukt beeld legt het spel dan niet stil
    this.raf = requestAnimationFrame(this.lus)
    const dt = klem((nu - this.vorige) / 1000, 0, .05); this.vorige = nu
    if (this.doek.clientWidth <= 40 || this.doek.clientHeight <= 40) return
    if (this.teTraag(dt)) this.minderScherp()
    for (this.rest += dt; this.rest >= STAP; this.rest -= STAP) this.rit.stap(STAP)
    this.tekenaar?.teken()
    this.deun(!document.hidden && !this.rit.M.spel.klaar && !this.rit.rit.op, this.rit.kroko.aan && this.rit.kroko.dreig > .3)
  }
  private minderScherp() { const kan = !!this.tekenaar?.minderScherp(); if (kan) this.maat(); return kan }
  /** Sommige apps openen de pagina voor ze een afmeting heeft; de kijker meldt het zodra die er is. */
  private maat() { const { clientWidth: b, clientHeight: h } = this.doek; if (b > 40 && h > 40) { this.tekenaar?.maat(b, h, window.devicePixelRatio || 1); this.tekenaar?.teken() } }
  private readonly neer = (e: PointerEvent) => {
    e.preventDefault(); wekGeluid(); if (!this.tekenaar) return
    const v = this.doek.getBoundingClientRect(), x = e.clientX - v.left, y = e.clientY - v.top, b = this.tekenaar.bordVak
    if (x > b.x && x < b.x + b.b && y < b.h) { this.opties.opBord(); return }
    this.rit.kies(this.tekenaar.wereld(x, y).x)
  }
  /** Met een toetsenbord: 1, 2 of 3 kiest de wagon. */
  private readonly toets = (e: KeyboardEvent) => {
    if (!this.rit || !/^Digit[123]$/.test(e.code)) return
    const w = this.rit.wagons[this.rit.antwoord(this.rit.rit.nr, Number(e.code[5]) - 1)]
    if (w) { wekGeluid(); this.rit.kies(w.x + 5) }
  }
}
