// Tekengereedschap in de stijl van de speelgoedkamers (docs/startscherm-kamer.md): elke vorm krijgt stof, licht van linksboven,
// een zachte schaduw op wat eronder ligt en een donkere omlijning. Draait in de browser (zie maak.cjs), niet in de app.
/* eslint-disable */
const LIJN = '#3B1811'
const hex = (k) => [1, 3, 5].map((i) => parseInt(k.slice(i, i + 2), 16))
const meng = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('') }
const donker = (k, t = 0.3) => meng(k, '#3A1030', t), helder = (k, t = 0.3) => meng(k, '#FFF3D0', t)
let zaad = 1
const toeval = () => { zaad = (zaad * 16807) % 2147483647; return (zaad - 1) / 2147483646 }
const cirkel = (x, y, r, ry = r) => `M${x - r} ${y}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0z`
const blok = (x, y, b, h, r = 4) => `M${x + r} ${y}h${b - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - b}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}z`

class Verf {
  constructor(b, h, schaal, stof) {
    this.b = b; this.h = h; this.s = schaal; this.stof = stof
    this.doek = Object.assign(document.createElement('canvas'), { width: b * schaal, height: h * schaal })
    this.c = this.doek.getContext('2d'); this.c.scale(schaal, schaal); this.c.lineJoin = this.c.lineCap = 'round'
  }
  laag() {
    const d = Object.assign(document.createElement('canvas'), { width: this.doek.width, height: this.doek.height }), c = d.getContext('2d')
    c.scale(this.s, this.s); c.lineJoin = c.lineCap = 'round'; return c
  }
  plak(c, op = 'source-over') { const m = this.c; m.save(); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = op; m.drawImage(c.canvas, 0, 0); m.restore() }
  pad(d, draai) {
    let p = new Path2D(d); const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', d)
    // draai: [graden, x, y] of een hele matrix
    const m = new DOMMatrix(); if (this.weg) m.translateSelf(-this.weg[0], -this.weg[1]); if (draai instanceof DOMMatrix) m.multiplySelf(draai); if (Array.isArray(draai)) m.translateSelf(draai[1], draai[2]).rotateSelf(draai[0]).translateSelf(-draai[1], -draai[2])
    const q = new Path2D(); q.addPath(p, m); p = q
    const lang = el.getTotalLength(), n = Math.max(12, Math.round(lang / 1.1)), rand = []
    for (let i = 0; i < n; i++) { const o = el.getPointAtLength((i / n) * lang), t = m.transformPoint(new DOMPoint(o.x, o.y)); rand.push([t.x, t.y]) }
    const xs = rand.map((r) => r[0]), ys = rand.map((r) => r[1])
    return { p, rand, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
  }
  /** Eén vorm. mat: vilt, wol (fijner vilt zonder herhaling), pluche, hout, glad, breisel. lijn = dikte van de omlijning (0 = geen), diep = hoe bol. */
  vorm(d, { kleur, mat = 'vilt', lijn = 3, diep = 1, draai, schaduw = 1, haar } = {}) {
    const { p, rand, x0, x1, y0, y1 } = this.pad(d, draai), m = this.c, bw = x1 - x0, bh = y1 - y0, g = Math.min(bw, bh)
    const pluche = mat === 'pluche'; haar ??= pluche ? 2.2 : 0
    if (schaduw) { const s = this.laag(); s.filter = `blur(${3.2 * this.s}px)`; s.fillStyle = '#2A0A14'; s.globalAlpha = 0.42 * schaduw; s.translate(1.4, 4); s.fill(p); this.plak(s, 'source-atop') }
    const naarBuiten = (i) => {
      const a = rand[(i + rand.length - 1) % rand.length], b = rand[(i + 1) % rand.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      let nx = (b[1] - a[1]) / l, ny = (a[0] - b[0]) / l
      const [x, y] = rand[i]; m.save(); m.setTransform(1, 0, 0, 1, 0, 0); if (m.isPointInPath(p, x + nx * 1.5, y + ny * 1.5)) { nx = -nx; ny = -ny } m.restore()
      return [x, y, nx, ny]
    }
    const haren = haar ? rand.map((_, i) => naarBuiten(i)) : []
    // Plukjes haar op de rand; de omlijning volgt precies dezelfde plukjes, maar dikker.
    const plukken = haren.map(([x, y, nx, ny]) => { const l = haar * (0.45 + toeval() * 0.85), s = (toeval() - 0.5) * 1.2; return [x - nx * 2, y - ny * 2, x + (nx - ny * s) * l, y + (ny + nx * s) * l + 0.4] })
    const haal = (c) => { c.beginPath(); for (const [a, b, e, f] of plukken) { c.moveTo(a, b); c.lineTo(e, f) } c.stroke() }
    if (lijn) {
      m.strokeStyle = LIJN; m.fillStyle = LIJN; m.lineWidth = lijn * 2; m.stroke(p)
      if (haar) { m.lineWidth = 1.5 + lijn * 1.5; haal(m) }
    }
    const c = this.laag(); c.fillStyle = kleur; c.fill(p)
    if (haar) { c.strokeStyle = donker(kleur, 0.12); c.lineWidth = 1.5; haal(c) }
    c.globalCompositeOperation = 'source-atop'
    // korte haartjes of draden, in de richting weg van het midden
    if (pluche) {
      const n = Math.min(9000, Math.round(bw * bh * 0.55)), mx = (x0 + x1) / 2, my = (y0 + y1) / 2
      for (let i = 0; i < n; i++) {
        const x = x0 + toeval() * bw, y = y0 + toeval() * bh, a = Math.atan2((y - my) / bh + 0.35, (x - mx) / bw) + (toeval() - 0.5) * 1.1, l = 1.6 + toeval() * 2.6, t = toeval()
        c.strokeStyle = t < 0.5 ? donker(kleur, 0.14 + t * 0.3) : helder(kleur, 0.1 + (t - 0.5) * 0.7); c.globalAlpha = 0.4; c.lineWidth = 0.35 + toeval() * 0.45
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l + 0.5); c.stroke()
      }
      c.globalAlpha = 1
    } else if (mat === 'wol') {
      // vilt van dichtbij: losse krulvezels in alle richtingen en zachte vlekken, dus nooit een patroon dat zich herhaalt
      for (let i = 0; i < 9; i++) { const x = x0 + toeval() * bw, y = y0 + toeval() * bh, r = g * (0.18 + toeval() * 0.3), q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, (i % 2 ? donker(kleur, 0.35) : helder(kleur, 0.4)) + '30'); q.addColorStop(1, kleur + '00'); c.fillStyle = q; c.fillRect(x - r, y - r, 2 * r, 2 * r) }
      const n = Math.min(16000, Math.round(bw * bh * 0.5))
      for (let i = 0; i < n; i++) {
        const x = x0 + toeval() * bw, y = y0 + toeval() * bh, a = toeval() * 6.283, l = 1.2 + toeval() * 3, k = (toeval() - 0.5) * 2.4, t = toeval()
        c.strokeStyle = t < 0.52 ? donker(kleur, 0.22 + t * 0.4) : helder(kleur, 0.15 + (t - 0.5) * 0.9); c.globalAlpha = 0.34; c.lineWidth = 0.3 + toeval() * 0.45
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 - Math.sin(a) * k, y + Math.sin(a) * l * 0.5 + Math.cos(a) * k, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke()
      }
      c.globalAlpha = 1
    } else {
      // de echte geschilderde stof, grijs gemaakt, over de kleur
      c.save(); c.globalCompositeOperation = 'source-atop'; const pat = c.createPattern(this.stof[mat] ?? this.stof.vilt, 'repeat'), k = { hout: 0.16, glad: 0.5 }[mat] ?? 0.26
      pat.setTransform(new DOMMatrix().translate(x0 - toeval() * 40, y0 - toeval() * 40).scale(k)); c.fillStyle = pat
      const t = this.laag(); t.fillStyle = pat; t.globalAlpha = { glad: 0.3, hout: 0.85 }[mat] ?? 0.75; t.fill(p)
      c.globalCompositeOperation = 'multiply'; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(t.canvas, 0, 0); c.restore()
      const w = this.laag(); w.fill(p); if (haar) { w.lineWidth = 1.5; w.stroke(p) } c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.drawImage(w.canvas, 0, 0); c.restore()
      c.globalCompositeOperation = 'source-atop'
    }
    // licht van linksboven, schaduw rechtsonder
    const l = c.createRadialGradient(x0 + bw * 0.34, y0 + bh * 0.26, 0, x0 + bw * 0.45, y0 + bh * 0.42, Math.max(bw, bh) * 0.78)
    l.addColorStop(0, `rgba(255,246,214,${0.42 * diep})`); l.addColorStop(0.42, 'rgba(255,240,205,0)'); l.addColorStop(1, `rgba(70,18,30,${0.42 * diep})`)
    c.fillStyle = l; c.fillRect(x0 - 9, y0 - 9, bw + 18, bh + 18)
    c.save(); c.filter = `blur(${Math.min(5, g * 0.09) * this.s}px)`; c.strokeStyle = `rgba(74,20,26,${0.42 * diep})`; c.lineWidth = Math.min(9, g * 0.17); c.translate(-0.6, -1.4); c.stroke(p); c.restore()
    c.save(); c.filter = `blur(${0.7 * this.s}px)`; c.strokeStyle = `rgba(255,243,208,${mat === 'glad' ? 0.75 : 0.34})`; c.lineWidth = Math.min(2.2, g * 0.07); c.translate(1.3, 1.9)
    c.beginPath(); c.stroke(p); c.restore()
    c.save(); c.filter = `blur(${0.6 * this.s}px)`; c.strokeStyle = `rgba(48,10,28,${0.5 * diep})`; c.lineWidth = Math.min(2.4, g * 0.08); c.stroke(p); c.restore()
    if (mat === 'glad') { c.save(); c.filter = `blur(${0.8 * this.s}px)`; c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(x0 + bw * 0.3, y0 + bh * 0.24, bw * 0.13, bh * 0.08, -0.6, 0, 7); c.fill(); c.restore() }
    this.plak(c); return this
  }
  /** Een geborduurde lijn; steek = [streep, tussen] of null voor doorlopend. */
  steek(d, { kleur = '#FFF0CF', dik = 1.7, steek = [4.2, 3], draai } = {}) {
    const { p } = this.pad(d, draai), c = this.c; c.save(); c.setLineDash(steek ?? [])
    c.strokeStyle = 'rgba(50,14,20,.55)'; c.lineWidth = dik + 0.9; c.translate(0.3, 0.8); c.stroke(p); c.translate(-0.3, -0.8)
    c.strokeStyle = kleur; c.lineWidth = dik; c.stroke(p); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = dik * 0.35; c.translate(-0.2, -0.3); c.stroke(p); c.restore(); return this
  }
  /** Een gewone verfstreep of vlek zonder omlijning. */
  streep(d, kleur, dik = 2, alfa = 1) { const { p } = this.pad(d), c = this.c; c.save(); c.globalAlpha = alfa; c.strokeStyle = kleur; c.lineWidth = dik; c.stroke(p); c.restore(); return this }
  knoop(x, y, r, kleur = '#F0B429') {
    this.vorm(cirkel(x, y, r), { kleur, mat: 'glad', lijn: 1.6 }); const c = this.c; c.save(); c.strokeStyle = donker(kleur, 0.4); c.lineWidth = r * 0.12; c.beginPath(); c.arc(x, y, r * 0.7, 0, 7); c.stroke()
    c.fillStyle = LIJN; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.beginPath(); c.arc(x + a * r * 0.24, y + b * r * 0.24, r * 0.12, 0, 7); c.fill() } c.restore(); return this
  }
}
