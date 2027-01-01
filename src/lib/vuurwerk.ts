// Vuurwerk op een eigen, doorzichtig canvas (nieuwjaarsscherm): vuurpijlen en vonken, zonder vervaging of schaduw per beeld,
// zodat het op een trage tablet vlot blijft.
const KLEUREN = ['#FFD25E', '#FF7A6B', '#7FE0D0', '#8FB8FF', '#F59BD0', '#C9A0FF', '#FFF3C8']
const MAX_VONKEN = 700

interface Pijl { x: number; y: number; vx: number; vy: number; doel: number; kleur: string; zacht: boolean }
interface Vonk { x: number; y: number; vx: number; vy: number; leven: number; duur: number; kleur: string; dik: number }

export interface Vuurwerk { schiet(x: number, y: number): void; stop(): void }

/** `plof` klinkt bij elke pijl die het kind zelf afschiet. `rustig` (minder beweging): de vonken staan stil en doven uit. */
export function maakVuurwerk(doek: HTMLCanvasElement, rustig: boolean, plof: () => void): Vuurwerk {
  const c = doek.getContext('2d')
  if (!c) return { schiet: () => {}, stop: () => {} }
  let b = 0, h = 0, raf = 0, vorige = 0, volgende = 600
  let pijlen: Pijl[] = [], vonken: Vonk[] = []
  const maat = () => {
    const dpr = Math.min(1.5, devicePixelRatio || 1)
    b = doek.clientWidth; h = doek.clientHeight; doek.width = b * dpr; doek.height = h * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineCap = 'round'
  }
  const kies = () => KLEUREN[Math.floor(Math.random() * KLEUREN.length)]
  const knal = (x: number, y: number, kleur: string) => {
    const n = 46, kracht = Math.min(b, h) * (.34 + Math.random() * .16), tweede = kies(), ring = Math.random() < .35
    for (let i = 0; i < n && vonken.length < MAX_VONKEN; i++) {
      const a = (i / n) * 6.283 + Math.random() * .1, v = kracht * (ring ? .9 + Math.random() * .1 : .25 + Math.random() * .75)
      const vonk = { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, leven: 0, duur: 1.1 + Math.random() * .7, kleur: i % 3 ? kleur : tweede, dik: 2.5 + Math.random() * 2.5 }
      if (rustig) { vonk.x += vonk.vx * .45; vonk.y += vonk.vy * .45; vonk.vx *= .001; vonk.vy *= .001 }
      vonken.push(vonk)
    }
  }
  const lanceer = (x: number, y: number, zacht: boolean) => {
    if (rustig) { knal(x, y, kies()); if (!zacht) plof(); wek(); return }
    const van = Math.min(h * .92, y + h * .6), duur = .55 + Math.random() * .2
    pijlen.push({ x: x + (Math.random() - .5) * 60, y: van, vx: 0, vy: (y - van) / duur, doel: y, kleur: kies(), zacht })
    const p = pijlen[pijlen.length - 1]; p.vx = (x - p.x) / duur
    wek()
  }
  const beeld = (nu: number) => {
    raf = 0
    const dt = Math.min(.05, (nu - vorige) / 1000 || .016); vorige = nu
    if (!rustig && (volgende -= dt * 1000) < 0) { volgende = 900 + Math.random() * 1500; lanceer(b * (.1 + Math.random() * .8), h * (.14 + Math.random() * .3), true) }
    c.clearRect(0, 0, b, h); c.globalCompositeOperation = 'lighter'
    pijlen = pijlen.filter((p) => {
      p.x += p.vx * dt; p.y += p.vy * dt
      if (p.y <= p.doel) { knal(p.x, p.y, p.kleur); if (!p.zacht) plof(); return false }
      c.globalAlpha = .9; c.strokeStyle = p.kleur; c.lineWidth = 4; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .05, p.y - p.vy * .05); c.stroke()
      return true
    })
    const rem = Math.exp(-2.1 * dt)
    vonken = vonken.filter((v) => {
      if ((v.leven += dt) >= v.duur) return false
      v.vx *= rem; v.vy = v.vy * rem + (rustig ? 0 : 60 * dt); v.x += v.vx * dt; v.y += v.vy * dt
      c.globalAlpha = Math.min(1, (1 - v.leven / v.duur) * 1.6); c.strokeStyle = v.kleur; c.lineWidth = v.dik
      c.beginPath(); c.moveTo(v.x, v.y); c.lineTo(v.x - v.vx * .06, v.y - v.vy * .06 + .01); c.stroke()
      return true
    })
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'
    if (!rustig || vonken.length) wek()
  }
  const wek = () => { raf ||= requestAnimationFrame(beeld) }
  const kijker = new ResizeObserver(maat)
  maat(); kijker.observe(doek); if (!rustig) wek()
  return { schiet: (x, y) => lanceer(x, y, false), stop: () => { cancelAnimationFrame(raf); raf = -1; kijker.disconnect() } }
}
