// Treinrennen: het tekenwerk op een canvas. Het figuurtje en Krokoniet tekent Springland; hier komen het
// landschap dat voorbijschuift, de trein, de bordjes en het grote bord bij.
import { treinKleuren, treinPrenten } from '../../data/treinrennen.ts'
import type { BlokPop } from '../springland/blokpop.ts'
import { klem } from '../springland/motor.ts'
import { minderDan, startScherpte } from '../springland/opwarmen.ts'
import { maakTekenaar } from '../springland/tekenen.ts'
import type { TreinBeelden } from './beelden.ts'
import { DAK, type Rit, type Wagon } from './rit.ts'
import type { Teken } from './vragen.ts'

export type Landschap = 'weide' | 'wolken' | 'werkplaats'
const LANDSCHAP: Record<Landschap, { ver: 'wereld' | 'wolken' | 'werkplaats'; midden?: 'bomen' | 'potloden'; voet: number; waas: string; heuvel: string; grond?: 'grond' | 'tafel'; maten: [top: number, kap: number, hout: number, houtHoog: number]; planten: string[] }> = {
  weide: { ver: 'wereld', midden: 'bomen', voet: .9, waas: 'rgba(176,214,214,.3)', heuvel: '#5f9d8f', grond: 'grond', maten: [292, 134, 432, 144], planten: ['struik', 'bloem', 'gras', 'bloemen', 'paddenstoel', 'gras'] },
  wolken: { ver: 'wolken', voet: .9, waas: '', heuvel: '', maten: [0, 0, 0, 0], planten: [] },
  werkplaats: { ver: 'werkplaats', midden: 'potloden', voet: .92, waas: 'rgba(46,28,92,.42)', heuvel: '#3a2560', grond: 'tafel', maten: [288, 92, 390, 186], planten: ['klos', 'bol', 'pot', 'lijm'] },
}
const PLANT_BREED: Record<string, number> = { struik: 86, bloem: 44, gras: 44, bloemen: 62, paddenstoel: 64, klos: 40, bol: 50, pot: 46, lijm: 34 }
/** Kleuren van het vilt op de daken; bij kleurvragen krijgt de wagon de kleur van zijn antwoord. */
const VILT = ['#2B9C93', '#DE3B34', '#E9A227', '#5B8C3A', '#7F58B5']
/** De bovenkant van de rails en hoeveel het bord van zijn breedte hoog is. */
const RAIL = DAK + 134
const LETTER = '"Baloo 2", Fredoka, sans-serif'

