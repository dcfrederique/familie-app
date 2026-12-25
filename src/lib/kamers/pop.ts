// Het figuurtje van het kind in de kamers: schuin van opzij om te lopen en te springen, recht van voren in de eigen kamer.
// De stukken komen van dezelfde plek als in Springland (blokpop.ts) en de kleerkast (voorpop.ts). Een dier of robot is nog
// niet geschilderd en beweegt als één tekening.
import { Container, Sprite, Texture } from 'pixi.js'
import { blokBladen } from '../../data/blokfiguur.ts'
import type { Figuurtje } from '../../data/figuurtje.ts'
import { tekenFiguurtje } from '../figuurtje/tekenen.ts'
import { maakVoorPop, type VoorPrent } from '../figuurtje/voorpop.ts'
import { laadBeelden } from '../springland/beelden.ts'
import { maakBlokPop } from '../springland/blokpop.ts'
import { inuit, klem, mix, type Beweging } from './beweging.ts'
import { klank } from './klank.ts'
import { vanDoek, type Tekenkist } from './tekenkist.ts'

export type Stand = 'rust' | 'zwaai' | 'wijs' | 'juich'
const W = .07, px = (v: number) => v * W, DIJ = px(175), SCHEEN = px(152), ENKEL = px(155), HEUP = px(470), VER = 0xb09ab4
const PLAT_B = 208, PLAT_H = 302

/** De lijntekening van een dier of robot als één beeld. */
async function plat(f: Figuurtje): Promise<HTMLCanvasElement> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PLAT_B * 2}" height="${PLAT_H * 2}" viewBox="-4 -12 ${PLAT_B} ${PLAT_H}">${tekenFiguurtje(f, 'kamerpop')}</svg>`
  const im = new Image(); im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await im.decode()
  const doek = document.createElement('canvas'); doek.width = PLAT_B * 2; doek.height = PLAT_H * 2
  doek.getContext('2d')!.drawImage(im, 0, 0, doek.width, doek.height)
  return doek
}

