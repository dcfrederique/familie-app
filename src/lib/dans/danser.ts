// Het dansende figuurtje op een canvas: dezelfde geschilderde stukken als in Springland (blokpop.ts), met eigen danspasjes.
import type { BlokPop, PopDeel } from '../springland/blokpop.ts'
import { pasjes, RUST, type Gezicht, type Houding, type PasId } from './pasjes.ts'

const W = .07, px = (v: number) => v * W, DIJ = px(175), SCHEEN = px(152), ENKEL = px(155), HEUP = px(470), MIDDEN = 36
const klem = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** Tekent een houding met de voeten op (0, 0); 1 punt = 1 punt van het figuurtje. */
export function tekenHouding(c: CanvasRenderingContext2D, pop: BlokPop, h: Houding, gezicht: Gezicht = 'gewoon', wapper = 0) {
  const deel = (n: PopDeel, ver = false) => { const q = pop[n]; if (q) c.drawImage(ver ? q.ver : q.doek, px(q.x), px(q.y), px(q.b), px(q.h)) }
  const op = (x: number, y: number, hoek: number, teken: () => void) => { c.save(); c.translate(x, y); c.rotate(hoek); teken(); c.restore() }
  const hy = -HEUP + h.zak
  const been = (ver: boolean, hx: number, x: number, y: number, draai: number) => {
    let dx = x - hx, dy = -(ENKEL + y) - hy, d = Math.hypot(dx, dy)
    const m = DIJ + SCHEEN - .05
    if (d > m) { dx *= m / d; dy *= m / d; d = m }
    const knie = Math.acos(klem((DIJ * DIJ + d * d - SCHEEN * SCHEEN) / (2 * DIJ * d), -1, 1)) * (ver ? 1 : -1)
    const a = Math.atan2(-dx, dy) - knie, kx = hx - Math.sin(a) * DIJ, ky = hy + Math.cos(a) * DIJ
    op(hx, hy, a, () => deel('dij', ver)); op(kx, ky, Math.atan2(-(hx + dx - kx), hy + dy - ky), () => deel('scheen', ver)); op(hx + dx, hy + dy, draai, () => deel('schoen', ver))
  }
  const arm = (ver: boolean) => {
    const k = ver ? -1 : 1, [a, e] = ver ? [h.armR, h.elleR] : [h.armL, h.elleL]
    op(px(ver ? 104 : -118), px(-240), a * k, () => {
      op(0, px(156), e * k, () => { if (!ver && pop.ding) op(0, px(170), -(a + e) * k, () => deel('ding')); deel('mouw', ver); deel('hand', ver) })
      deel('bovenarm', ver)
    })
  }
  // de tol: smal en weer breed, zoals een draaiend kaartje
  const cos = Math.cos(h.tol * Math.PI * 2), smal = Math.abs(cos) < .24 ? .24 * (Math.sign(cos) || 1) : cos
  c.save(); c.translate(0, -h.op); c.scale(smal, 1)
  op(h.heup, hy, h.lean, () => { op(px(-34), px(-318), wapper, () => deel('cape')); arm(true) })
  been(true, h.heup + px(50), h.rx, h.ry, h.rt); been(false, h.heup + px(-34), h.lx, h.ly, h.lt)
  op(h.heup, hy, h.lean * .3, () => deel('heup'))
  op(h.heup, hy, h.lean, () => {
    op(px(6), px(-322), h.kop - h.lean * .45, () => { deel('hoofd'); c.translate(px(40), px(-196)); deel(gezicht); deel('bril') })
    deel('romp'); deel('slab'); arm(false)
  })
  c.restore()
}

