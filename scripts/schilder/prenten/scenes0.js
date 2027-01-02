// Hulpjes voor de scènes. A = staand figuur, T = figuur achter een tafel (teken de tafel erna), H = voorwerp in de hand.
/* eslint-disable */
const H = (f, ...a) => (p, x, y) => f(p, x, y, ...a)
const A = (p, n, x, o = {}) => PIN[n] ? pinguin(p, n, { x, y: 236, s: 1.45, ...o }) : n === 'mo' ? muis(p, { x, y: 236, s: 1.5, ...o }) : mens(p, n, { x, y: WIE[n].groot ? 243 : 238, s: n === 'bakker' || n === 'sint' ? 1.3 : WIE[n].groot ? 1.45 : 1.7, ...o })
const T = (p, n, x, o = {}) => PIN[n] ? pinguin(p, n, { x, y: n === 'pip' ? 226 : 248, s: 1.55, grond: 0, ...o }) : n === 'mo' ? muis(p, { x, y: 222, s: 1.65, grond: 0, ...o }) : mens(p, n, { x, y: WIE[n].groot ? 284 : 249, s: WIE[n].groot ? 1.55 : 1.9, half: 1, grond: 0, ...o })
const B = { kl: 'buiten' }, M = { kl: 'buiten', muts: 'muts' }, LA = { mond: 'lach' }, BL = { mond: 'lach', oog: 'blij' }
// Extra lange sjaal als los lint, met franjes
const lint = (p, pts, kl = GEEL, d = 11) => { const [x, y] = pts[pts.length - 1]; for (const q of [-4, -1, 2, 5]) p.l(`M${x + q} ${y}l${q * 0.2} 7`, donker(kl, 0.15), 1.6); p.v(buis(pts, pts.map(() => d), 1), kl, { tex: 'wol' }) }
// Glazen potlantaarn
const potlicht = (p, x, y, s = 1, kl = ROOD, aan = 1, hoek = 0) => p.op(x, y, 1, () => lantaarn(p, 0, 0, s, kl, aan), hoek)
const fiets = (p, x, y, s = 1, kl = '#3F6FB0') => p.op(x, y, s, () => { for (const q of [-26, 26]) { p.l(rond(q, -17, 17), '#2E2A33', 3.4); p.l(rond(q, -17, 15), '#C9C4BC', 1); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6; p.l(`M${q - Math.cos(a) * 15} ${-17 - Math.sin(a) * 15}L${q + Math.cos(a) * 15} ${-17 + Math.sin(a) * 15}`, '#8A8690', 0.6) } } p.l('M-26 -17L-10 -44H16L0 -17zM0 -17L-12 -50M26 -17L15 -54', kl, 4); p.l('M9 -56h12', '#33303A', 4); p.v(vak(-21, -55, 17, 5, 2), '#5A3A28') })
const kinderwagen = (p, x, y, s = 1, kl = '#7E55A0') => p.op(x, y, s, () => { p.l('M-22 -16L18 -40M18 -16L-16 -40M20 -44Q34 -52 36 -66', '#6B6570', 3); p.v('M-28 -44H26Q24 -22 2 -22Q-24 -22 -28 -44z', kl); p.v('M-28 -44Q-30 -72 0 -72L2 -44z', licht(kl, 0.2)); p.v(rond(10, -49, 8), '#F0C19C', { lijn: 0.7 }); p.v('M2 -50Q3 -60 11 -59Q19 -58 18 -50z', GEEL, { tex: 'wol', lijn: 0.7 }); p.vul(rond(8, -48, 0.9) + rond(13, -48, 0.9), '#2A1518'); for (const q of [-18, 16]) { p.v(rond(q, -9, 9), '#33303A'); p.v(rond(q, -9, 5), '#D9D2C4', { lijn: 0.5 }) } })
// Glijdend lichtvlak van een raam of lamp
const gloed = (p, x, y, r, a = 0.35, kl = '#FFC860') => p.vlek(x, y, r, r, kl, a)
// Stoffen konijntje, knuffel van Pip
const stofkonijn = (p, x, y, s = 1, kl = '#E7B8C4') => p.op(x, y, s, () => { for (const q of [-1, 1]) { p.v(buis([[q * 3, -20], [q * 7, -30], [q * 9, -37]], [5, 6, 4]), kl); p.v(rond(q * 5, -2, 5, 3.6), kl) } p.v(rond(0, -8, 8, 9), kl); p.v(rond(0, -19, 7.6, 7), kl); p.vul(rond(-2.6, -20, 1.1) + rond(2.6, -20, 1.1), '#2A1518'); p.l('M-1.6 -17l1.6 1.4l1.6 -1.4', '#8E4A58', 0.9); strikje(p, 0, -12, 0.55, BLAUW) })
const vel = (p, x, y, b, h, kl, hoek = 0) => p.op(x, y, 1, () => p.v(bol([[-b, 0], [-b * 0.5, -h], [b * 0.1, -h * 0.5], [b * 0.7, -h], [b, -h * 0.1], [b * 0.4, h * 0.5], [-b * 0.4, h * 0.4]]), kl), hoek)
const KL4 = [ROOD, BLAUW, GROEN, GEEL]
const getal = (p, x, y, t, r = 12, kl = '#4A2A18') => { const c = p.c; c.save(); c.font = `bold ${r}px "Trebuchet MS", "DejaVu Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = kl; c.fillText(t, x, y); c.restore() }
const noot = (p, x, y, s = 1, kl = '#7E55A0') => p.op(x, y, s, () => { p.l('M4 0V-16q6 3 7 8', kl, 2); p.v(rond(0, 0, 4.6, 3.6), kl, { lijn: 0.5 }) })