export function maakTreinTekenaar(doek: HTMLCanvasElement, rit: Rit, beeld: TreinBeelden, land: Landschap, pop?: BlokPop) {
  const { M, wagons, kroko } = rit, S0 = rit.rit, { cam, zicht, scherm, klok, h } = M
  const tek = maakTekenaar(doek, M, beeld, pop), c = tek.ctx, L = LANDSCHAP[land]
  let dpr = 1, S = 1, scherpte = startScherpte()
  const nieuw = (b: number, hh: number, f: (x: CanvasRenderingContext2D) => void) => { const d = document.createElement('canvas'); d.width = Math.ceil(b); d.height = Math.ceil(hh); f(d.getContext('2d')!); return d }

  // ---------- Een keer klaarzetten ----------
  const midden = L.midden && nieuw(beeld[L.midden].width, beeld[L.midden].height, (x) => { x.drawImage(beeld[L.midden!], 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = L.waas; x.fillRect(0, 0, x.canvas.width, x.canvas.height) })
  /** De vilten rand van de grond uit Springland, in de kleur van elk dak. */
  const vilt = new Map<string, HTMLCanvasElement>()
  const licht = (kleur: string) => parseInt(kleur.slice(1, 3), 16) > 225 && parseInt(kleur.slice(3, 5), 16) > 120
  function dakVilt(kleur: string) {
    let d = vilt.get(kleur)
    if (!d) {
      const b = beeld.grond.width, hh = 146
      vilt.set(kleur, d = nieuw(b, hh, (x) => {
        x.filter = `saturate(0) brightness(${licht(kleur) ? 2.3 : 1.45})`; x.drawImage(beeld.grond, 0, 286, b, hh, 0, 0, b, hh); x.filter = 'none'
        x.globalCompositeOperation = 'multiply'; x.fillStyle = kleur; x.fillRect(0, 0, b, hh)
        x.globalCompositeOperation = 'soft-light'; x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, 0, b, hh)
        x.globalCompositeOperation = 'destination-in'; x.drawImage(beeld.grond, 0, 286, b, hh, 0, 0, b, hh)
      }))
    }
    return d
  }
  const grijs = nieuw(beeld.knoppen.width, beeld.knoppen.height, (x) => { x.filter = 'saturate(.25) brightness(.82)'; x.drawImage(beeld.knoppen, 0, 0) })

  function prent(naam: string, x: number, y: number, breed: number, hoog?: number, ax = .5, ay = .5, blad?: CanvasImageSource) {
    const [b, sx, sy, sw, sh] = treinPrenten[naam], hh = hoog ?? breed * sh / sw
    c.drawImage(blad ?? beeld[b], sx, sy, sw, sh, x - breed * ax, y - hh * ay, breed, hh)
  }
  /** Past een prentje in een vak. */
  function pas(naam: string, x: number, y: number, b: number, hh: number) { const [, , , sw, sh] = treinPrenten[naam], k = Math.min(b / sw, hh / sh); prent(naam, x, y, sw * k, sh * k) }
  function tekst(t: string, x: number, y: number, hoog: number, maxBreed: number, kleur: string, rand?: string) {
    c.font = `800 ${hoog}px ${LETTER}`; const w = c.measureText(t).width; if (w > maxBreed) hoog *= maxBreed / w
    c.font = `800 ${hoog}px ${LETTER}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'
    if (rand) { c.strokeStyle = rand; c.lineWidth = hoog * .2; c.strokeText(t, x, y + hoog * .06) }
    c.fillStyle = kleur; c.fillText(t, x, y + hoog * .06); c.textAlign = 'left'
  }
  /** Een vilten knoop in een kleur. */
  function knoop(x: number, y: number, r: number, kleur: string) {
    c.fillStyle = 'rgba(60,25,20,.35)'; c.beginPath(); c.arc(x, y + r * .1, r * 1.04, 0, 7); c.fill()
    c.fillStyle = kleur; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(50,16,30,.75)'; c.lineWidth = r * .1; c.stroke()
    c.setLineDash([r * .2, r * .15]); c.strokeStyle = 'rgba(255,250,235,.85)'; c.lineWidth = r * .07; c.beginPath(); c.arc(x, y, r * .78, 0, 7); c.stroke(); c.setLineDash([])
    c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(x - r * .25, y - r * .35, r * .42, r * .24, -.5, 0, 7); c.fill()
  }
  /** Zoveel dezelfde prentjes, zoals op een dobbelsteen. */
  const DOBBEL: [number, number][][] = [[], [[0, 0]], [[-1, 0], [1, 0]], [[-1, .5], [0, -.5], [1, .5]], [[-1, -.5], [1, -.5], [-1, .5], [1, .5]], [[-1, -.5], [1, -.5], [0, 0], [-1, .5], [1, .5]], [[-1, -.5], [0, -.5], [1, -.5], [-1, .5], [0, .5], [1, .5]]]
  function aantal(naam: string, n: number, x: number, y: number, b: number, hh: number) { const m = Math.min(b / 3.1, hh / (n < 3 ? 1.1 : 2.05)); for (const [dx, dy] of DOBBEL[n]) pas(naam, x + dx * m * 1.02, y + dy * m * 1.02, m, m) }
  function inhoud(t: Teken, x: number, y: number, b: number, hh: number, kleur: string) {
    if (t.aantal) aantal(t.prent!, t.aantal, x, y, b, hh)
    else if (t.kleur) knoop(x, y, Math.min(b, hh) * .5, treinKleuren[t.kleur].verf)
    else if (t.tekst) tekst(t.tekst, x, y, hh, b, kleur)
  }

  // ---------- Landschap ----------
  function achtergrond() {
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    const w = scherm.w, hh = scherm.h, v = beeld[L.ver], k = Math.max(hh * 1.02 / v.height, w * .72 / v.width), bw = v.width * k, off = (S0.afstand * .035 * S) % (bw * 2)
    // om en om gespiegeld loopt de prent eindeloos door
    for (let x = -off, i = 0; x < w; x += bw, i++) { if (x + bw < 0) continue; c.save(); c.translate(i % 2 ? x + bw : x, hh - v.height * k); c.scale(i % 2 ? -1 : 1, 1); c.drawImage(v, 0, 0, bw + 1, v.height * k); c.restore() }
    if (!midden) return
    const ks = S * .44, mb = midden.width * ks, mh = midden.height * ks, f = .34, m0 = (S0.afstand * f * S) % mb, voet = (RAIL - 8 - cam.y) * S
    for (let x = -m0; x < w; x += mb) c.drawImage(midden, x, voet - mh * L.voet, mb, mh)
    const golf = (x: number) => Math.sin((x + S0.afstand * f * S) / (80 * S)) * (land === 'weide' ? 6 * S : 0)
    c.fillStyle = L.heuvel; c.beginPath(); c.moveTo(0, hh); for (let x = 0; x <= w + 20; x += 20) c.lineTo(x, voet - 9 * S + golf(x)); c.lineTo(w + 20, hh); c.fill()
    c.strokeStyle = 'rgba(255,244,214,.55)'; c.lineWidth = 1.6 * S; c.setLineDash([7 * S, 5 * S]); c.lineDashOffset = S0.afstand * f * S; c.beginPath(); for (let x = 0; x <= w + 20; x += 20) c.lineTo(x, voet - 1 * S + golf(x)); c.stroke(); c.setLineDash([])
  }
  const hash = (n: number) => { n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296 }
  /** Alles wat vast op de grond staat, schuift met de vaart van de trein naar links: plek p op de weg. */
  const weg = (p: number) => p - S0.afstand
  function langsDeWeg(stap: number, van: number, teken: (x: number, n: number) => void) {
    const n0 = Math.floor((cam.x + S0.afstand - 200) / stap), n1 = Math.ceil((cam.x + S0.afstand + zicht.w + 200) / stap)
    for (let n = n0; n <= n1; n++) teken(weg(n * stap) + van, n)
  }
  function grond() {
    const x1 = cam.x + zicht.w, onder = cam.y + zicht.h
    if (L.grond) {
      const im = beeld[L.grond], k = .3, P = im.width * k, [top, kap, hout, hoog] = L.maten, y = RAIL + 20, x0 = cam.x - ((cam.x + S0.afstand) % P)
      for (let x = x0; x < x1; x += P) {
        for (let q = y + kap * k - 8; q < onder; q += hoog * k) c.drawImage(im, 0, hout, im.width, hoog, x, q, P + .5, hoog * k + .5)
        c.drawImage(im, 0, top - 4, im.width, kap + 14, x, y - 6, P + .5, (kap + 14) * k)
      }
      const d = c.createLinearGradient(0, y + 30, 0, onder); d.addColorStop(0, 'rgba(52,20,44,0)'); d.addColorStop(1, 'rgba(52,20,44,.55)'); c.fillStyle = d; c.fillRect(cam.x, y + 30, zicht.w, onder - y)
    } else {
      // in de wolken: een spoorbrug op watten
      langsDeWeg(330, 0, (x) => { c.fillStyle = '#8a4b2c'; c.strokeStyle = '#4a2418'; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 13, RAIL + 20, 26, onder - RAIL, 4); c.fill(); c.stroke() })
    }
    const [, , , rb, rh] = treinPrenten.rail, k = .42, P = rb * k, x0 = cam.x - ((cam.x + S0.afstand) % P)
    for (let x = x0; x < x1; x += P) prent('rail', x, RAIL - 12, P + .5, rh * k, 0, 0)
  }
  function voorgrond() {
    if (!L.grond) { c.globalAlpha = .95; langsDeWeg(210, 0, (x, n) => { const w = 260 + hash(n) * 120; prent('stoom', x + hash(n + 9) * 60, RAIL + 92 + hash(n + 4) * 24, w) }); c.globalAlpha = 1; return }
    langsDeWeg(190, 0, (x, n) => { const p = L.planten[Math.floor(hash(n * 7 + 3) * L.planten.length)]; if (hash(n) < .72) tek.ding(p, x + hash(n + 5) * 90, RAIL + 66 + hash(n + 2) * 14, PLANT_BREED[p] * (.85 + hash(n + 8) * .3), -Math.min(.3, S0.snel / 2600)) })
  }
  const vaart = () => klem((S0.snel - 380) / 420, 0, 1)
  function strepen() {                      // bij veel vaart flitst de lucht voorbij
    const a = vaart(); if (a <= 0) return
    c.strokeStyle = '#fff'; c.lineCap = 'round'
    for (let i = 0; i < 16; i++) {
      const u = (hash(i) + klok.t * (.9 + hash(i + 40) * .8)) % 1, y = cam.y + (.12 + hash(i + 20) * .62) * zicht.h, x = cam.x + zicht.w * (1.2 - u * 1.4)
      c.globalAlpha = a * .4 * Math.sin(u * Math.PI); c.lineWidth = 2 + hash(i + 3) * 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 90 + a * 130, y); c.stroke()
    }
    c.globalAlpha = 1; c.lineCap = 'butt'
  }

  // ---------- De trein ----------
  const inBeeld = (x: number, b: number) => x + b > cam.x - 80 && x < cam.x + zicht.w + 80
  function wiel(x: number, d: number) { c.save(); c.translate(x, RAIL - d / 2); c.rotate(S0.afstand / (d / 2) % (Math.PI * 2)); prent('wiel', 0, 0, d); c.restore() }
  /** De bak van een wagon: de uiteinden blijven zoals ze geschilderd zijn, het midden rekt mee. */
  function bak(x: number, y: number, b: number) {
    const [, sx, sy, , sh] = treinPrenten.wagon, k = .27 / .625, van = 113 * .625, eind = 262 * .625, kap = eind - van, rechts = 772 * .625, m = rechts - eind, hh = sh * k
    c.drawImage(beeld.trein, sx + van, sy, kap, sh, x, y, kap * k, hh)
    c.drawImage(beeld.trein, sx + eind, sy, Math.min(m, b / k - 2 * kap), sh, x + kap * k - .5, y, b - 2 * kap * k + 1, hh)
    c.drawImage(beeld.trein, sx + rechts, sy, kap, sh, x + b - kap * k, y, kap * k, hh)
  }
  function dak(x: number, y: number, b: number, kleur: string) {
    const d = dakVilt(kleur), k = .25, P = d.width * k
    c.save(); c.beginPath(); c.roundRect(x, y - 4, b, 38, [12, 12, 14, 14]); c.clip()
    for (let q = x - 40; q < x + b; q += P) c.drawImage(d, q, y - 4, P + .5, d.height * k)
    c.restore(); c.strokeStyle = '#3a1428'; c.lineWidth = 2.4; c.beginPath(); c.roundRect(x, y - 4, b, 38, [12, 12, 14, 14]); c.stroke()
  }
  function koppeling(x0: number, x1: number) {
    c.strokeStyle = '#3a1428'; c.lineWidth = 11; c.beginPath(); c.moveTo(x0 - 4, DAK + 84); c.quadraticCurveTo((x0 + x1) / 2, DAK + 95, x1 + 4, DAK + 84); c.stroke()
    c.strokeStyle = '#d9962f'; c.lineWidth = 6; c.stroke(); knoop((x0 + x1) / 2, DAK + 89, 8, '#d9962f')
  }
  function bordje(w: Wagon, y: number) {
    const k = rit.vragen[w.vraag].keuzes[w.keuze], x = w.x + w.b / 2, aan = w.vraag <= S0.nr
    const doel = w.staat === 'vrij' ? 0 : 1, wip = w.staat === 'goed' ? 1 + Math.max(0, .25 - w.t * .3) * Math.abs(Math.sin(w.t * 9)) : 1, groot = w.staat === 'vrij' ? Math.max(0, 1 - w.t * 4) : doel
    if (groot <= 0) return
    c.save(); c.translate(x, y + 70); c.scale(groot * wip, wip); if (w.staat === 'fout') c.rotate(.12 * Math.exp(-w.t * 3) * Math.sin(w.t * 26) - .06)
    prent('creme', 0, 0, 140, 84, .5, .5, w.staat === 'fout' ? grijs : undefined)
    if (w.staat === 'goed') { c.strokeStyle = '#4FB53C'; c.lineWidth = 6; c.beginPath(); c.roundRect(-66, -38, 132, 76, 14); c.stroke() }
    // het antwoord pas tonen als de vraag aan de beurt is, zodat je niet vooruit kan raden
    if (aan && !(S0.opgelost && w.vraag === S0.nr)) { c.globalAlpha = w.staat === 'fout' ? .45 : 1; inhoud(k, 0, 0, 102, k.tekst ? (k.tekst.length > 4 ? 40 : 50) : 52, '#4A2B1A'); c.globalAlpha = 1 } else if (!aan || S0.opgelost) tekst('?', 0, 0, 46, 90, 'rgba(122,74,42,.45)')
    if (w.staat === 'fout') { c.strokeStyle = '#C23A2E'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(-44, 24); c.lineTo(44, -24); c.stroke(); c.lineCap = 'butt' }
    if (w.staat === 'goed') prent('goed', 62, -36, 40)
    c.restore()
  }
  function trein() {
    c.fillStyle = 'rgba(30,12,30,.28)'; c.beginPath(); c.roundRect(wagons[0].x - 6, RAIL - 4, rit.EINDE - wagons[0].x + 90, 14, 7); c.fill()
    wagons.forEach((w, i) => { const v = wagons[i + 1]; if (v && inBeeld(w.x + w.b, v.x - w.x - w.b)) koppeling(w.x + w.b, v.x) })
    wagons.forEach((w, i) => {
      if (!inBeeld(w.x, w.b + 200)) return
      const y = M.platen[i].y
      if (w.soort === 'loco') return loco(w, y)
      const d = 48, in2 = Math.min(44, w.b * .24)
      bak(w.x, y + 10, w.b); wiel(w.x + in2, d); wiel(w.x + w.b - in2, d)
      const kl = w.soort === 'antwoord' && w.vraag <= S0.nr && !(S0.opgelost && w.vraag === S0.nr) ? rit.vragen[w.vraag].keuzes[w.keuze].kleur : undefined
      dak(w.x - 5, y, w.b + 10, w.staat === 'fout' ? '#8d8790' : kl ? treinKleuren[kl].verf : w.soort === 'antwoord' ? '#F4C95D' : VILT[w.verf % VILT.length])
      if (w.soort === 'antwoord') { bordje(w, y); if (w.staat === 'fout' && Math.random() < .12) M.deeltjes.push({ s: 'stof', x: w.x + Math.random() * w.b, y, vx: -90, vy: -50, r: 7, leven: 0, duur: .7 }) }
      // wie moet tikken, ziet de wagons uitnodigend wippen
      if (S0.wacht && w.soort === 'antwoord' && w.vraag === S0.nr && w.staat === 'open') w.zakv += Math.max(0, Math.sin(klok.t * 4.4 - w.keuze * 1.1) - .985) * -900
    })
  }
  const pluimen = Array.from({ length: 16 }, (_, i) => ({ t: -i * .22, x: 0, y: 0, r: 1 }))
  function loco(w: Wagon, y: number) {
    // het dak van de cabine is het stuk [46, 610] van de tekening, 14 punten onder de bovenrand
    const k = w.b / 560, x = w.x, b = 1086 * k, hh = 677 * k
    prent('loco', x, y - 14 * k, b, hh, 0, 0); wiel(x + b * .18, 74); wiel(x + b * .54, 58); wiel(x + b * .8, 58)
  }
  /** Stoom uit de schouw, die over de hele trein naar achteren waait. */
  function rook(dt: number) {
    const w = wagons[rit.LOCO], bron = Math.min(w.x + w.b * 1.43, cam.x + zicht.w + 160)
    for (const p of pluimen) {
      p.t += dt * (.24 + S0.snel / 1900)
      if (p.t > 1) { p.t = 0; p.x = bron; p.y = DAK - 150 - Math.random() * 20; p.r = .7 + Math.random() * .6 }
      if (p.t <= 0 || !p.x) continue
      p.x -= S0.snel * dt * 1.15; const u = p.t
      c.globalAlpha = Math.min(1, u * 8) * (1 - u) * .85; c.save(); c.translate(p.x, p.y - u * 120); c.rotate(-u * .6); prent('stoom', 0, 0, (50 + u * 150) * p.r); c.restore()
    }
    c.globalAlpha = 1
  }

  // ---------- Het bord en de stand (in schermpunten) ----------
  /** Waar het bord hangt, om erop te kunnen tikken (nog eens voorlezen). */
  const bordVak = { x: 0, y: 0, b: 0, h: 0 }
  function bord() {
    const w = scherm.w, laag = scherm.h < 520, v = rit.vragen[Math.min(S0.bord, rit.vragen.length - 1)], b = Math.min(w * (laag ? .44 : .5), 620), k = b / 1104, hh = 527 * k
    if (M.spel.klaar && M.spel.klaarT > .4) return
    const vers = S0.opgelost ? 1 : klem(S0.bordT / .45, 0, 1), val = 1 - (1 - vers) ** 3, x = w / 2 + (laag ? 10 : 0), y0 = -hh * .33 - (1 - val) * hh, zwier = Math.sin(klok.t * 1.6) * .008 + (1 - vers) * .06 * Math.sin(S0.bordT * 14)
    c.save(); c.translate(x, y0); c.rotate(zwier); prent('plank', 0, 0, b, hh, .5, 0)
    const my = hh * .705, bh = hh * .44, t = S0.opgelost ? v.klaar : v.bord, wip = S0.opgelost ? 1 + .12 * Math.exp(-S0.bordT * 5) * Math.sin(S0.bordT * 22) : 1
    c.translate(0, my); c.scale(wip, wip)
    if (t.prent && !t.aantal) {
      const m = bh * 1.5; c.save(); c.translate(t.tekst ? -b * .27 : 0, bh * .12); prent('creme', 0, 0, m * 1.35, m * 1.08); pas(t.prent, 0, 0, m * 1.02, m * .8); c.restore()
      if (t.tekst) tekst(t.tekst, b * (S0.opgelost ? .16 : .1), 0, bh * .8, b * (S0.opgelost ? .5 : .4), '#FFF6E2', 'rgba(30,50,50,.75)')
    } else if (t.aantal) {
      const m = bh * 1.5; c.save(); c.translate(t.tekst ? -b * .14 : 0, bh * .12); prent('creme', 0, 0, m * 1.75, m * 1.08); aantal(t.prent!, t.aantal, 0, 0, m * 1.35, m * .8); c.restore()
      if (t.tekst) tekst(t.tekst, b * .27, 0, bh * 1.05, b * .2, '#FFF6E2', 'rgba(30,50,50,.75)')
    } else if (t.kleur) { knoop(0, bh * .1, bh * .66, treinKleuren[t.kleur].verf) }
    else tekst(t.tekst!, 0, 0, bh * .84, b * .86, S0.opgelost ? '#FFE27A' : '#FFF6E2', 'rgba(30,50,50,.75)')
    if (v.zeg && !S0.opgelost) prent('spreek', b * .41, 0, bh * .66)
    c.restore(); Object.assign(bordVak, { x: x - b / 2, y: 0, b, h: y0 + hh * 1.05 })
  }
  function stand() {
    const laag = scherm.h < 520, m = laag ? 24 : 38, x0 = laag ? 66 : 96, y = laag ? 20 : 32
    prent('ster', x0 + m * .5, y, m * 1.08); c.textAlign = 'left'
    c.font = `800 ${m * .82}px ${LETTER}`; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = m * .18; c.strokeStyle = 'rgba(42,24,80,.75)'; c.fillStyle = '#fff'
    c.strokeText(String(M.spel.sterren), x0 + m * 1.2, y + 2); c.fillText(String(M.spel.sterren), x0 + m * 1.2, y + 2)
    if (rit.metKroko) for (let i = 0; i < S0.maxHarten; i++) { c.globalAlpha = i < S0.harten ? 1 : .28; prent('hart', x0 + m * (.5 + i * 1.1), y + m * 1.2, m * (i === S0.harten - 1 && S0.harten === 1 ? 1 + Math.sin(klok.t * 9) * .1 : 1)) }
    c.globalAlpha = 1
    // de rit onderaan: per vraag een bolletje op het spoor, goud als het meteen goed was
    const n = rit.vragen.length, st = Math.min(laag ? 22 : 36, scherm.w * .4 / n), bx = scherm.w / 2 - (n - 1) * st / 2, by = scherm.h - (laag ? 14 : 26), r = st * .3
    c.fillStyle = 'rgba(42,24,60,.55)'; c.beginPath(); c.roundRect(bx - st * .7, by - r * 1.7, (n - 1) * st + st * 1.4, r * 3.4, r * 1.7); c.fill()
    for (let i = 0; i < n; i++) { const u = S0.uitslagen[i]; c.fillStyle = u === undefined ? 'rgba(255,246,226,.3)' : u ? '#FFCB2E' : '#D8E3E8'; c.beginPath(); c.arc(bx + i * st, by, i === S0.nr ? r * (1.15 + .12 * Math.sin(klok.t * 5)) : r, 0, 7); c.fill(); if (i === S0.nr) { c.strokeStyle = '#fff'; c.lineWidth = r * .3; c.stroke() } }
  }
  /** Krokoniet buiten beeld: zijn kroon aan de rand laat zien hoe dichtbij hij is. */
  function dreiging() {
    if (!kroko.aan || S0.op) return
    const px = (kroko.x + 100 - cam.x) * S
    if (px < 0) { const y = (DAK - 60 - cam.y) * S, m = (scherm.h < 520 ? 26 : 40) * (1 + kroko.dreig * .3); knoop(m * .9, y, m * .72, '#6FAE3A'); prent('kroon', m * .95, y, m * .95) }
    if (kroko.dreig > .35 && !M.spel.klaar) { const a = (kroko.dreig - .35) * .55 * (.7 + .3 * Math.sin(klok.t * 10)), g = c.createLinearGradient(0, 0, scherm.w * .3, 0); g.addColorStop(0, `rgba(200,40,30,${a})`); g.addColorStop(1, 'rgba(200,40,30,0)'); c.fillStyle = g; c.fillRect(0, 0, scherm.w * .3, scherm.h) }
  }

  // ---------- Eén beeld ----------
  let vorige = 0
  function teken() {
    rit.kader(); ({ S } = tek.begin())
    const dt = klem(klok.t - vorige, 0, .05); vorige = klok.t
    achtergrond()
    const s = cam.schok * cam.schok * 9, hob = Math.sin(S0.afstand / 46) * .5
    c.setTransform(S * dpr, 0, 0, S * dpr, (-cam.x + Math.sin(klok.t * 61) * s) * S * dpr, (-cam.y + hob + Math.cos(klok.t * 53) * s) * S * dpr)
    langsDeWeg(1500, 400, (x) => prent('sein', x, RAIL + 24, 92, undefined, .4, 1))
    rook(dt); strepen(); grond(); trein()
    tek.tekenSterren()
    if (kroko.aan) tek.tekenKrokoniet(kroko)
    if (!S0.op) tek.tekenFiguur()
    tek.tekenDeeltjes(); voorgrond()
    if (S0.wacht && S0.gekozen < 0) hand()
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    dreiging(); stand(); bord()
  }
  /** Een vingertje dat om de beurt naar de wagons wijst, als het kind lang niets doet. */
  function hand() {
    if (S0.bordT < 7) return
    const v = Math.floor(klok.t / 1.1) % 3, w = wagons[rit.antwoord(S0.nr, v)]; if (w.staat !== 'open') return
    const x = w.x + w.b / 2, y = DAK - 30 + Math.abs(Math.sin(klok.t * Math.PI / 1.1)) * -16
    c.save(); c.translate(x, y); c.fillStyle = '#FFCB2E'; c.strokeStyle = '#4A2B1A'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, 14); c.lineTo(-20, -8); c.lineTo(-8, -8); c.lineTo(-8, -32); c.lineTo(8, -32); c.lineTo(8, -8); c.lineTo(20, -8); c.closePath(); c.fill(); c.stroke(); c.restore()
  }

  return {
    teken, bordVak,
    maat(b: number, hh: number, schermDpr: number) { dpr = Math.min(schermDpr, scherpte); tek.maat(b, hh, dpr); rit.kader(); void h },
    minderScherp() { if (dpr <= 1) return false; scherpte = minderDan(dpr); tek.minderScherp(); return true },
    /** Van schermpunten naar wereldpunten. */
    wereld: (x: number, y: number) => ({ x: cam.x + x / S, y: cam.y + y / S }),
  }
}
export type TreinTekenaar = ReturnType<typeof maakTreinTekenaar>
