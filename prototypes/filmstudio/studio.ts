// Proef van de filmstudio (docs/filmstudio.md): filmen, verslepen, stickers, afspelen en er één videobestand van maken.
import './studio.css'
import { bewaar, haal, laadPrenten, MAX_DUUR, MAX_STUKJES, prenten, tekenBeeld, wiebel, type Sticker, type Stukje } from './film.ts'
import { meet, neemOp, openCamera, opnieuwGeopend, type Opname } from './opname.ts'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const body = document.body, beeld = $('beeld'), camera = $<HTMLVideoElement>('camera'), lagen = [$<HTMLVideoElement>('va'), $<HTMLVideoElement>('vb')]
const wacht = (ms: number) => new Promise((r) => setTimeout(r, ms))

let film: Stukje[] = [], nu = 0, gekozen: number | null = null
let volgend = 1
const adressen = new Map<number, string>()
const adres = (s: Stukje) => { let a = adressen.get(s.id); if (!a) adressen.set(s.id, a = URL.createObjectURL(s.blob)); return a }

// --- Melding, voor wat het kind (of de ouder) moet weten
function meld(tekst: string) { $('melding').querySelector('p')!.textContent = tekst; $('melding').hidden = false }
$('melding').querySelector('button')!.onclick = () => { $('melding').hidden = true }
const foutTekst = (e: unknown) => e instanceof Error ? e.message : String(e)
addEventListener('unhandledrejection', (e) => meld(`Er ging iets mis: ${foutTekst(e.reason)}`))

let gewaarschuwd = false
async function bewaarFilm() {
  if (!await bewaar(film) && !gewaarschuwd) { gewaarschuwd = true; meld('Deze film kan niet bewaard worden. Hij verdwijnt als je de pagina sluit.') }
}

// --- Klank
let audio: AudioContext | null = null
const klank = () => { audio ??= new AudioContext(); if (audio.state === 'suspended') void audio.resume(); return audio }
function piep(hoog: number, lang = .14) {
  const a = klank(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime
  o.frequency.value = hoog; g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + lang); o.connect(g).connect(a.destination); o.start(t); o.stop(t + lang)
}

// --- Het beeld is altijd 16 op 9 en zo groot als het past
function pas() {
  const bord = $('bord'), st = getComputedStyle(bord), gat = parseFloat(st.gap)
  const b = bord.clientWidth - parseFloat(st.paddingLeft) * 2 - $('bak').offsetWidth - gat, h = bord.clientHeight - parseFloat(st.paddingTop) * 2 - $('strook').offsetHeight - gat
  const w = Math.max(160, Math.min(b, h * 16 / 9))
  beeld.style.width = `${w}px`; beeld.style.height = `${w * 9 / 16}px`
  tekenStickers()
}
addEventListener('resize', pas)

