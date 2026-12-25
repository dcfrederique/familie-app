// Proef van de Dansvloer: het scherm rond src/lib/dans/. Eén los bestand via `node prototypes/dansvloer/bouw.mjs`.
import '@fontsource/baloo-2/latin-700.css'
import '@fontsource/baloo-2/latin-800.css'
import blok from '../../src/assets/springland/blok.webp'
import blokhoofden from '../../src/assets/springland/blokhoofden.webp'
import delen2 from '../../src/assets/springland/delen2.webp'
import handen from '../../src/assets/springland/handen.webp'
import hoofden2 from '../../src/assets/springland/hoofden2.webp'
import truien2 from '../../src/assets/springland/truien2.webp'
import dingen from '../../src/assets/kamers/dingen.webp'
import kamer from '../../src/assets/kamers/kamer.webp'
import maan from '../../src/assets/kamers/maan.webp'
import taken from '../../src/assets/kamers/taken.webp'
import type { BlokBlad } from '../../src/data/blokfiguur.ts'
import type { Figuurtje } from '../../src/data/figuurtje.ts'
import { kamerStukken, peertjes } from '../../src/data/kamers.ts'
import { knopPrentje, maakDanser, type Danser } from '../../src/lib/dans/danser.ts'
import { klank, maakMuziek, wekGeluid } from '../../src/lib/dans/muziek.ts'
import { allePasjes, niveaus, pasjes, type DansNiveau, type NiveauId, type PasId } from '../../src/lib/dans/pasjes.ts'
import { maakDans, type Dans } from '../../src/lib/dans/reeks.ts'
import { geluidAan, geluidBewaren } from '../../src/lib/spelletjes/opslag.ts'
import { maakBlokPop, type BlokPop } from '../../src/lib/springland/blokpop.ts'
import './spel.css'

// Voorbeeldkleren: in de app komt hier het eigen figuurtje van elk kind.
const basis: Figuurtje = { soort: 'kind', huid: 'licht', gezicht: 'lach', haar: 'kort', haarKleur: 'bruin', hoofd: 'geen', shirt: 'tshirt', shirtKleur: 'blauw', broek: 'lang', broekKleur: 'jeans', schoenen: 'sport', schoenKleur: 'wit', extra: 'geen' }
interface Speler { naam: string; leest: boolean; niveau: NiveauId; f: Figuurtje; pop?: BlokPop; d?: Danser; dansjes: number }
const spelers: Speler[] = [
  { naam: 'Yuna', leest: false, niveau: 'midden', dansjes: 0, f: { ...basis, haar: 'lang', haarKleur: 'kastanje', hoofd: 'kroon', shirt: 'ster', shirtKleur: 'roze', broek: 'rok', broekKleur: 'paars', schoenKleur: 'rood' } },
  { naam: 'Feline', leest: false, niveau: 'klein', dansjes: 0, f: { ...basis, haar: 'staartjes', haarKleur: 'blond', shirt: 'regenjas', shirtKleur: 'geel', broek: 'salopette', schoenen: 'laarzen', schoenKleur: 'groen' } },
  { naam: 'Luca', leest: true, niveau: 'groot', dansjes: 0, f: { ...basis, hoofd: 'dino', shirt: 'bliksem', shirtKleur: 'rood', schoenKleur: 'blauw' } },
]

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const doek = $<HTMLCanvasElement>('doek'), c = doek.getContext('2d', { alpha: false })!
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches
const laad = (src: string) => new Promise<HTMLImageElement>((goed, fout) => { const i = new Image(); i.onload = () => goed(i); i.onerror = () => fout(new Error('Tekening laadt niet')); i.src = src })
const beeld = Object.fromEntries(await Promise.all(Object.entries({ blok, blokhoofden, delen2, handen, hoofden2, truien2, dingen, kamer, maan, taken }).map(async ([n, u]) => [n, await laad(u)] as const)))
for (const s of spelers) { s.pop = maakBlokPop(s.f, beeld as Record<BlokBlad, HTMLImageElement>); s.d = maakDanser(s.pop) }
await document.fonts.ready

