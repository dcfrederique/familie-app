// Springland: het robotje op de landkaart. Zelfde motor en tekenwerk als in het spel, op een klein vlak podium.
import type { SpringlandLevel } from '../../data/springland.ts'
import { laadBeelden } from './beelden.ts'
import { klem, maakMotor, STAP, T } from './motor.ts'
import { maakTekenaar } from './tekenen.ts'

const podium: SpringlandLevel = {
  id: 'weide', wereld: 'knutselland', naam: '', omgeving: 'wolken', breed: 40, rijen: 14, vloer: 12, start: [20, 12], grond: [[0, 39, 12]],
  planken: [], kratten: [], veren: [], platen: [], wolbollen: [], hommels: [], doornen: [], vlaggen: [], tandwielen: [], sterren: [],
}
/** Hoogte van het beeldvlak in wereldpunten; de voeten staan op 8 van onderen. */
const HOOG = 112

export type Loop = -1 | 0 | 1
/** Tekent het robotje op `doek`; `richting()` zegt elk beeld of het naar links of rechts loopt. Geeft een stopfunctie terug. */
export function toonPoppetje(doek: HTMLCanvasElement, richting: () => Loop) {
  let raf = 0, gestopt = false
  void laadBeelden(['robot']).then((beelden) => {
    if (gestopt) return
    const m = maakMotor(podium, { stil: true }), teken = maakTekenaar(doek, m, beelden), c = teken.ctx, midden = m.h.x
    let vorige = performance.now(), rest = 0
    const lus = (nu: number) => {
      const b = Math.round(doek.clientWidth * (window.devicePixelRatio || 1)), hh = Math.round(doek.clientHeight * (window.devicePixelRatio || 1))
      if (b && (doek.width !== b || doek.height !== hh)) { doek.width = b; doek.height = hh }
      const r = richting(); m.inv.l = r < 0; m.inv.r = r > 0
      for (rest += klem((nu - vorige) / 1000, 0, .05); rest >= STAP; rest -= STAP) m.stap(STAP)
      vorige = nu
      // op zijn plaats houden: de kaart schuift hem zelf vooruit
      const d = m.h.x - midden; m.h.x -= d; for (const s of m.h.sjaal) s.x -= d
      const k = doek.height / HOOG
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, doek.width, doek.height)
      c.setTransform(k, 0, 0, k, doek.width / 2 - midden * k, doek.height - (12 * T + 8) * k)
      teken.tekenFiguur(false)
      raf = requestAnimationFrame(lus)
    }
    raf = requestAnimationFrame(lus)
  }).catch(() => { /* zonder robotje blijft de kaart gewoon werken */ })
  return () => { gestopt = true; cancelAnimationFrame(raf) }
}