export function maakPop(kist: Tekenkist, beweging: Beweging) {
  const eigen: Texture[] = []
  const leg = (s: Sprite, p?: VoorPrent, ver = false) => {
    s.visible = !!p
    if (!p) return
    const t = vanDoek(p.doek); eigen.push(t); s.texture = t
    s.anchor.set(-p.x / p.b, -p.y / p.h); s.scale.set(px(p.b) / t.width); s.tint = ver ? VER : 0xffffff
  }
  const hang = (x: number, y: number, ...k: Container[]) => { const c = new Container(); c.position.set(px(x), px(y)); c.addChild(...k); return c }

  // schuin van opzij
  const been = () => { const s = { schoen: new Sprite(), scheen: new Sprite(), dij: new Sprite() }; return { s, schoen: hang(0, 0, s.schoen), scheen: hang(0, 0, s.scheen), dij: hang(0, 0, s.dij) } }
  const arm = (x: number, y: number) => { const s = { mouw: new Sprite(), boven: new Sprite(), hand: new Sprite(), ding: new Sprite() }, houd = hang(0, 170, s.ding), onder = hang(0, 156, houd, s.mouw, s.hand); return { s, houd, onder, c: hang(x, y, onder, s.boven) } }
  const gezicht = () => ({ gewoon: new Sprite(), blij: new Sprite(), slaap: new Sprite() })
  const bVer = been(), bBij = been(), armVer = arm(104, -240), armBij = arm(-118, -240), gez = gezicht()
  const hoofd = new Sprite(), romp = new Sprite(), slab = new Sprite(), heup = new Sprite(), bril = new Sprite(), cape = new Sprite(), doek = hang(-34, -318, cape)
  const kop = hang(6, -322, hoofd, hang(40, -196, gez.gewoon, gez.blij, gez.slaap, bril)), lijf = [hang(0, 0, doek, armVer.c), hang(0, 0, heup), hang(0, 0, kop, romp, slab, armBij.c)]
  const opzij = new Container(); opzij.addChild(lijf[0], bVer.dij, bVer.scheen, bVer.schoen, bBij.dij, bBij.scheen, bBij.schoen, lijf[1], lijf[2])
  // recht van voren
  const vArm = (kant: number) => { const s = { mouw: new Sprite(), hand: new Sprite(), ding: new Sprite() }, houd = hang(0, 252, s.ding); return { s, houd, c: hang(132 * kant, -262, houd, s.mouw, s.hand) } }
  const vL = vArm(-1), vR = vArm(1), vGez = gezicht(), vHoofd = new Sprite(), vRomp = new Sprite(), vSlab = new Sprite(), vBril = new Sprite(), vCape = new Sprite(), vBenen = new Sprite(), vSchoen = new Sprite()
  const vDoek = hang(0, -285, vCape), vSmoel = hang(0, -178, vGez.gewoon, vGez.blij, vGez.slaap, vBril), vKop = hang(0, -288, vHoofd, vSmoel); vSmoel.scale.set(.86)
  const vLijf = hang(0, -470, vL.c, vR.c, vKop, vRomp, vSlab), vRug = hang(0, -470, vDoek), voor = new Container(); voor.addChild(vRug, hang(0, -470, vBenen), hang(0, 0, vSchoen), vLijf)
  // een dier of robot
  const heel = new Sprite(); heel.anchor.set(.5, 298 / PLAT_H); let isPlat = false

  const c = new Container(), tol = new Container(), sch = kist.schaduw(74, .55), MIDDEN = px(-520)
  tol.addChild(opzij, voor, heel); tol.pivot.y = MIDDEN; c.addChild(sch, tol)
  const P: Record<string, number> = { vx: 2, vy: 0, ax: -2, ay: 0, vt: 0, at: 0, aF: 0, eF: .3, aB: 0, eB: .3, lean: 0, kop: 0, zak: 0 }, V: Record<string, number> = { l: .1, r: .1, k: 0, y: 0 }
  let tijd = 0, stand: Stand = 'rust', tot = 0, loopt = 0, sprong = 0, vy = 0, zelf = false, salto = 0, plof = 0, rek = 0, fase = 0, wind = 0, draai = 1, houdt = false

  const poot = (b: ReturnType<typeof been>, hx: number, hy: number, x: number, y: number, t: number) => {
    let dx = x - hx, dy = -(ENKEL + y) - hy, d = Math.hypot(dx, dy)
    const m = DIJ + SCHEEN - .05
    if (d > m) { dx *= m / d; dy *= m / d; d = m }
    const kn = Math.acos(klem((DIJ * DIJ + d * d - SCHEEN * SCHEEN) / (2 * DIJ * d), -1, 1)), a = Math.atan2(-dx, dy) - kn, kx = hx - Math.sin(a) * DIJ, ky = hy + Math.cos(a) * DIJ
    b.schoen.position.set(hx + dx, hy + dy); b.schoen.rotation = t
    b.scheen.position.set(kx, ky); b.scheen.rotation = Math.atan2(-(hx + dx - kx), hy + dy - ky)
    b.dij.position.set(hx, hy); b.dij.rotation = a
  }
  const land = () => { sprong = 0; salto = 0; plof = .8; rek = 0; vy = 0; zelf = false }

  const pop = {
    c, x: 800, y: 790, schaal: 3.3, kijk: 1, voor: false, hoog: 0, blijTot: 0,
    async kleed(f: Figuurtje) {
      const alt = f.soort !== 'kind', oud = eigen.splice(0)
      if (alt) {
        const t = vanDoek(await plat(f)); eigen.push(t)
        heel.texture = t; heel.scale.set(94 / PLAT_H / 2)
      } else {
        const [beelden, v] = await Promise.all([laadBeelden(blokBladen(f)), maakVoorPop(f)]), b = maakBlokPop(f, beelden)
        for (const [q, ver] of [[bVer, true], [bBij, false]] as const) { leg(q.s.dij, b.dij, ver); leg(q.s.scheen, b.scheen, ver); leg(q.s.schoen, b.schoen, ver) }
        for (const [q, ver] of [[armVer, true], [armBij, false]] as const) { leg(q.s.mouw, b.mouw, ver); leg(q.s.boven, b.bovenarm, ver); leg(q.s.hand, b.hand, ver); q.s.ding.visible = false }
        leg(hoofd, b.hoofd); leg(romp, b.romp); leg(slab, b.slab); leg(heup, b.heup); leg(bril, b.bril); leg(cape, b.cape)
        for (const g of ['gewoon', 'blij', 'slaap'] as const) { leg(gez[g], b[g]); leg(vGez[g], b[g]) }
        leg(vHoofd, v.hoofd); leg(vRomp, v.romp); leg(vSlab, v.slab); leg(vBril, v.bril); leg(vCape, v.cape); leg(vBenen, v.benen); leg(vSchoen, v.schoen)
        for (const a of [vL, vR]) { leg(a.s.mouw, v.mouw); leg(a.s.hand, v.hand); a.s.ding.visible = false }
        // wat het kind vasthoudt, is van alle kanten dezelfde tekening
        leg(armBij.s.ding, v.ding); leg(vR.s.ding, v.ding); houdt = !!v.ding
      }
      isPlat = alt
      for (const t of oud) t.destroy(true)
    },
    /** Springen op de plaats; nog eens tikken in de lucht geeft een salto. Geeft 0 (kan niet), 1 of 2 terug. */
    spring() {
      if (sprong >= 2 || (!zelf && pop.hoog > 3)) return 0
      sprong++; rek = 1; zelf = true; vy = sprong === 2 ? 150 : 165
      if (sprong === 2) salto = .0001
      return sprong
    },
    doe(s: Stand, duur = 1.6) { stand = s; tot = tijd + duur },
    zet(x: number, y: number, schaal: number, kijk: number) { Object.assign(pop, { x, y, schaal, kijk, hoog: 0 }); draai = kijk; land(); plof = 0 },
    async loopNaar(x: number, langst = 1.3) {
      const af = Math.abs(x - pop.x)
      if (af < 6) return
      pop.kijk = Math.sign(x - pop.x); loopt++
      await beweging.loop(pop, { x }, klem(af / 460, .25, langst), (t) => (t < .5 ? mix(t, 2 * t * t, .5) : mix(t, 1 - 2 * (1 - t) ** 2, .5)))
      loopt--
    },
    stil() { loopt = 0; stand = 'rust' },
    stap(dt: number) {
      const t = tijd += dt
      let lucht = ''
      if (zelf) { vy -= 460 * dt; pop.hoog += vy * dt; lucht = vy > 0 ? 'op' : 'neer'; if (pop.hoog <= 0) { pop.hoog = 0; lucht = ''; land(); klank.plof() } }
      const d: Record<string, number> = { vx: 4, vy: 0, vt: 0, ax: -4, ay: 0, at: 0, aF: .08 + Math.sin(t * 1.3) * .04, eF: .22, aB: -.05 - Math.sin(t * 1.3) * .04, eB: .22, lean: Math.sin(t * .9) * .012, kop: Math.sin(t * 1.25) * .035, zak: .9 + Math.sin(t * 2.2) * .5 }
      const v: Record<string, number> = { l: .12 + Math.sin(t * 1.6) * .03, r: .12 + Math.sin(t * 1.6 + .5) * .03, k: Math.sin(t * 1.25) * .035, y: Math.sin(t * 2.2) * .5 }
      // met iets in de hand gaat die arm naar buiten, zodat je het ziet
      if (houdt) { d.aF = .62 + Math.sin(t * 1.3) * .04; d.eF = .75; v.r = .95 + Math.sin(t * 1.6) * .05 }
      let snel = 12, smoel: 'gewoon' | 'blij' | 'slaap' = 'gewoon'
      if (tot && t > tot) { stand = 'rust'; tot = 0 }
      if (salto) { salto = Math.min(1, salto + dt / .46); Object.assign(d, { vx: 7, vy: 15, vt: .3, ax: -2, ay: 13, at: .3, aF: .9, eF: 1.3, aB: .6, eB: 1.3, lean: .22, kop: .12, zak: 0 }); v.l = v.r = .5; snel = 26; smoel = 'blij' }
      if (lucht && (!salto || salto >= 1)) {
        Object.assign(d, lucht === 'op' ? { vx: 11, vy: 13, vt: -.1, ax: -10, ay: 1, at: .75, aF: 1.85, eF: .3, aB: -.9, eB: .2, lean: .08, kop: -.08, zak: 0 } : { vx: 9, vy: 3, vt: -.25, ax: -9, ay: 6, at: .1, aF: 1.55, eF: .2, aB: -1.5, eB: .1, lean: -.03, kop: .06, zak: 0 })
        v.l = v.r = lucht === 'op' ? 2.6 : 1.7; snel = 18; smoel = 'blij'
      } else if (!lucht && loopt) {
        fase += dt * 10.5; const s = Math.sin(fase), k = Math.cos(fase)
        Object.assign(d, { vx: k * 13, vy: Math.max(0, -s) * 9, vt: -s * .3, ax: -k * 13, ay: Math.max(0, s) * 9, at: s * .3, aF: -k * .9, eF: .8, aB: k * .9, eB: .8, lean: .1, kop: Math.sin(fase * 2) * .03, zak: 1.5 + Math.abs(k) * 1.6 }); snel = 26; smoel = 'blij'
      } else if (!lucht && stand === 'zwaai') { d.aF = 1.5 + Math.sin(t * 12) * .06; d.eF = .75 + Math.sin(t * 12) * .4; d.kop = -.07; d.lean = -.04; v.r = 2.35 + Math.sin(t * 12) * .3; v.k = -.06; smoel = 'blij' }
      else if (!lucht && stand === 'wijs') { d.aF = 1.75 + Math.sin(t * 5) * .06; d.eF = .1; d.kop = -.05; d.lean = .05; smoel = 'blij' }
      else if (!lucht && stand === 'juich') { const q = Math.sin(t * 9); d.aF = 1.45 + q * .15; d.eF = .75 + q * .2; d.aB = -1.75 + q * .15; d.eB = -.5; d.zak = 2 + q * 2; d.kop = -.1; v.l = v.r = 2.5 + q * .2; smoel = 'blij'; if (!zelf) pop.hoog = Math.max(0, Math.sin(t * 6.5)) * 11 }
      if (stand !== 'juich' && !zelf) pop.hoog *= Math.exp(-dt * 12)
      if (t < pop.blijTot) smoel = 'blij'
      if (smoel === 'gewoon' && t % 3.7 < .13) smoel = 'slaap'
      const z = 1 - Math.exp(-dt * snel); for (const k in d) P[k] += (d[k] - P[k]) * z; for (const k in v) V[k] += (v[k] - V[k]) * z

      opzij.visible = !isPlat && !pop.voor; voor.visible = !isPlat && pop.voor; heel.visible = isPlat
      for (const g of ['gewoon', 'blij', 'slaap'] as const) { gez[g].visible = g === smoel; vGez[g].visible = g === smoel }
      if (isPlat) {
        heel.rotation = loopt ? Math.sin(fase) * .07 : stand === 'zwaai' || stand === 'juich' ? Math.sin(t * 11) * .07 : Math.sin(t * 1.4) * .015
        heel.y = loopt ? -Math.abs(Math.sin(fase)) * 5 : 0
      } else if (pop.voor) {
        vL.c.rotation = V.l; vR.c.rotation = -V.r; vKop.rotation = V.k; vLijf.y = vRug.y = px(-470) + V.y; vDoek.rotation = Math.sin(t * 1.4) * .015; vR.houd.rotation = V.r
      } else {
        const hy = -HEUP + P.zak
        poot(bVer, px(50), hy, P.ax, P.ay, P.at); poot(bBij, px(-34), hy, P.vx, P.vy, P.vt)
        for (const l of lijf) { l.position.y = hy; l.rotation = P.lean }
        armVer.c.rotation = -P.aB; armVer.onder.rotation = -P.eB; armBij.c.rotation = -P.aF; armBij.onder.rotation = -P.eF; kop.rotation = P.kop - P.lean * .45; armBij.houd.rotation = P.aF + P.eF
        // de cape waait achteruit bij lopen en bolt op in de lucht
        const naar = lucht === 'neer' ? .75 : lucht || salto ? .3 : loopt ? .42 + Math.sin(fase * 2) * .06 : .04 + Math.sin(t * 1.4) * .02
        wind += (naar - wind) * (1 - Math.exp(-dt * 7)); doek.rotation = wind; doek.scale.x = 1 - wind * .25
      }
      draai += (pop.kijk - draai) * (1 - Math.exp(-dt * 14))
      const kr = pop.voor && !isPlat ? 1 : Math.abs(draai) < .3 ? .3 * (Math.sign(draai) || 1) : draai
      // rekken bij het afzetten, platter bij het landen
      plof *= Math.exp(-dt * 6); rek *= Math.exp(-dt * 7)
      const q = Math.sin(plof * 9) * plof * .16, rk = Math.sin(Math.min(1, rek) * Math.PI) * .13
      tol.scale.set(kr * (1 - q - rk * .6), 1 + q + rk); tol.rotation = salto && salto < 1 ? inuit(salto) * Math.PI * 2 * (kr < 0 ? -1 : 1) : 0; tol.y = MIDDEN * (1 + q + rk) - pop.hoog
      sch.alpha = klem(.55 - pop.hoog * .008, .1, 1); sch.width = 74 * (1 - klem(pop.hoog / 160, 0, .5))
      c.position.set(pop.x, pop.y); c.scale.set(pop.schaal); c.zIndex = pop.y
    },
  }
  return pop
}
export type Pop = ReturnType<typeof maakPop>