// ---- het toneel --------------------------------------------------------------------------------------------------
let B = 0, H = 0, dpr = 1, z = 1, vloer = 0, achter = document.createElement('canvas'), bs = 1, bx = 0, by = 0
const licht = document.createElement('canvas'); licht.width = licht.height = 64
{ const q = licht.getContext('2d')!, g = q.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64) }
const tint = (kleur: string) => { const d = document.createElement('canvas'); d.width = d.height = 64; const q = d.getContext('2d')!; q.drawImage(licht, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = kleur; q.fillRect(0, 0, 64, 64); return d }
const KLEUREN = ['#ffd45e', '#ff7fb6', '#7cc4ff', '#8be7c4'], stralen = KLEUREN.map(tint), warm = tint('#ffc46b')
const RX = 330, RY = 92, DIK = 26

function meet() {
  // de Claude-app op Android opent de pagina soms eerst zonder maat
  B = Math.max(1, innerWidth); H = Math.max(1, innerHeight); dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3e6 / (B * H)))
  doek.width = Math.max(1, Math.round(B * dpr)); doek.height = Math.max(1, Math.round(H * dpr))
  const balk = modus === 'kies' ? 0 : modus === 'einde' || modus === 'show' ? Math.min(110, H * .2) : $('knoppen').offsetHeight || H * .2
  const kop = Math.min(80, H * .13), vak = H - balk - kop
  z = Math.min(vak / (520 + RY + DIK), B / (modus === 'kies' ? 900 : 720)); vloer = H - balk - (RY + DIK + 14) * z
  if (vak > 900 * z) vloer -= (vak - 900 * z) * .3
  bs = Math.max(B / 1600, H / 900, vloer / 757, z * .9); bx = B / 2 - 800 * bs; by = vloer - 757 * bs
  if (['kies', 'show', 'einde'].includes(modus)) { by = Math.max(by, H - 900 * bs); vloer += (by + 757 * bs - vloer) * .5 }
  // de kamer één keer in avondlicht zetten; daarna is het één tekening per beeld
  achter = document.createElement('canvas'); achter.width = doek.width; achter.height = doek.height
  const a = achter.getContext('2d')!; a.scale(dpr, dpr); a.fillStyle = '#5a2412'; a.fillRect(0, 0, B, H); a.translate(bx, by); a.scale(bs, bs)
  const lucht = a.createLinearGradient(0, 90, 0, 590); lucht.addColorStop(0, '#1d2466'); lucht.addColorStop(1, '#8b4f9e'); a.fillStyle = lucht; a.fillRect(520, 60, 560, 540)
  a.fillStyle = '#fff3cf'; for (let i = 0; i < 34; i++) { a.globalAlpha = .4 + (i % 5) * .14; a.beginPath(); a.arc(560 + (i * 137) % 480, 110 + (i * 89) % 380, 1.5 + (i % 3), 0, 7); a.fill() }
  a.globalAlpha = 1; a.drawImage(beeld.maan, 850, 170, 110, 110 * beeld.maan.height / beeld.maan.width)
  a.drawImage(beeld.kamer, 0, 0, 1600, 900)
  a.globalCompositeOperation = 'multiply'; a.fillStyle = '#9a80bd'; a.fillRect(-900, -900, 3400, 2700)
}

