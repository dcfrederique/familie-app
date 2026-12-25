// Het houten treintje onder het prikbord: elke taak die af is, reist mee naar mama en papa.
import { Container, type Sprite } from 'pixi.js'
import { kans, klem, uit, veer, type Beweging } from './beweging.ts'
import { klank } from './klank.ts'
import { leeg, type Prent, type Tekenkist } from './tekenkist.ts'

export function maakTrein(kist: Tekenkist, beweging: Beweging) {
  const { T, prent } = kist, c = new Container(), rails = [prent('rail', 0, 0, 0), prent('rail', 0, 0, 0)]
  type Wagon = { c: Container; lading: Container; basis: number; vloer: number }
  let wagons: Wagon[] = [], wielen: { s: Sprite; d: number }[] = [], loco = new Container(), pijp = [0, 0], breed = 100, k = 1, ver = 1500, vorige = 0, puf = 1
  const rijdt = { x: 0, wiebel: 0 }
  const stoom = Array.from({ length: 14 }, () => { const s = prent('stoom', 0, .5, .5); s.visible = false; return { s, leven: 9, vx: 0, vy: 0, groot: 0 } }); let nr = 0
  const pufje = (kracht = 1) => {
    const p = stoom[nr++ % stoom.length], kr = kracht * k
    Object.assign(p, { leven: 0, vx: kans(-34, -8), vy: kans(-60, -35) * kr, groot: kans(.1, .16) * kr }); p.s.visible = true; p.s.scale.set(0); p.s.rotation = kans(-.6, .6)
    p.s.position.set(c.x + loco.x + pijp[0], c.y + pijp[1])
  }
  function wiel(o: Container, x: number, d: number) { const s = prent('wiel', d, .5, .5); s.position.set(x, -d / 2); o.addChild(s); wielen.push({ s, d }) }
  function laad(i: number, n: Prent) { const w = wagons[i]; if (!w) return; leeg(w.lading); const s = prent(n); s.scale.set(kist.maat(n, breed * .66)); w.lading.addChild(s) }
  return {
    c, rails, stoom: stoom.map((p) => p.s), rijdt, laad,
    /** `lading`: per taak de tekening als ze al onderweg is naar een ouder, anders null. */
    bouw(lading: (Prent | null)[], links: number, rechts: number, y: number, maat: number, verte: number) {
      leeg(c); wagons = []; wielen = []; k = maat; ver = verte; c.y = y; c.zIndex = y
      const m = k * .7, n = lading.length, hl = 146 * m, bl = hl * 1086 / 677, vrij = rechts - links - bl
      breed = Math.min(190 * m, vrij / Math.max(1, n)); const totaal = bl + n * breed - 8, x0 = links + (vrij + bl - totaal) / 2, d = Math.min(44 * m, breed * .33)
      const sch = kist.schaduw(totaal * 1.06, .55); sch.height = 30 * m; sch.position.set(x0 + totaal / 2, 4); c.addChild(sch)
      lading.forEach((n, i) => {
        const w = new Container(), l = new Container(), s = prent('wagon'); s.scale.set((breed + 8 * m) / 1032); s.y = -d * .52
        w.x = x0 + (i + .5) * breed; l.y = -d * .52 - breed * .25; w.addChild(l, s); wiel(w, -breed * .28, d); wiel(w, breed * .28, d); c.addChild(w)
        wagons.push({ c: w, lading: l, basis: w.x, vloer: l.y }); if (n) laad(i, n)
      })
      const g = 62 * m, s = prent('loco', hl); loco = new Container(); s.y = -g * .5; loco.addChild(s); wiel(loco, -bl * .31, g); wiel(loco, bl * .02, g * .82); wiel(loco, bl * .3, g * .82)
      loco.x = x0 + n * breed + bl / 2 - 6; pijp = [bl * .27, -g * .5 - hl]; c.addChild(loco)
      const bs = 1130 * k * .8 / 2048
      rails.forEach((r, i) => { r.scale.set(i ? -bs : bs, bs); r.position.set(i ? 800 + 2048 * bs : 800 - 2048 * bs, y - T.rail.height * bs * .24); r.zIndex = y - 10 })
    },
    /** Waar de lading van wagon i ligt. */
    plek: (i: number) => { const w = wagons[i]; return w ? { x: c.x + w.basis, y: c.y + w.vloer - breed * .2, maat: breed * .66 } : { x: 800, y: c.y, maat: 60 } },
    plof(i: number) { const w = wagons[i]; if (w) void beweging.loop(w.c, { y: 6 }, .07).then(() => beweging.loop(w.c, { y: 0 }, .35, veer)) },
    toet() { klank.fluit(); for (let i = 0; i < 4; i++) void beweging.loop({}, {}, .01 + i * .12).then(() => pufje(1.3)); void beweging.loop(rijdt, { wiebel: 1 }, .12).then(() => beweging.loop(rijdt, { wiebel: 0 }, .6)) },
    /** De trein rijdt weg met alle taken en komt leeg terug. */
    async rit() {
      await beweging.loop(rijdt, { x: ver }, 2, (t) => t ** 2.2); await beweging.pauze(.8)
      for (const w of wagons) leeg(w.lading)
      rijdt.x = vorige = -ver; klank.fluit(); await beweging.loop(rijdt, { x: 0 }, 1.8, uit)
    },
    binnen() { rijdt.x = vorige = -ver; void beweging.loop(rijdt, { x: 0 }, 1.5, uit, .15) },
    leegmaken(i: number) { const w = wagons[i]; if (w) leeg(w.lading) },
    stap(dt: number, t: number, zichtbaar: boolean) {
      c.x = rijdt.x; const dv = rijdt.x - vorige; vorige = rijdt.x
      for (const w of wielen) w.s.rotation += dv / (w.d / 2)
      const v = Math.abs(dv) / Math.max(dt, .001)
      wagons.forEach((w, j) => { w.c.x = w.basis + Math.sin(rijdt.wiebel * 6 + j) * rijdt.wiebel * 4; w.lading.rotation = Math.sin(t * 14 + j * 2) * klem(v / 900, 0, 1) * .05 })
      loco.scale.y = 1 + Math.sin(t * (v > 20 ? 16 : 4.2)) * (v > 20 ? .012 : .006)
      puf -= dt * (v > 20 ? 1 : .16)
      if (puf < 0) { puf = v > 20 ? .16 : .5; if (zichtbaar) { pufje(v > 20 ? 1.1 : .7); if (v > 20) klank.tsjoek() } }
      for (const p of stoom) if (p.s.visible) {
        p.leven += dt; const q = p.leven / 1.5
        if (q >= 1 || !zichtbaar) { p.s.visible = false; continue }
        p.s.x += p.vx * dt; p.s.y += p.vy * dt; p.vy *= Math.exp(-dt * .8); p.s.scale.set(p.groot * (.45 + q * 1.1)); p.s.alpha = Math.min(1, q * 8) * (1 - q) * .8; p.s.rotation += dt * .3
      }
    },
  }
}