// --- Stickers op het beeld
const knoppen = new Map<number, HTMLElement>()
const zetSticker = (el: HTMLElement, s: Sticker, draai = s.r) => {
  const p = prenten.get(s.prent)!, h = beeld.clientHeight * s.m
  el.style.height = `${h}px`; el.style.width = `${h * p.doek.width / p.doek.height}px`
  el.style.transform = `translate(${s.x * beeld.clientWidth}px, ${s.y * beeld.clientHeight}px) rotate(${draai}rad)`
}
function tekenStickers() {
  const vak = $('stickers')
  knoppen.clear(); vak.replaceChildren()
  for (const s of film[nu]?.stickers ?? []) {
    const p = prenten.get(s.prent)
    if (!p) continue
    const el = document.createElement('div'), im = document.createElement('img'), greep = document.createElement('i')
    el.className = `sticker${s.id === gekozen ? ' nu' : ''}`; im.src = p.url; im.alt = p.naam; im.draggable = false
    greep.className = 'greep'; greep.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4L4 20M10 20H4v-6"/></svg>'
    el.append(im, greep); vak.append(el); knoppen.set(s.id, el); zetSticker(el, s)
    const b = parseFloat(el.style.width), h = parseFloat(el.style.height)
    greep.style.left = `${b / 2}px`; greep.style.top = `${h / 2}px`
    raakvlak(el, b, h)
    el.onpointerdown = (e) => sleepSticker(e, s, el)
    greep.onpointerdown = (e) => { e.stopPropagation(); rekSticker(e, s, el, greep) }
  }
  werkWegBij()
}
/** Het element zelf heeft zijn punt (0, 0) in het midden van de sticker; dit vlak eromheen vangt de vinger, minstens 64 px. */
function raakvlak(el: HTMLElement, b: number, h: number) {
  const v = document.createElement('span'), w = Math.max(64, b), g = Math.max(64, h)
  v.style.cssText = `position:absolute;left:${-w / 2}px;top:${-g / 2}px;width:${w}px;height:${g}px`; el.prepend(v)
}
function volg(e: PointerEvent, el: Element, beweeg: (e: PointerEvent) => void, los: (e: PointerEvent, gestopt: boolean) => void) {
  e.preventDefault()
  const id = e.pointerId, stop = new AbortController(), o = { signal: stop.signal }
  try { el.setPointerCapture(id) } catch { /* vinger al weg */ }
  addEventListener('pointermove', (m) => { if (m.pointerId === id) beweeg(m) }, o)
  for (const soort of ['pointerup', 'pointercancel'] as const) addEventListener(soort, (m) => { if (m.pointerId === id) { stop.abort(); los(m, soort === 'pointercancel') } }, o)
}
const boven = (e: PointerEvent, doel: HTMLElement) => { const r = doel.getBoundingClientRect(); return e.clientX > r.left - 16 && e.clientX < r.right + 16 && e.clientY > r.top - 16 && e.clientY < r.bottom + 16 }

function kiesSticker(id: number | null) { gekozen = id; for (const [k, el] of knoppen) el.classList.toggle('nu', k === id); werkWegBij() }
function sleepSticker(e: PointerEvent, s: Sticker, el: HTMLElement) {
  if (speelt) return
  kiesSticker(s.id)
  const x0 = e.clientX, y0 = e.clientY, sx = s.x, sy = s.y
  // Bij het slepen naar de vuilbak mag de sticker buiten het beeld gaan; anders blijft zijn midden erin.
  volg(e, $('beeld'), (m) => {
    s.x = Math.min(1, Math.max(0, sx + (m.clientX - x0) / beeld.clientWidth)); s.y = Math.min(1, Math.max(0, sy + (m.clientY - y0) / beeld.clientHeight))
    zetSticker(el, s); $('weg').classList.toggle('raak', boven(m, $('weg')))
  }, (m, gestopt) => { $('weg').classList.remove('raak'); if (!gestopt && boven(m, $('weg'))) gooiWeg(); else stickersVeranderd() })
}
function rekSticker(e: PointerEvent, s: Sticker, el: HTMLElement, greep: HTMLElement) {
  if (speelt) return
  const r = beeld.getBoundingClientRect(), rand = beeld.clientLeft, mx = r.left + rand + s.x * beeld.clientWidth, my = r.top + rand + s.y * beeld.clientHeight
  const a0 = Math.atan2(e.clientY - my, e.clientX - mx), d0 = Math.max(20, Math.hypot(e.clientX - mx, e.clientY - my)), m0 = s.m, r0 = s.r
  volg(e, greep, (m) => {
    s.m = Math.min(1.3, Math.max(.12, m0 * Math.hypot(m.clientX - mx, m.clientY - my) / d0)); s.r = r0 + Math.atan2(m.clientY - my, m.clientX - mx) - a0
    zetSticker(el, s); greep.style.left = `${parseFloat(el.style.width) / 2}px`; greep.style.top = `${parseFloat(el.style.height) / 2}px`
  }, () => { stickersVeranderd() })
}
function stickersVeranderd() { tekenStickers(); void tekenPrent(film[nu]); void bewaarFilm() }
beeld.addEventListener('pointerdown', (e) => { if (e.target === beeld || (e.target as Element).id === 'stickers') kiesSticker(null) })