/** De ronde vloer: één taartpunt per pasje, in de kleur van zijn knop. */
function tekenVloer(lijst: PasId[]) {
  c.save(); c.translate(B / 2, vloer); c.scale(z, z)
  c.fillStyle = 'rgba(20,6,30,.45)'; c.beginPath(); c.ellipse(0, DIK + 12, RX + 40, RY + 16, 0, 0, 7); c.fill()
  c.fillStyle = '#7a3614'; c.strokeStyle = '#33130a'; c.lineWidth = 6
  c.beginPath(); c.ellipse(0, DIK, RX + 22, RY + 10, 0, 0, Math.PI); c.lineTo(-RX - 22, 0); c.ellipse(0, 0, RX + 22, RY + 10, 0, Math.PI, 0, true); c.closePath(); c.fill(); c.stroke()
  c.fillStyle = '#c9752f'; c.beginPath(); c.ellipse(0, 0, RX + 22, RY + 10, 0, 0, 7); c.fill(); c.stroke()
  const n = lijst.length, hoek = Math.PI * 2 / n, begin = Math.PI - (n % 2 ? hoek / 2 - Math.PI / 2 : 0)
  c.save(); c.scale(1, RY / RX)
  lijst.forEach((id, i) => {
    // links op de knoppenrij = links vooraan op de vloer
    const a = begin - (i + 1) * hoek, sterk = gloei[id] ?? 0
    c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, RX, a, a + hoek); c.closePath()
    c.globalAlpha = 1; c.fillStyle = pasjes[id].kleur; c.fill(); c.fillStyle = `rgba(35,12,60,${.26 * (1 - sterk)})`; c.fill()
    if (sterk > .01) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = sterk * .55; c.fillStyle = pasjes[id].kleur; c.fill(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1 }
    c.lineWidth = 7; c.strokeStyle = '#33130a'; c.stroke()
    c.setLineDash([20, 14]); c.lineWidth = 4; c.strokeStyle = `rgba(255,246,227,${.45 + sterk * .5})`; c.beginPath(); c.arc(0, 0, RX - 20, a + .07, a + hoek - .07); c.stroke(); c.setLineDash([])
  })
  c.restore()
  c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, aan = (i + Math.floor(tijd / tel())) % 2; c.globalAlpha = aan ? .95 : .35; const m = aan ? 34 : 24; c.drawImage(warm, Math.cos(a) * (RX + 11) - m / 2, Math.sin(a) * (RY + 5) - m / 2, m, m) }
  c.restore()
}
/** De spiegelbol en zijn vlekjes op de muur. */
function tekenBol(sterk: number) {
  const x = B / 2, r = 58 * z, y = Math.min(80, H * .13) + r * 1.1
  c.save(); c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4 + tijd * (rustig ? .05 : .22), afst = (.35 + (i * 37 % 60) / 60) * Math.max(B, H) * .55, vx = x + Math.cos(a) * afst, vy = y + 40 * z + Math.abs(Math.sin(a)) * afst * .62
    if (vy > vloer - 30 * z) continue
    const m = (26 + (i % 4) * 12) * z; c.globalAlpha = .16 + sterk * .3; c.drawImage(stralen[i % 4], vx - m / 2, vy - m / 2, m, m)
  }
  c.restore()
  c.save(); c.strokeStyle = '#33130a'; c.lineWidth = 4 * z; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y - r); c.stroke()
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#8fa2c9'; c.fill(); c.save(); c.clip()
  for (let j = 0; j < 9; j++) {
    const v0 = -1 + j * 2 / 9, breed = Math.sqrt(Math.max(.05, 1 - (v0 + .11) ** 2))
    for (let i = 0; i < 11; i++) {
      const u = ((i / 11 + tijd * .06) % 1) * 2 - 1, u1 = Math.min(1, u + 2 / 11), k = (i * 7 + j * 5 + Math.floor(tijd * 4)) % 9
      c.fillStyle = k === 0 ? '#ffffff' : k === 1 ? KLEUREN[(i + j) % 4] : k < 5 ? '#b9c9ea' : '#7387b8'
      const sx = Math.sin(u * Math.PI / 2) * breed, ex = Math.sin(u1 * Math.PI / 2) * breed
      c.fillRect(x + sx * r + 1, y + v0 * r + 1, (ex - sx) * r - 1.6, r * 2 / 9 - 1.6)
    }
  }
  const g = c.createRadialGradient(x - r * .4, y - r * .4, r * .1, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(30,20,80,.55)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2)
  c.restore(); c.lineWidth = 5 * z; c.stroke(); c.restore()
}
function tekenStralen(sterk: number, kleur?: string) {
  c.save(); c.globalCompositeOperation = 'lighter'
  const n = sterk > .7 ? 4 : 2
  for (let i = 0; i < n; i++) {
    const kant = i % 2 ? 1 : -1, x0 = B / 2 + kant * (i < 2 ? 360 : 620) * z, x1 = B / 2 + (rustig ? 0 : Math.sin(tijd * 1.1 + i * 2) * 110 * z), g = c.createLinearGradient(x0, 0, x1, vloer)
    const k = kleur ?? KLEUREN[(i + Math.floor(tijd / tel() / 4)) % 4]
    g.addColorStop(0, `${k}66`); g.addColorStop(1, `${k}00`); c.fillStyle = g; c.globalAlpha = .35 + sterk * .4
    c.beginPath(); c.moveTo(x0 - 14 * z, -10); c.lineTo(x0 + 14 * z, -10); c.lineTo(x1 + 190 * z, vloer + 40 * z); c.lineTo(x1 - 190 * z, vloer + 40 * z); c.fill()
  }
  c.restore()
}
/** Het speelgoed dat meewipt: hond, spaarvarken en de speelgoedkist. */
const publiek = [['hond', -560, 40, 190, 0], ['varken', 520, 52, 165, .5], ['speelgoed', -800, -10, 250, .5], ['wekker', 745, -6, 190, 0]] as const
function tekenPubliek() {
  for (const [n, x, y, hoog, na] of publiek) {
    const [blad, sx, sy, sb, sh] = kamerStukken[n], m = tijd / tel() / 2 + na, hop = Math.abs(Math.sin(m * Math.PI)), plat = 1 - (1 - hop) ** 4 * .08, h = hoog * z, b = h * sb / sh
    const px = B / 2 + x * z, py = vloer + y * z
    c.save(); c.globalAlpha = .4; c.drawImage(schaduw, px - b * .55, py - h * .1, b * 1.1, h * .2); c.globalAlpha = 1
    c.translate(px, py - hop * (vol > .7 ? 26 : 9) * z); c.rotate(Math.sin(m * Math.PI) * .05); c.scale(2 - plat, plat)
    c.drawImage(beeld[blad], sx * .625, sy * .625, sb * .625, sh * .625, -b / 2, -h, b, h); c.restore()
  }
}
const schaduw = tint('#14061e')

