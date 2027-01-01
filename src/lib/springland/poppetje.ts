// Springland: het figuurtje op de landkaart en op de cadeaukaart. Zelfde motor en tekenwerk als in het spel, op een klein vlak podium.
import type { SpringlandLevel } from '../../data/springland.ts'
import { blokBladen } from '../../data/blokfiguur.ts'
import type { Figuurtje } from '../../data/figuurtje.ts'
import { laadBeelden } from './beelden.ts'
import { maakBlokPop } from './blokpop.ts'
import { klem, maakMotor, STAP, T } from './motor.ts'
import { maakTekenaar } from './tekenen.ts'

const podium: SpringlandLevel = {
  id: 'weide', wereld: 'knutselland', naam: '', omgeving: 'wolken', breed: 40, rijen: 14, vloer: 12, start: [20, 12], grond: [[0, 39, 12]],
  planken: [], kratten: [], veren: [], platen: [], wolbollen: [], hommels: [], doornen: [], vlaggen: [], tandwielen: [], sterren: [],
}
/** Hoogte van het beeldvlak in wereldpunten; de voeten staan op 8 van onderen. */
const HOOG = 124
/** Zwevend moet ook de open sjaal boven het hoofd in het rondje passen, en bij het stampen de sprong. */
const HOOG_KRACHT = { zweven: 176, stampen: 198 }

export type Loop = -1 | 0 | 1
/** Tekent het figuurtje op `doek`; `richting()` zegt elk beeld of het naar links of rechts loopt; `kracht` doet een kracht voor. Geeft een stopfunctie terug. */
export function toonPoppetje(doek: HTMLCanvasElement, figuurtje: Figuurtje, richting: () => Loop, kracht?: 'zweven' | 'stampen') {
  const zweeft = kracht === 'zweven', stampt = kracht === 'stampen'
  let raf = 0, gestopt = false
  void laadBeelden(['robot', ...(stampt ? ['dino' as const] : []), ...(figuurtje.soort === 'robot' ? [] : blokBladen(figuurtje))]).then((beelden) => {
    if (gestopt) return
    const m = maakMotor(podium, { stil: !stampt, zweven: zweeft, stampen: stampt }), teken = maakTekenaar(doek, m, beelden, figuurtje.soort === 'robot' ? undefined : maakBlokPop(figuurtje, beelden)), c = teken.ctx, midden = m.h.x
    let vorige = performance.now(), rest = 0, wacht = .5
    const lus = (nu: number) => {
      const b = Math.round(doek.clientWidth * (window.devicePixelRatio || 1)), hh = Math.round(doek.clientHeight * (window.devicePixelRatio || 1))
      if (b && (doek.width !== b || doek.height !== hh)) { doek.width = b; doek.height = hh }
      const r = richting(); m.inv.l = r < 0; m.inv.r = r > 0
      for (rest += klem((nu - vorige) / 1000, 0, .05); rest >= STAP; rest -= STAP) {
        // zweven op zijn plaats: telkens weer even hoog in de lucht zetten
        if (zweeft) { m.h.y = 11.4 * T; m.h.vy = 100; m.h.zweefT = 1; m.inv.sp = true }
        if (stampt) m.h.slof = .35                       // de sloffen blijven aan
        if (stampt && (wacht -= STAP) <= 0) { wacht = 1.9; m.stamp() }
        m.stap(STAP)
      }
      vorige = nu
      // op zijn plaats houden: de kaart schuift hem zelf vooruit
      const d = m.h.x - midden; m.h.x -= d; for (const s of m.h.sjaal) s.x -= d
      const k = doek.height / (kracht ? HOOG_KRACHT[kracht] : HOOG)
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, doek.width, doek.height)
      c.setTransform(k, 0, 0, k, doek.width / 2 - midden * k, doek.height - (12 * T + 8) * k)
      if (zweeft) c.translate(0, 6 + Math.sin(nu / 500) * 3)
      if (stampt) teken.tekenDeeltjes()
      teken.tekenFiguur(false)
      raf = requestAnimationFrame(lus)
    }
    raf = requestAnimationFrame(lus)
  }).catch(() => { /* zonder figuurtje blijft de kaart gewoon werken */ })
  return () => { gestopt = true; cancelAnimationFrame(raf) }
}