function vulBak() {
  for (const [id, p] of prenten) {
    const k = document.createElement('button')
    k.setAttribute('aria-label', `Sticker ${p.naam}`); k.innerHTML = '<img alt="">'; k.querySelector('img')!.src = p.url
    k.onclick = () => {
      const st = film[nu]
      if (!st || speelt || filmt) return
      const n = st.stickers.length
      const s: Sticker = { id: volgend++, prent: id, x: .5 + ((n * 37) % 40 - 20) / 100, y: id.startsWith('pop') ? .62 : .5, m: id.startsWith('pop') ? .62 : .36, r: 0 }
      st.stickers.push(s); gekozen = s.id; piep(720); stickersVeranderd()
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) knoppen.get(s.id)?.querySelector('img')!.animate([{ scale: '.3' }, { scale: '1.15' }, { scale: '1' }], { duration: 260, easing: 'ease-out' })
    }
    $('bak').append(k)
  }
}

// --- De filmstrook
async function tekenPrent(st: Stukje | undefined) {
  const doek = st && document.querySelector<HTMLCanvasElement>(`[data-clip="${st.id}"] canvas`)
  if (!st || !doek) return
  const im = new Image(); im.src = st.prent
  try { await im.decode() } catch { return }
  tekenBeeld(doek.getContext('2d')!, doek.width, doek.height, im, im.width, im.height, st.stickers, null)
}
function tekenStrook() {
  $('clips').replaceChildren(...film.map((s, i) => {
    const el = document.createElement('button'), doek = document.createElement('canvas'), b = document.createElement('b')
    el.className = `clip${i === nu ? ' nu' : ''}`; el.dataset.clip = String(s.id); el.setAttribute('aria-label', `Stukje ${i + 1}, ${Math.round(s.duur)} seconden`)
    doek.width = 320; doek.height = 180; b.textContent = `${Math.max(1, Math.round(s.duur))} s`; el.append(doek, b)
    el.onpointerdown = (e) => sleepStukje(e, s, el)
    el.onkeydown = (e) => {
      const naar = film.indexOf(s) + (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0)
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toon(film.indexOf(s)) } else if (naar !== film.indexOf(s) && film[naar]) { verplaats(film.indexOf(s), naar); document.querySelector<HTMLElement>(`[data-clip="${s.id}"]`)?.focus() }
    }
    return el
  }))
  for (const s of film) void tekenPrent(s)
  const n = film.length
  $('leeg').hidden = n > 0; body.classList.toggle('begin', n === 0 && !filmt); $('speel').hidden = n === 0 || filmt; $<HTMLButtonElement>('klaar').disabled = n === 0
  $<HTMLButtonElement>('rec').disabled = n >= MAX_STUKJES && !filmt; $<HTMLInputElement>('bestand').disabled = n >= MAX_STUKJES
  for (const k of $('bak').querySelectorAll('button')) k.disabled = n === 0 || filmt
  werkWegBij()
}
function werkWegBij() { $<HTMLButtonElement>('weg').disabled = film.length === 0 }
function verplaats(van: number, naar: number) { const [s] = film.splice(van, 1); film.splice(naar, 0, s); nu = naar; tekenStrook(); void bewaarFilm() }
function sleepStukje(e: PointerEvent, s: Stukje, el: HTMLElement) {
  if (speelt || filmt) return
  toon(film.indexOf(s))
  // toon() markeert alleen; het element blijft staan, zodat de vinger het vasthoudt.
  const x0 = e.clientX, y0 = e.clientY, van = film.indexOf(s), alle = [...$('clips').children] as HTMLElement[], vakken = alle.map((k) => k.getBoundingClientRect())
  let naar = van
  volg(e, el, (m) => {
    const dx = m.clientX - x0, dy = m.clientY - y0
    if (Math.hypot(dx, dy) < 8 && !el.classList.contains('sleep')) return
    el.classList.add('sleep'); el.style.transform = `translate(${dx}px, ${dy}px) rotate(2deg)`
    const mid = vakken[van].left + vakken[van].width / 2 + dx, stap = alle.length > 1 ? vakken[1].left - vakken[0].left : 0
    naar = van
    vakken.forEach((v, i) => { const m2 = v.left + v.width / 2; if (i > van && mid > m2 - v.width / 3) naar = Math.max(naar, i); if (i < van && mid < m2 + v.width / 3) naar = Math.min(naar, i) })
    alle.forEach((k, i) => { if (k !== el) { k.style.transition = 'transform .15s'; k.style.transform = `translateX(${i > van && i <= naar ? -stap : i < van && i >= naar ? stap : 0}px)` } })
    $('weg').classList.toggle('raak', boven(m, $('weg')))
  }, (m, gestopt) => {
    const sleepte = el.classList.contains('sleep')
    $('weg').classList.remove('raak')
    if (sleepte && !gestopt && boven(m, $('weg'))) { gekozen = null; gooiWeg() } else if (sleepte) { verplaats(van, gestopt ? van : naar); if (naar !== van) piep(520) }
  })
}