interface Snipper { x: number; y: number; vx: number; vy: number; r: number; vr: number; k: string }
let snippers: Snipper[] = []
function confetti(n: number, y = -.05) { if (rustig) n = Math.min(n, 14); for (let i = 0; i < n && snippers.length < 220; i++) snippers.push({ x: Math.random() * B, y: (y - Math.random() * .3) * H, vx: (Math.random() - .5) * 60, vy: 90 + Math.random() * 130, r: Math.random() * 6, vr: (Math.random() - .5) * 9, k: pasjes[allePasjes[i % 6]].kleur }) }

// ---- het spel ----------------------------------------------------------------------------------------------------
type Modus = 'kies' | 'voor' | 'na' | 'wacht' | 'show' | 'einde' | 'vrij'
let modus = 'kies' as Modus, wie = spelers[0], niveau: DansNiveau = niveaus.klein, dans: Dans = maakDans(niveau), tijd = 0, vol = 0, stil = 0, gezegd = 0
const gloei: Partial<Record<PasId, number>> = {}, muziek = maakMuziek()
const tel = () => (modus === 'kies' ? .5 : niveau.duur / 2)
let plannen: { t: number; doe: () => void }[] = []
const straks = (t: number, doe: () => void) => plannen.push({ t, doe })
const opMaat = (na: number) => Math.ceil((tijd + na) / niveau.duur) * niveau.duur

