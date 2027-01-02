// Het prikbord met kaartjes: de taken in de taakkamer, en de eigen spullen in de kamer van het kind.
import { Container, Sprite } from 'pixi.js'
import { verdeel } from '../../data/kamers.ts'
import { klem, uit, veer, type Beweging } from './beweging.ts'
import { leeg, type Prent, type Tekenkist } from './tekenkist.ts'

export type KaartStand = 'te_doen' | 'wacht' | 'gedaan'
export interface KaartInfo { id: string; titel: string; prent: Prent; sterren?: number; stand?: KaartStand; teller?: number; /** Hangt erbij, maar telt niet als taak (de oefening van vandaag). */ geenTaak?: boolean }
export interface Kaart extends KaartInfo {
  c: Container; x: number; y: number; w: number; h: number; sprong: number; basis: number; prentX: number; prentY: number; keurt?: boolean
}
type Vak = { x: number; y: number; w: number; h: number }
const DRAAI = [-.018, .014, -.01, .02, -.015, .01]

export function maakBord(kist: Tekenkist, beweging: Beweging) {
  const { T, prent, letter, licht, vlak } = kist
  const c = new Container(), schaduw = kist.schaduw(100, .5), hout = vlak('prikbord', 96, .62), kaartjes = new Container()
  c.addChild(schaduw, hout.s, kaartjes)
  type Eigen = Kaart & { gloed: Sprite; blad: ReturnType<typeof vlak>; s: Sprite; pin: Sprite; naam: ReturnType<typeof letter>; loon: Container; merk: Container; bol: Container; fase: number }
  let lijst: Eigen[] = []

  function zetMerk(k: Eigen) {
    leeg(k.merk)
    const af = !!k.stand && k.stand !== 'te_doen', wacht = k.stand === 'wacht'
    k.blad.s.tint = af ? (wacht ? 0xd9cdbb : 0xfff0cf) : 0xffffff; k.s.tint = wacht ? 0xcfc6c0 : 0xffffff; k.pin.visible = !af || wacht
    if (!af) return
    const m = Math.min(k.w, k.h) * (wacht ? .4 : .46), s = prent(wacht ? 'zandloper' : 'goedgekeurd', m, .5, .5), ligt = k.loon.x !== 0
    k.merk.position.set(ligt ? -k.w / 2 + m * .48 : k.w / 2 - m * .5, -k.h / 2 + m * .52); k.merk.addChild(s); s.rotation = wacht ? 0 : .12
  }
  return {
    c,
    get kaarten(): Kaart[] { return lijst },
    vul(infos: KaartInfo[]) {
      leeg(kaartjes)
      lijst = infos.map((info, i) => {
        const k = new Container(), gloed = licht(0xffe08a, 100), blad = vlak('blaadje', 90, .3), s = prent(info.prent, 0, .5, .5), pin = prent('punaise', 0, .5, .9), naam = letter(info.titel, 20), loon = new Container(), merk = new Container(), bol = new Container()
        k.addChild(gloed, blad.s, s, naam, loon, pin, merk, bol); kaartjes.addChild(k); gloed.alpha = 0; k.rotation = DRAAI[i % DRAAI.length]
        return { ...info, c: k, gloed, blad, s, pin, naam, loon, merk, bol, x: 0, y: 0, w: 0, h: 0, sprong: 0, basis: 1, prentX: 0, prentY: 0, fase: Math.random() * 6 }
      })
    },
    /** Verdeel de kaartjes over het bord; `m` is de maat van de letters. */
    plaats(b: Vak, k: number, m: number, leest: boolean) {
      const rand = 40 * k, g = 14 * k, n = lijst.length
      hout.s.scale.set(.62 * k); hout.zet(b.x, b.y, b.w, b.h); schaduw.position.set(b.x + b.w / 2, b.y + b.h); schaduw.width = b.w * 1.15; schaduw.height = 70
      if (!n) return
      const v = verdeel(n, b.w - 2 * rand - 14 * k, b.h - 2 * rand - 26 * k, g, leest), kop = Math.min(1, v.w / (90 * k)), w = Math.min(v.w, 380 * k), h = Math.min(v.h, 300 * k)
      lijst.forEach((q, i) => {
        const r = Math.floor(i / v.kol), inRij = Math.min(v.kol, n - r * v.kol), j = i - r * v.kol
        q.w = w; q.h = h; q.x = b.x + b.w / 2 + (j - (inRij - 1) / 2) * (w + g); q.y = b.y + b.h / 2 + 6 * k + (r - (v.rijen - 1) / 2) * (h + g); q.c.position.set(q.x, q.y)
        q.blad.zet(-w / 2, -h / 2, w, h); q.gloed.width = w * 1.9; q.gloed.height = h * 1.9; q.pin.scale.set(34 * k * kop / 379); q.pin.position.set(0, -h / 2 + 18 * k)
        const ligt = leest && w / h > 1.45, st = q.naam.style, loon = q.sterren !== undefined
        q.naam.visible = leest; q.naam.scale.set(1); st.fontSize = m; st.lineHeight = m * .98; st.wordWrap = true; st.wordWrapWidth = w - 20 * k
        const lh = loon ? m * 1.35 : 0, wens = leest ? m * (loon ? 2 : 1.3) : 0, ph = Math.max(h - wens - lh - 28 * k, h * .36), th = leest ? Math.max(m, h - ph - lh - 28 * k) : 0
        q.basis = kist.maat(q.prent, Math.min(ph, w * .8)); q.prentX = 0; q.prentY = -h / 2 + 18 * k + ph / 2
        q.naam.position.set(0, h / 2 - lh - th / 2 - 9 * k); if (leest) q.naam.scale.set(Math.min(1, (w - 16 * k) / q.naam.width, (th + 4 * k) / q.naam.height))
        leeg(q.loon); q.loon.position.set(0, h / 2 - lh * .5 - 9 * k)
        if (loon && leest) {
          const l = letter(`+${q.sterren}`, m * 1.05, 0xb5530f), z = new Sprite(T.ster); z.anchor.set(.5); z.scale.set(m * 1.25 / T.ster.height); z.x = m * .95; l.x = -m * .6; q.loon.addChild(l, z)
        } else if (loon) {
          const a = Math.min(q.sterren!, 10), stap = Math.min(m * 1.25, (w - 24 * k) / a)
          for (let i = 0; i < a; i++) { const z = new Sprite(T.ster); z.anchor.set(.5); z.scale.set(Math.min(m * 1.3, stap * 1.05) / T.ster.height); z.x = (i - (a - 1) / 2) * stap; q.loon.addChild(z) }
        }
        if (ligt) { // breed kaartje: het prentje links, de tekst rechts
          const pw = Math.min(w * .37, h * .86); q.basis = kist.maat(q.prent, Math.min(pw, h * .68)); q.prentX = -w / 2 + 12 * k + pw / 2; q.prentY = 5 * k
          st.wordWrapWidth = w - pw - 26 * k; q.naam.x = q.loon.x = (pw + 4 * k) / 2; q.naam.y = loon ? -m * .55 : 4 * k; q.naam.scale.set(Math.min(1, (w - pw - 28 * k) / q.naam.width, (h - lh - 30 * k) / q.naam.height)); q.loon.y = q.naam.y + q.naam.height / 2 + m * .85
        }
        q.s.position.set(q.prentX, q.prentY); leeg(q.bol)
        if (q.teller) { const p = prent('creme', m * 1.5, .5, .5), l = letter(String(q.teller), m, 0xb5281c); p.width = m * 1.9; q.bol.addChild(p, l); q.bol.position.set(w / 2 - m, -h / 2 + m) }
        zetMerk(q)
      })
    },
    /** Het stempel op een kaartje: een zandloper zolang een ouder nog moet kijken, een gouden vinkje als het goed is. */
    stempel(kaart: Kaart, stand: KaartStand) {
      const k = kaart as Eigen; k.stand = stand; k.sprong = 1; zetMerk(k); k.merk.scale.set(2.3); void beweging.loop(k.merk.scale, { x: 1, y: 1 }, .4, veer)
    },
    /** `wenk` is het kaartje dat zachtjes oplicht. */
    stap(dt: number, t: number, wenk: Kaart | null) {
      for (const k of lijst) {
        k.sprong *= Math.exp(-dt * 6)
        const p = Math.sin(k.sprong * 9) * k.sprong * .16, hup = k === wenk ? Math.max(0, Math.sin(t * 3.2)) ** 2 * .035 : 0
        k.c.scale.set(1 - p + hup, 1 + p + hup); k.gloed.alpha += ((k === wenk ? .6 : 0) - k.gloed.alpha) * (1 - Math.exp(-dt * 4)); k.s.scale.set(k.basis)
        const m = k.merk.children[0]
        if (m && k.stand === 'wacht') { const f = (t * .4 + k.fase) % 1; m.rotation = f > .9 ? Math.PI * uit(klem((f - .9) / .1, 0, 1)) : 0 }
      }
    },
  }
}
export type Bord = ReturnType<typeof maakBord>