/** Eerst de gekozen sticker, anders het gekozen stukje. Wat weg is, kan enkele seconden terug. */
function gooiWeg() {
  const st = film[nu]
  if (!st || speelt || filmt) return
  const vorige = film.map((s) => ({ ...s, stickers: s.stickers.map((x) => ({ ...x })) })), vorigNu = nu
  if (gekozen !== null) { st.stickers = st.stickers.filter((s) => s.id !== gekozen); gekozen = null; stickersVeranderd() } else { film.splice(nu, 1); toon(Math.max(0, Math.min(nu, film.length - 1)), true); void bewaarFilm() }
  piep(260); toonTerug(() => { film = vorige; toon(vorigNu, true); void bewaarFilm() })
}
let terugKlok = 0
function toonTerug(doe: () => void) {
  document.getElementById('ongedaan')?.remove(); clearTimeout(terugKlok)
  const k = document.createElement('button')
  k.id = 'ongedaan'; k.className = 'knop'; k.setAttribute('aria-label', 'Terugzetten'); k.style.cssText = 'position:absolute;left:12px;bottom:12px;right:auto;z-index:3'
  k.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 7L4 12l5 5M4 12h10a5 5 0 0 1 0 10h-2" transform="translate(0 -3)"/></svg>'
  k.onclick = () => { k.remove(); doe() }
  beeld.append(k); terugKlok = window.setTimeout(() => k.remove(), 7000)
}
$('weg').onclick = gooiWeg

/** Toont een stukje stil op zijn eerste beeld. `opnieuw` als de strook zelf veranderde. */
function toon(i: number, opnieuw = false) {
  if (i !== nu || opnieuw) gekozen = null
  nu = i
  const s = film[i]
  for (const v of lagen) { v.pause(); v.classList.remove('aan') }
  if (s) { const v = lagen[0]; if (v.dataset.van !== String(s.id)) { v.src = adres(s); v.dataset.van = String(s.id) } v.currentTime = 0; v.classList.add('aan') }
  if (opnieuw) tekenStrook(); else [...$('clips').children].forEach((k, j) => k.classList.toggle('nu', j === i))
  tekenStickers()
}