function zeg(tekst: string) {
  if (!geluidAan() || !('speechSynthesis' in window)) return
  const stemmen = speechSynthesis.getVoices(), stem = stemmen.find((s) => /nl[-_]BE/i.test(s.lang)) ?? stemmen.find((s) => /^nl/i.test(s.lang))
  if (!stem) return
  const u = new SpeechSynthesisUtterance(tekst); u.voice = stem; u.lang = stem.lang; u.rate = .95; speechSynthesis.cancel(); speechSynthesis.speak(u)
}
const ICOON = { kijk: '<svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>', jij: '<svg viewBox="0 0 24 24"><path d="M9 12V5a1.7 1.7 0 013.4 0v5.5l5 1.2c1.2.3 1.8 1.200 1.600 2.300L18 19.500H10.500L6 14.500c-1-1.300.8-3 2-2z"/></svg>', dans: '<svg viewBox="0 0 24 24"><path d="M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/></svg>' }
function bord() {
  const b = $('beurt'), [i, t] = modus === 'na' ? ['jij', 'Nu jij!'] : modus === 'show' || modus === 'einde' ? ['dans', 'Optreden!'] : modus === 'vrij' ? ['dans', 'Dans maar!'] : ['kijk', 'Kijk goed'] as const
  b.className = i; b.innerHTML = `<i>${ICOON[i as keyof typeof ICOON]}</i><span>${t}</span>`
  document.body.dataset.modus = modus; document.body.dataset.volgende = modus === 'na' ? dans.volgende : ''; document.body.dataset.lengte = String(dans.lengte)
  $('knoppen').classList.toggle('kijk', modus === 'voor' || modus === 'wacht')
  const n = modus === 'vrij' || modus === 'show' || modus === 'einde' ? 0 : dans.lengte
  $('stippen').innerHTML = Array.from({ length: n }, (_, q) => `<b${modus === 'na' && q < dans.plek ? ` class="vol" style="--k:${pasjes[dans.reeks[q]].kleur}"` : ''}></b>`).join('')
}
function zet(m: Modus) {
  const anders = (m === 'kies') !== (modus === 'kies') || (m === 'einde') !== (modus === 'einde') || (m === 'show') !== (modus === 'show')
  modus = m; stil = tijd
  $('wie').hidden = $('titel').hidden = m !== 'kies'; $('kop').hidden = m === 'kies'; $('knoppen').hidden = m === 'kies' || m === 'einde' || m === 'show'; $('einde').hidden = m !== 'einde'
  $('vrij').setAttribute('aria-pressed', String(m === 'vrij'))
  bord(); if (anders) { meet(); wiePlaats() }
}
const knop = (id: PasId) => document.querySelector<HTMLButtonElement>(`.pas[data-pas=${id}]`)
function toonPas(id: PasId, lang: number, met: Danser[] = [wie.d!]) {
  for (const d of met) d.doe(id, lang)
  gloei[id] = 1.6; klank.pas(pasjes[id].toon)
  const k = knop(id); k?.classList.add('in'); setTimeout(() => k?.classList.remove('in'), lang * 550)
}
function maakKnoppen(lijst: PasId[]) {
  $('knoppen').replaceChildren(...lijst.map((id) => {
    const b = document.createElement('button'), d = document.createElement('canvas')
    b.className = 'pas'; b.dataset.pas = id; b.style.setProperty('--k', pasjes[id].kleur); b.setAttribute('aria-label', pasjes[id].naam)
    d.width = d.height = 300; knopPrentje(d, wie.pop!, id); b.append(d); b.addEventListener('pointerdown', () => tik(id)); b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) tik(id) })
    return b
  }))
  meet()
}
function voordoen(na: number) {
  plannen = []; zet('voor')
  const t0 = opMaat(na)
  if (gezegd < 1) zeg('Kijk goed!')
  dans.reeks.slice(0, dans.lengte).forEach((id, i) => straks(t0 + i * niveau.duur, () => toonPas(id, niveau.duur * .94)))
  straks(t0 + dans.lengte * niveau.duur, () => { zet('na'); if (gezegd++ < 2) zeg('Nu jij!') })
}
function nieuwDansje() { niveau = niveaus[wie.niveau]; dans = maakDans(niveau, wie.dansjes); maakKnoppen(niveau.pasjes); voordoen(.9) }
function begin(s: Speler) { wie = s; gezegd = 0; for (const q of spelers) q.d!.stil(); klank.tik(); nieuwDansje() }
function tik(id: PasId) {
  wekGeluid()
  if (modus === 'vrij') { toonPas(id, .85); return }
  if (modus !== 'na') return
  hulp(); stil = tijd
  const u = dans.tik(id), lang = Math.min(.85, niveau.duur)
  if (u === 'fout') {
    zet('wacht'); wie.d!.oeps(); klank.oeps(); if (dans.fouten < 3) zeg('Oeps! Kijk nog eens.')
    straks(tijd + 1, () => voordoen(.2)); return
  }
  toonPas(id, lang); bord()
  if (u === 'goed') return
  zet('wacht'); [...$('stippen').children].forEach((b, i) => { b.className = 'vol'; (b as HTMLElement).style.setProperty('--k', pasjes[dans.reeks[i]].kleur) })
  straks(tijd + lang, () => { wie.d!.juich(.9); klank.goed(); confetti(14) })
  straks(tijd + lang + 1, () => (u === 'klaar' ? optreden() : voordoen(.1)))
}
/** De beloning: het hele dansje op volle muziek, en de andere figuurtjes dansen mee. */
function optreden() {
  plannen = []; zet('show'); wie.dansjes++; confetti(60); klank.feest(); zeg('Applaus! Daar is het optreden!')
  const t0 = opMaat(1), lijst = dans.reeks.length < 6 ? [...dans.reeks, ...dans.reeks] : dans.reeks, allen = spelers.map((s) => s.d!)
  lijst.forEach((id, i) => straks(t0 + i * niveau.duur, () => { toonPas(id, niveau.duur * .94, allen); if (i % 2) confetti(16) }))
  straks(t0 + lijst.length * niveau.duur, () => { for (const d of allen) d.juich(2.6); confetti(90); klank.feest() })
  straks(t0 + lijst.length * niveau.duur + 2.2, () => zet('einde'))
}
function hulp(id?: PasId) { for (const k of document.querySelectorAll('.pas.hulp')) if ((k as HTMLElement).dataset.pas !== id) k.classList.remove('hulp'); if (id) knop(id)?.classList.add('hulp') }

