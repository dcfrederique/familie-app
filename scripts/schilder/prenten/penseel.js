// Tekengereedschap voor de prenten bij de verhalen: gouache met kleurpotlood, zachte donkere omlijning en warm licht van linksboven.
// Een prent is 400 x 250 eenheden. Draait in de browser (zie maak.cjs), niet in de app.
/* eslint-disable */
const BR = 400, HO = 250
const hex = (k) => [1, 3, 5].map((i) => parseInt(k.slice(i, i + 2), 16))
const meng = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('') }
const donker = (k, t = 0.3) => meng(k, '#2E1430', t), licht = (k, t = 0.3) => meng(k, '#FFF1CC', t)
let zaad = 1
const tv = (a = 0, b = 1) => { zaad = (zaad * 16807) % 2147483647; return a + (b - a) * (zaad - 1) / 2147483646 }
const R1 = (v) => Math.round(v * 100) / 100
const rond = (x, y, r, ry = r) => `M${R1(x - r)} ${R1(y)}a${R1(r)} ${R1(ry)} 0 1 1 ${R1(2 * r)} 0a${R1(r)} ${R1(ry)} 0 1 1 ${R1(-2 * r)} 0z`
const vak = (x, y, b, h, r = 0) => r ? `M${x + r} ${y}h${b - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - b}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}z` : `M${x} ${y}h${b}v${h}h${-b}z`
const veel = (...p) => `M${p.map((q) => q.map(R1).join(' ')).join('L')}z`
/** Vloeiende gesloten vorm door punten. */
function bol(p, dicht = true) {
  const n = p.length, g = (i) => dicht ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; let d = `M${R1(p[0][0])} ${R1(p[0][1])}`
  for (let i = 0; i < (dicht ? n : n - 1); i++) { const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; d += `C${R1(b[0] + (c[0] - a[0]) / 6)} ${R1(b[1] + (c[1] - a[1]) / 6)} ${R1(c[0] - (e[0] - b[0]) / 6)} ${R1(c[1] - (e[1] - b[1]) / 6)} ${R1(c[0])} ${R1(c[1])}` }
  return d + (dicht ? 'z' : '')
}
/** Een buis langs punten met een breedte per punt; breedte 0 op het einde geeft een punt (haarlok). */
function buis(p, w, plat) {
  const q = [], n = p.length, g = (i) => p[Math.max(0, Math.min(n - 1, i))]
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 6; k++) {
    const t = k / 6, [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)], f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t * t)
    q.push([f(0), f(1), w[i] + (w[i + 1] - w[i]) * t])
  }
  q.push([...p[n - 1], w[n - 1]]); const l = [], r = []
  for (let i = 0; i < q.length; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], s = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (a[1] - b[1]) / s, ny = (b[0] - a[0]) / s, v = q[i][2] / 2; l.push([q[i][0] + nx * v, q[i][1] + ny * v]); r.push([q[i][0] - nx * v, q[i][1] - ny * v]) }
  const rr = r.reverse(), e0 = w[0] / 2, e1 = w[n - 1] / 2, s = (x) => x.map((v) => v.map(R1).join(' ')).join('L')
  return `M${s(l)}${e1 > 0.05 && !plat ? `A${R1(e1)} ${R1(e1)} 0 0 0 ${rr[0].map(R1).join(' ')}` : ''}L${s(rr)}${e0 > 0.05 && !plat ? `A${R1(e0)} ${R1(e0)} 0 0 0 ${l[0].map(R1).join(' ')}` : ''}z`
}