// --- Afspelen: twee videolagen om beurten, zodat het volgende stukje al klaarstaat
let speelt: { stop: boolean } | null = null
type Kijk = (v: HTMLVideoElement, s: Stukje, t: number, gedaan: number) => void
async function speelFilm(vanaf: number, kijk?: Kijk): Promise<boolean> {
  const beurt = { stop: false }
  speelt = beurt; body.classList.add('speelt'); $('speel').setAttribute('aria-label', 'Stoppen')
  let laag = 0, gedaan = 0
  const zetKlaar = async (v: HTMLVideoElement, s: Stukje) => {
    if (v.dataset.van !== String(s.id)) { v.src = adres(s); v.dataset.van = String(s.id) }
    v.currentTime = 0
    if (v.readyState < 2) await Promise.race([new Promise((r) => { v.addEventListener('loadeddata', r, { once: true }); v.addEventListener('error', r, { once: true }) }), wacht(4000)])
  }
  try {
    await zetKlaar(lagen[0], film[vanaf])
    for (let i = vanaf; i < film.length && !beurt.stop; i++) {
      const s = film[i], v = lagen[laag], ander = lagen[1 - laag], straks = film[i + 1] ? zetKlaar(ander, film[i + 1]) : null
      nu = i; gekozen = null; tekenStickers(); [...$('clips').children].forEach((k, j) => k.classList.toggle('nu', j === i))
      await v.play(); v.classList.add('aan'); ander.classList.remove('aan')
      await new Promise<void>((goed, fout) => {
        let vorig = -1, stil = performance.now()
        const tik = () => {
          const t = v.currentTime, tijd = performance.now()
          if (t !== vorig) { vorig = t; stil = tijd }
          if (v.error) return fout(new Error('Een stukje kan niet afgespeeld worden'))
          for (const st of s.stickers) { const el = knoppen.get(st.id); if (el) zetSticker(el, st, wiebel(st, gedaan + t)) }
          kijk?.(v, s, t, gedaan + t)
          if (beurt.stop || v.ended || t >= Math.min(MAX_DUUR, s.duur + .4) || tijd - stil > 3000) return goed()
          requestAnimationFrame(tik)
        }
        tik()
      })
      v.pause(); gedaan += s.duur; await straks; laag = 1 - laag
    }
  } finally {
    speelt = null; body.classList.remove('speelt'); $('speel').setAttribute('aria-label', 'Film afspelen')
  }
  return !beurt.stop
}
$('speel').onclick = async () => {
  if (speelt) { speelt.stop = true; return }
  const na = nu
  try { await speelFilm(0) } finally { if (film.length) toon(na >= film.length ? 0 : na) }
}

// --- Filmen
let filmt = false, stroom: MediaStream | null = null, kant: 'environment' | 'user' = 'environment', opname: Opname | null = null, bezig = false
const sluitCamera = () => { stroom?.getTracks().forEach((t) => t.stop()); stroom = null; camera.srcObject = null }
async function startCamera() {
  sluitCamera()
  const s = await openCamera(kant)
  if (!filmt) { s.getTracks().forEach((t) => t.stop()); return }
  stroom = s; camera.srcObject = s
  camera.classList.toggle('spiegel', (s.getVideoTracks()[0].getSettings().facingMode ?? kant) === 'user')
  await camera.play()
}
async function naarFilmen() {
  filmt = true; body.classList.add('filmt'); kiesSticker(null)
  for (const v of lagen) { v.pause(); v.classList.remove('aan') }
  camera.classList.add('aan'); $('terug').hidden = false; $('draai').hidden = false; tekenStrook(); $('leeg').hidden = true
  try { await startCamera() } catch (e) {
    const naam = e instanceof DOMException ? e.name : ''
    uitFilmen()
    meld(naam === 'NotAllowedError' || !navigator.mediaDevices ? 'De camera mag hier nog niet meedoen. Laat ze toe als de browser het vraagt, of kies met de plusknop een filmpje van de tablet.' : `De camera start niet (${naam || foutTekst(e)}). Met de plusknop kan je een filmpje van de tablet kiezen.`)
  }
}
function uitFilmen() {
  filmt = false; sluitCamera(); body.classList.remove('filmt', 'neemtop'); camera.classList.remove('aan'); $('terug').hidden = true; $('draai').hidden = true; $('tel').textContent = ''
  toon(Math.max(0, Math.min(nu, film.length - 1)), true)
}
$('terug').onclick = () => { afgebroken = true; opname?.stop(); uitFilmen() }
$('draai').onclick = async () => { if (opname || bezig) return; bezig = true; kant = kant === 'user' ? 'environment' : 'user'; try { await startCamera() } catch { kant = kant === 'user' ? 'environment' : 'user'; await startCamera().catch(() => uitFilmen()) } finally { bezig = false } }