export function maakDanser(pop: BlokPop) {
  const nu: Houding = { ...RUST }
  let pas: PasId | null = null, begin = 0, duur = 1, t = 0, tol0 = 0, lach = 0, schrik = 0, juich = 0, wapper = 0, tolSnel = 0
  return {
    get pas() { return pas },
    /** Hoe ver het pasje is, van 0 tot 1. */
    get ver() { return pas ? klem((t - begin) / duur, 0, 1) : 0 },
    doe(id: PasId, lang: number) { pas = id; begin = t; duur = lang; tol0 = 0; schrik = juich = 0 },
    /** Een misser: even schrikken en giechelen, nooit sip. */
    oeps() { pas = null; schrik = t + .9 },
    juich(lang = 1) { pas = null; juich = t + lang },
    lach(lang: number) { lach = t + lang },
    stil() { pas = null; juich = schrik = 0 },
    /** `maat` loopt mee met de muziek (1 per tel), zodat het figuurtje ook in rust meeveert. */
    stap(dt: number, maat: number) {
      t += dt
      const veer = Math.abs(Math.sin(maat * Math.PI)), kant = Math.sin(maat * Math.PI)
      let doel: Houding = { ...RUST, zak: .6 + (1 - veer) * 2.6, lean: kant * .035, kop: -kant * .06, armL: .24 + kant * .08, armR: .24 - kant * .08, elleL: .3, elleR: .3 }, snel = 16
      if (pas) {
        const p = (t - begin) / duur
        if (p >= 1) pas = null
        else { doel = { ...RUST, ...pasjes[pas].beweeg(p) }; snel = 30 }
      } else if (schrik > t) { const s = Math.sin(t * 26); doel = { ...doel, armL: 1.9 + s * .12, armR: 1.9 - s * .12, elleL: .9, elleR: .9, lean: s * .05, kop: s * .08, zak: 4 } }
      else if (juich > t) { const s = Math.sin(t * 13); doel = { ...doel, armL: 2.5 + s * .2, armR: 2.5 - s * .2, op: Math.abs(Math.sin(t * 8)) * 9, zak: 0, kop: s * .1 } }
      const z = 1 - Math.exp(-dt * snel)
      for (const k of Object.keys(nu) as (keyof Houding)[]) if (k !== 'tol') nu[k] += (doel[k] - nu[k]) * z
      // de tol volgt precies; wordt een draai onderbroken, dan maakt hij de toer netjes af
      if (pas === 'draai') { tolSnel = 0; nu.tol = tol0 + doel.tol } else if (nu.tol % 1) { tolSnel = 3; const naar = Math.ceil(nu.tol); nu.tol = Math.min(naar, nu.tol + tolSnel * dt) } else nu.tol = 0
      wapper += ((nu.op > 3 ? .5 : .06) + Math.abs(nu.heup) * .03 - wapper) * (1 - Math.exp(-dt * 7))
    },
    get hoog() { return nu.op },
    teken(c: CanvasRenderingContext2D) {
      const g: Gezicht = schrik > t ? 'verbaasd' : juich > t ? 'schater' : pas ? pasjes[pas].gezicht : lach > t ? 'blij' : t % 3.7 < .13 ? 'slaap' : 'gewoon'
      tekenHouding(c, pop, nu, g, wapper)
    },
  }
}
export type Danser = ReturnType<typeof maakDanser>

/** Het prentje op een knop: het eigen figuurtje op het hoogtepunt van het pasje. */
export function knopPrentje(doek: HTMLCanvasElement, pop: BlokPop, id: PasId) {
  const c = doek.getContext('2d')!, m = doek.width, z = m / 116, p = pasjes[id], h = { ...RUST, ...p.beweeg(p.top) }
  c.clearRect(0, 0, m, m); c.save(); c.scale(z, z); c.translate(58, 109)
  // witte streepjes die de beweging tonen
  c.strokeStyle = 'rgba(255,250,235,.92)'; c.lineWidth = 4.5; c.lineCap = 'round'; c.lineJoin = 'round'
  const lijn = (...q: number[]) => { c.beginPath(); c.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) c.lineTo(q[i], q[i + 1]); c.stroke() }
  const pijl = (x: number, y: number, r: number) => { c.save(); c.translate(x, y); c.rotate(r); lijn(0, 9, 0, -9); lijn(-6, -3, 0, -9, 6, -3); c.restore() }
  if (id === 'hoog') { pijl(-45, -30, 0); pijl(45, -30, 0) }
  if (id === 'hurk') { pijl(-43, -62, Math.PI); pijl(43, -62, Math.PI) }
  if (id === 'spring') for (const x of [-15, 0, 15]) lijn(x, -7, x, 0)
  if (id === 'heup') { pijl(-46, -22, -Math.PI / 2); pijl(46, -22, Math.PI / 2) }
  if (id === 'draai') {
    h.tol = 0
    for (const [x, y, r] of [[41, -39, -.9], [-41, -21, Math.PI - .9]]) { c.save(); c.translate(x, y); c.rotate(r); lijn(-7, 6, 0, -2, 7, 6); c.restore() }
    for (const k of [0, Math.PI]) { c.save(); c.translate(0, -30); c.scale(1, .42); c.rotate(k); c.beginPath(); c.arc(0, 0, 47, -.5, 1.2); c.restore(); c.stroke() } }
  c.translate(0, MIDDEN); c.scale(1.02, 1.02); c.translate(0, -MIDDEN + (id === 'spring' ? 18 : id === 'hurk' ? 3 : 0))
  tekenHouding(c, pop, h, p.gezicht)
  c.restore()
}