const plaatsen = () => {
  const midden = spelers.indexOf(wie), stap = Math.min(260 * z, B * .3)
  if (modus === 'kies') return spelers.map((s, i) => ({ s, x: B / 2 + (i - 1) * stap, y: vloer + (i === 1 ? 24 : 0) * z, m: 3 * z }))
  const uit = [{ s: wie, x: B / 2, y: vloer + 14 * z, m: 4.4 * z }]
  if (modus === 'show' || modus === 'einde') uit.unshift(...spelers.filter((_, i) => i !== midden).map((s, i) => ({ s, x: B / 2 + (i ? 1 : -1) * 250 * z, y: vloer - 22 * z, m: 3.1 * z })))
  return uit
}
function wiePlaats() {
  if (modus !== 'kies') return
  const p = plaatsen(); $('wie').childNodes.forEach((b, i) => { const q = p[i], br = Math.min(240 * z, B * .29); Object.assign((b as HTMLElement).style, { left: `${q.x - br / 2}px`, width: `${br}px`, top: `${q.y - 340 * z}px`, height: `${Math.min(H - 4, q.y + 62 * z + 14) - q.y + 340 * z}px` }) })
}
$('wie').append(...spelers.map((s) => { const b = document.createElement('button'), n = document.createElement('span'); n.textContent = s.naam; b.append(n); b.addEventListener('click', () => { wekGeluid(); begin(s) }); return b }))
$('terug').addEventListener('click', () => { klank.tik(); plannen = []; hulp(); snippers = []; zet('kies') })
$('nogeens').addEventListener('click', () => { klank.tik(); nieuwDansje() })
$('vrij').addEventListener('click', () => { wekGeluid(); klank.tik(); hulp(); plannen = []; if (modus === 'vrij') { nieuwDansje(); return } zet('vrij'); maakKnoppen(allePasjes); zeg('Dans maar!') })
$('geluid').setAttribute('aria-pressed', String(geluidAan()))
$('geluid').addEventListener('click', () => { geluidBewaren(!geluidAan()); $('geluid').setAttribute('aria-pressed', String(geluidAan())); if (geluidAan()) { wekGeluid(); klank.tik() } else window.speechSynthesis?.cancel() })
addEventListener('resize', () => { meet(); wiePlaats() })
addEventListener('contextmenu', (e) => e.preventDefault())