class Penseel {
  constructor(s) {
    this.s = s; this.doek = Object.assign(document.createElement('canvas'), { width: BR * s, height: HO * s }); this.c = this.doek.getContext('2d', { willReadFrequently: true }); this.c.scale(s, s); this.c.lineCap = this.c.lineJoin = 'round'
    // Kladblokken in vier maten: een grote kladcanvas kopiëren voor een klein vormpje is traag
    this.kladden = [90, 220, 560, 0].map((m) => { const d = Object.assign(document.createElement('canvas'), { width: m || BR * s + 200, height: m || HO * s + 200 }); return [d, d.getContext('2d', { willReadFrequently: true })] })
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'path'); const b = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); b.appendChild(this.svg); document.body.appendChild(b)
    this.kas = new Map(); if (!Penseel.tex) Penseel.tex = Penseel.maakTex()
  }
  static maakTex() {
    const N = 512, maak = (n, hoek, kleur, a, l, w) => {
      const d = Object.assign(document.createElement('canvas'), { width: N, height: N }), c = d.getContext('2d'); c.lineCap = 'round'; c.strokeStyle = kleur
      for (let i = 0; i < n; i++) { const x = tv(0, N), y = tv(0, N), h = hoek + tv(-0.35, 0.35), L = tv(l * 0.4, l), dx = Math.cos(h) * L, dy = Math.sin(h) * L, k = tv(-3, 3); c.globalAlpha = tv(a * 0.3, a); c.lineWidth = tv(w * 0.4, w); for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { if (x + ox < -40 || x + ox > N + 40 || y + oy < -40 || y + oy > N + 40) continue; c.beginPath(); c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + dx / 2 - dy * 0.05 * k, y + oy + dy / 2 + dx * 0.05 * k, x + ox + dx, y + oy + dy); c.stroke() } }
      return d
    }
    const wol = (kleur, a, ver) => { const d = Object.assign(document.createElement('canvas'), { width: 48, height: 40 }), c = d.getContext('2d'); c.strokeStyle = kleur; c.globalAlpha = a; c.lineWidth = 2.2; c.lineCap = 'round'; for (let x = -12; x < 60; x += 12) for (let y = -8; y < 48; y += 8) { c.beginPath(); c.moveTo(x + 1, y + ver); c.lineTo(x + 6, y + 6 + ver); c.lineTo(x + 11, y + ver); c.stroke() } return d }
    return { donker: maak(5200, -0.9, '#35152E', 0.2, 26, 2), licht: maak(5200, -0.9, '#FFF3D2', 0.3, 26, 2), kruis: maak(2600, 0.5, '#FFF3D2', 0.16, 20, 2), plat: maak(4200, 0.05, '#35152E', 0.2, 60, 2), platl: maak(4200, 0.05, '#FFF0CC', 0.24, 60, 2), wold: wol('#2E1430', 0.3, 2), woll: wol('#FFF3D2', 0.3, 0) }
  }
  info(d) { let i = this.kas.get(d); if (!i) { this.svg.setAttribute('d', d); const b = this.svg.getBBox(); i = { p: new Path2D(d), x: b.x, y: b.y, w: b.width, h: b.height }; this.kas.set(d, i) } return i }
  /** Alles binnen f verplaatst, geschaald en gedraaid (graden). */
  op(x, y, s, f, hoek = 0, sx = 1) { const c = this.c; c.save(); c.translate(x, y); c.rotate(hoek * Math.PI / 180); c.scale(s * sx, s); f(); c.restore(); return this }
  /** Eén geschilderde vorm. lijn = dikte op de prent, diep = hoe bol, tex = potlood | hout | wol | glad | geen, haar = lengte van vachtharen. */
  v(d, kleur, { lijn = 0.9, diep = 1, tex = 'potlood', haar = 0, alfa = 1, rand, knip } = {}) {
    const i = this.info(d); if (!(i.w + i.h)) return this
    const c = this.c, m = c.getTransform(), sc = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1, S = this.s, pad = 6 * S + haar * sc * 2
    const hk = [[i.x, i.y], [i.x + i.w, i.y], [i.x, i.y + i.h], [i.x + i.w, i.y + i.h]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f])
    const X0 = Math.max(-60, Math.floor(Math.min(...hk.map((h) => h[0])) - pad)), Y0 = Math.max(-60, Math.floor(Math.min(...hk.map((h) => h[1])) - pad)), X1 = Math.min(BR * S + 60, Math.ceil(Math.max(...hk.map((h) => h[0])) + pad)), Y1 = Math.min(HO * S + 60, Math.ceil(Math.max(...hk.map((h) => h[1])) + pad)), W = X1 - X0, H = Y1 - Y0
    if (W <= 0 || H <= 0) return this
    const [klad, k] = this.kladden.find(([d]) => W + 2 <= d.width && H + 2 <= d.height) ?? this.kladden[3]; k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1; k.filter = 'none'; k.clearRect(0, 0, W + 2, H + 2)
    const T = () => k.setTransform(m.a, m.b, m.c, m.d, m.e - X0, m.f - Y0), g = Math.min(i.w, i.h); T(); k.lineCap = k.lineJoin = 'round'
    const L = lijn * S / sc, rk = rand ?? donker(kleur, 0.62)
    let haren
    if (haar) {
      haren = [] // per deelvorm: getPointAtLength wordt traag op lange samengestelde vormen
      for (const deel of d.split(/(?=M)/)) {
        this.svg.setAttribute('d', deel); const len = this.svg.getTotalLength(), n = Math.round(len / Math.max(0.5, 1.5 * S / sc / 2)), pt = Array.from({ length: n + 1 }, (_, j) => this.svg.getPointAtLength(j / n * len))
        for (let j = 0; j < n; j++) { const a = pt[j], b = pt[j + 1]; let nx = b.y - a.y, ny = a.x - b.x; const q = Math.hypot(nx, ny); if (!q) continue; nx /= q; ny /= q; const h = haar * tv(0.35, 1.15); const sg = this.buiten ?? 1; haren.push([a.x - nx * sg * 0.8, a.y - ny * sg * 0.8, a.x + nx * sg * h + tv(-0.5, 0.5) * haar, a.y + ny * sg * h + haar * 0.35]) }
      }
    }
    const haal = () => { k.beginPath(); for (const h of haren) { k.moveTo(h[0], h[1]); k.lineTo(h[2], h[3]) } k.stroke() }
    if (L) { k.strokeStyle = rk; k.lineWidth = L * 2; k.stroke(i.p); if (haar) { k.lineWidth = L * 1.3 + 0.9 * S / sc; haal() } }
    k.fillStyle = kleur; k.fill(i.p); if (haar) { k.strokeStyle = kleur; k.lineWidth = 0.95 * S / sc; haal() }
    k.globalCompositeOperation = 'source-atop'
    if (diep) {
      const l = k.createLinearGradient(i.x, i.y, i.x + i.w * 0.55, i.y + i.h); l.addColorStop(0, `rgba(255,238,190,${0.3 * diep})`); l.addColorStop(0.45, 'rgba(255,238,190,0)'); l.addColorStop(1, `rgba(58,18,56,${0.3 * diep})`); k.fillStyle = l; k.fillRect(i.x - 20, i.y - 20, i.w + 40, i.h + 40)
      const bl = Math.min(7 * S, g * sc * 0.1); if (bl > 0.4) { k.filter = `blur(${bl}px)`; k.strokeStyle = donker(kleur, 0.55); k.globalAlpha = 0.5 * diep; k.lineWidth = Math.min(g * 0.2, 16 * S / sc); k.save(); k.translate(-g * 0.03, -g * 0.05); k.stroke(i.p); k.restore(); k.strokeStyle = '#FFF0C4'; k.globalAlpha = 0.28 * diep; k.lineWidth = Math.min(g * 0.1, 6 * S / sc); k.save(); k.translate(g * 0.07, g * 0.09); k.stroke(i.p); k.restore(); k.filter = 'none'; k.globalAlpha = 1 }
    }
    k.setTransform(1, 0, 0, 1, 0, 0)
    const t = Penseel.tex, strijk = (n, a, sch = 1) => { const q = k.createPattern(t[n], 'repeat'); q.setTransform(new DOMMatrix().translate(-tv(0, 400), -tv(0, 400)).scale(sch * S / 2)); k.globalAlpha = a; k.fillStyle = q; k.fillRect(0, 0, W, H); k.globalAlpha = 1 }
    if (tex === 'potlood') { strijk('donker', 0.5); strijk('licht', 0.26); strijk('kruis', 0.4) }
    if (tex === 'zacht') { strijk('donker', 0.16); strijk('licht', 0.2) }
    if (tex === 'hout') { strijk('plat', 0.55); strijk('platl', 0.3) }
    if (tex === 'wol') { const u = sc / S * 0.5; strijk('wold', 0.6, Math.max(0.35, Math.min(0.8, u))); strijk('woll', 0.5, Math.max(0.35, Math.min(0.8, u))); strijk('donker', 0.3) }
    if (tex === 'glad') { strijk('licht', 0.2) }
    if (haar) { T(); k.lineWidth = 0.5 * S / sc; const n = Math.min(2500, Math.round(i.w * i.h * (sc / S) ** 2 / 2.2)), mx = i.x + i.w / 2, my = i.y + i.h * 0.3; k.globalAlpha = 0.34; const groep = Array.from({ length: 8 }, () => new Path2D()); for (let j = 0; j < n; j++) { const x = i.x + tv() * i.w, y = i.y + tv() * i.h, a = Math.atan2((y - my) + i.h * 0.25, (x - mx) * 0.8) + tv(-0.6, 0.6), q = haar * tv(0.5, 1.3), g = groep[j % 8]; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) } groep.forEach((g, j) => { k.strokeStyle = j % 2 ? donker(kleur, 0.35) : licht(kleur, 0.55); k.stroke(g) }); k.globalAlpha = 1 }
    c.save(); if (knip) c.clip(this.info(knip).p); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = alfa; c.drawImage(klad, 0, 0, W, H, X0, Y0, W, H); c.restore(); return this
  }
  /** Een potloodlijn, dikte in maten van de prent. */
  l(d, kleur, dik = 1, { alfa = 1, streep } = {}) { const c = this.c, m = c.getTransform(), sc = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); c.save(); c.globalAlpha = alfa; c.strokeStyle = kleur; c.lineWidth = dik * this.s / sc; if (streep) c.setLineDash(streep); c.stroke(new Path2D(d)); c.restore(); return this }
  vul(d, kleur, alfa = 1) { const c = this.c; c.save(); c.globalAlpha = alfa; c.fillStyle = kleur; c.fill(new Path2D(d)); c.restore(); return this }
  /** Zachte vlek (schaduw op de grond, blos, gloed). */
  vlek(x, y, rx, ry, kleur, alfa = 0.35, op = 'source-over') { const c = this.c; c.save(); c.translate(x, y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, kleur); g.addColorStop(0.4, kleur + 'B0'); g.addColorStop(1, kleur + '00'); c.globalAlpha = alfa; c.globalCompositeOperation = op; c.fillStyle = g; c.fillRect(-rx, -rx, 2 * rx, 2 * rx); c.restore(); return this }
  verloop(y0, y1, kleuren) { const c = this.c, g = c.createLinearGradient(0, y0, 0, y1); kleuren.forEach((k, i) => g.addColorStop(i / (kleuren.length - 1), k)); c.fillStyle = g; c.fillRect(0, y0, BR, y1 - y0); return this }
  /** Losse potloodstreken over het hele beeld of een vak. */
  strijk(n, a, x = 0, y = 0, b = BR, h = HO) { const c = this.c, q = c.createPattern(Penseel.tex[n], 'repeat'); q.setTransform(new DOMMatrix().translate(tv(0, 300), tv(0, 300)).scale(0.5)); c.save(); c.globalAlpha = a; c.fillStyle = q; c.fillRect(x, y, b, h); c.restore(); return this }
  /** Nacht of avond: een donkere waas met lichtkringen [x, y, straal, kleur]. */
  nacht(lichten = [], kleur = '#1B1F4E', alfa = 0.46) {
    const S = this.s, d = Object.assign(document.createElement('canvas'), { width: BR * S, height: HO * S }), k = d.getContext('2d'); k.fillStyle = kleur; k.fillRect(0, 0, d.width, d.height); k.globalCompositeOperation = 'destination-out'
    for (const [x, y, r] of lichten) { const g = k.createRadialGradient(x * S, y * S, 0, x * S, y * S, r * S); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(0.45, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = g; k.fillRect(0, 0, d.width, d.height) }
    const c = this.c; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.globalAlpha = alfa; c.drawImage(d, 0, 0); c.restore()
    for (const [x, y, r, kl] of lichten) { this.vlek(x, y, r, r, kl ?? '#FFB84D', 0.12, 'screen'); this.vlek(x, y, r * 0.3, r * 0.3, kl ?? '#FFD98A', 0.16, 'screen') } return this
  }
  af() { const c = this.c, g = c.createRadialGradient(200, 115, 130, 200, 125, 260); g.addColorStop(0, 'rgba(60,25,40,0)'); g.addColorStop(1, 'rgba(60,25,40,.3)'); c.fillStyle = g; c.fillRect(0, 0, BR, HO); this.strijk('kruis', 0.16); this.strijk('donker', 0.1); return this }
}