let afgebroken = false
const ring = document.querySelector<SVGCircleElement>('#ring circle')!
$('rec').onclick = async () => {
  if (opname) { opname.stop(); return }
  if (bezig || speelt) return
  bezig = true; klank()
  try {
    if (!filmt) { await naarFilmen(); return }
    if (!stroom) return
    afgebroken = false
    for (const n of [3, 2, 1]) { $('tel').textContent = String(n); piep(440); await wacht(750); if (afgebroken) return }
    $('tel').textContent = ''
    const bron = stroom, neemt = neemOp(bron, 2_500_000), start = performance.now()
    opname = neemt; body.classList.add('neemtop'); $('draai').hidden = true
    let prent = maakPrent(camera), duur = 0
    const klok = setInterval(() => {
      duur = (performance.now() - start) / 1000; ring.style.strokeDashoffset = String(289 * (1 - duur / MAX_DUUR))
      if (duur > .6 && duur < .85) prent = maakPrent(camera)
      if (duur >= MAX_DUUR) neemt.stop()
    }, 100)
    // Valt de camera weg (een oproep, een andere app), dan houden we wat er al gefilmd is.
    bron.getVideoTracks()[0].addEventListener('ended', () => neemt.stop(), { once: true })
    let blob: Blob
    try { blob = await neemt.klaar } finally { clearInterval(klok); opname = null; ring.style.strokeDashoffset = '289'; body.classList.remove('neemtop') }
    duur = Math.min(MAX_DUUR, (performance.now() - start) / 1000)
    if (afgebroken) return
    if (duur < .5) { $('draai').hidden = false; return }
    voegToe({ id: volgend++, blob, duur, prent, stickers: [] })
    piep(880, .3); uitFilmen()
  } catch (e) { if (filmt) uitFilmen(); meld(`Filmen lukt niet: ${foutTekst(e)}`) } finally { bezig = false }
}
function maakPrent(v: HTMLVideoElement) {
  const d = document.createElement('canvas')
  d.width = 480; d.height = 270
  if (v.videoWidth) tekenBeeld(d.getContext('2d')!, 480, 270, v, v.videoWidth, v.videoHeight, [], null)
  return d.toDataURL('image/jpeg', .8)
}
function voegToe(s: Stukje) { film.push(s); nu = film.length - 1; void bewaarFilm() }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (opname) opname.stop(); else if (filmt && !bezig) uitFilmen(); if (speelt) speelt.stop = true } })

$<HTMLInputElement>('bestand').onchange = async (e) => {
  const veld = e.target as HTMLInputElement, f = veld.files?.[0]
  veld.value = ''
  if (!f) return
  if (f.size > 200e6) { meld('Dit filmpje is te groot. Kies een korter filmpje.'); return }
  try {
    const v = await opnieuwGeopend(f), duur = Math.min(MAX_DUUR, await meet(v) || MAX_DUUR)
    await new Promise<void>((goed) => { const t = setTimeout(goed, 2000); v.onseeked = () => { clearTimeout(t); goed() }; v.currentTime = Math.min(.5, duur / 2) })
    voegToe({ id: volgend++, blob: f, duur, prent: maakPrent(v), stickers: [] }); URL.revokeObjectURL(v.src); toon(nu, true)
  } catch (x) { meld(foutTekst(x)) }
}