function stap(dt: number) {
  tijd += dt
  // één voor één: een plan kan de volgende plannen wissen
  for (let i; (i = plannen.findIndex((p) => p.t <= tijd)) >= 0;) plannen.splice(i, 1)[0].doe()
  const doel = modus === 'show' || modus === 'einde' || modus === 'vrij' ? 1 : modus === 'kies' ? .6 : .42
  vol += (doel - vol) * (1 - Math.exp(-dt * 5)); muziek(tijd, tel(), vol)
  for (const id of allePasjes) gloei[id] = Math.max(0, (gloei[id] ?? 0) - dt * 2.2)
  const maat = tijd / tel()
  if (modus === 'kies') { const n = Math.floor(maat / 2); if (n !== kiesTel) { kiesTel = n; spelers[n % 3].d!.doe(allePasjes[(n * 5) % 6], .95) } }
  for (const s of spelers) s.d!.stap(dt, maat)
  if (modus === 'na' && tijd - stil > (dans.fouten > 1 ? .6 : niveau.hulpNa)) hulp(dans.volgende)
  for (const s of snippers) { s.x += (s.vx + Math.sin(tijd * 3 + s.r) * 30) * dt; s.y += s.vy * dt; s.r += s.vr * dt }
  snippers = snippers.filter((s) => s.y < H + 20)
}
let kiesTel = -1
function teken() {
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(achter, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0)
  const klop = 1 - (tijd / tel()) % 1
  c.save(); c.globalCompositeOperation = 'lighter'; peertjes.groot.forEach(([x, y], i) => { const m = (90 + klop * 30 * vol) * bs; c.globalAlpha = .4 + (i % 2 ? klop : 1 - klop) * .35; c.drawImage(stralen[i % 4], bx + x * bs - m / 2, by + y * bs - m / 2, m, m) }); c.restore()
  tekenBol(vol * klop)
  const aan = wie.d!.pas
  tekenStralen(vol, modus === 'voor' || modus === 'na' ? aan ? pasjes[aan].kleur : '#ffe2a8' : undefined)
  tekenPubliek(); tekenVloer(modus === 'kies' || modus === 'vrij' ? allePasjes : niveau.pasjes)
  for (const { s, x, y, m } of plaatsen()) {
    c.save(); c.translate(x, y); c.scale(m, m); const b = 62 * (1 - Math.min(.45, s.d!.hoog / 60)); c.globalAlpha = .55; c.drawImage(schaduw, -b / 2, -8, b, 17); c.globalAlpha = 1; s.d!.teken(c); c.restore()
  }
  for (const s of snippers) { c.save(); c.translate(s.x, s.y); c.rotate(s.r); c.scale(1, Math.cos(s.r * 2)); c.fillStyle = s.k; c.fillRect(-6, -4, 12, 8); c.restore() }
}
let vorig = performance.now()
function lus(nu: number) {
  // het eerste beeld kan een tijdstip hebben van net vóór de start: de klok mag nooit terug
  const dt = Math.max(0, Math.min(.05, (nu - vorig) / 1000)); vorig = nu; requestAnimationFrame(lus)
  if (innerWidth < 50 || innerHeight < 50) return
  // niet elke app meldt een nieuwe maat met een resize
  if (innerWidth !== B || innerHeight !== H) { meet(); wiePlaats() }
  stap(dt); teken()
}
meet(); zet('kies'); wiePlaats(); $('laden').style.opacity = '0'; setTimeout(() => $('laden').remove(), 450); requestAnimationFrame(lus)