// --- Klaar: de film één keer afspelen op een doek en dat opnemen
let uitvoer: { dest: MediaStreamAudioDestinationNode } | null = null
function geluidUit() {
  if (!uitvoer) {
    const a = klank(), dest = a.createMediaStreamDestination()
    for (const v of lagen) { const bron = a.createMediaElementSource(v); bron.connect(dest); bron.connect(a.destination) }
    uitvoer = { dest }
  }
  return uitvoer.dest
}
let laatste: { blob: Blob; naam: string } | null = null
$('klaar').onclick = async () => {
  if (!film.length || speelt || filmt || bezig) return
  bezig = true; toon(0)
  const [B, H] = [1280, 720], doek = document.createElement('canvas'), balk = $('bezig').querySelector('progress')!
  doek.width = B; doek.height = H; balk.value = 0; $('bezig').hidden = false
  const g = doek.getContext('2d', { alpha: false })!, totaal = film.reduce((n, s) => n + s.duur, 0)
  let neemt: Opname | null = null
  try {
    const dest = geluidUit(); await klank().resume()
    const beelden = doek.captureStream(30), mix = new MediaStream([...beelden.getVideoTracks(), ...dest.stream.getAudioTracks()])
    let n = 0, start = 0
    const af = await speelFilm(0, (v, s, t, tt) => {
      if (v.videoWidth) tekenBeeld(g, B, H, v, v.videoWidth, v.videoHeight, s.stickers, tt)
      if (!neemt) { neemt = neemOp(mix, 4_000_000); start = performance.now() }
      n++; balk.value = Math.min(1, tt / totaal)
    })
    const duurde = (performance.now() - start) / 1000
    neemt!.stop(); const blob = await neemt!.klaar
    beelden.getTracks().forEach((t) => t.stop())
    if (!af) { meld('Het maken is gestopt omdat je even weg was. Tik nog eens op het groene vinkje.'); return }
    // Nakijken: opent het toestel zijn eigen bestand, en is het even lang als de film?
    const v = await opnieuwGeopend(blob), lengte = await meet(v), mp4 = blob.type.includes('mp4')
    laatste = { blob, naam: `mijn-film.${mp4 ? 'mp4' : 'webm'}` }
    const weer = $<HTMLVideoElement>('af')
    if (weer.src) URL.revokeObjectURL(weer.src)
    weer.src = v.src
    const goed = Math.abs(lengte - totaal) < 1.5 + film.length * .4 && v.videoWidth === B
    $('cijfers').textContent = `Test voor de ouders: ${goed ? 'gelukt' : 'niet helemaal goed'}. ${mp4 ? 'MP4' : 'WebM'}, ${(blob.size / 1e6).toFixed(1).replace('.', ',')} MB, ${lengte.toFixed(1).replace('.', ',')} s van ${totaal.toFixed(1).replace('.', ',')} s, ${Math.min(30, Math.round(n / duurde))} beelden per seconde.`
    $('uitslag').hidden = false; piep(660); setTimeout(() => piep(990, .3), 160)
  } catch (e) { (neemt as Opname | null)?.stop(); meld(`Er kan geen videobestand gemaakt worden: ${foutTekst(e)}`) } finally { bezig = false; $('bezig').hidden = true; toon(0) }
}
$('sluit').onclick = () => { $<HTMLVideoElement>('af').pause(); $('uitslag').hidden = true }

interface Bewaren { save(o: { filename: string; data: Blob }): Promise<unknown> }
const claude = (window as { claude?: { use(n: string): Promise<Bewaren | null> } }).claude
$('bewaar').onclick = async () => {
  if (!laatste) return
  try {
    if (claude) { const d = await claude.use('downloads'); if (!d) throw new Error('bewaren kan hier niet'); await d.save({ filename: laatste.naam, data: laatste.blob }) } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(laatste.blob); a.download = laatste.naam; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30_000)
    }
  } catch (e) { meld(`De film is niet bewaard: ${foutTekst(e)}`) }
}

// --- Begin
await laadPrenten()
$('leeg').querySelector('img')!.src = prenten.get('pop0')!.url
vulBak()
film = await haal()
volgend = 1 + Math.max(0, ...film.flatMap((s) => [s.id, ...s.stickers.map((x) => x.id)]))
toon(0, true); pas()
body.dataset.klaar = 'ja'
