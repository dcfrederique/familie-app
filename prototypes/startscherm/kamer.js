// De speelgoedkamer: proef van een nieuw startscherm voor de kinderen, met PixiJS (WebGL).
// Alles wat je ziet is geschilderd (webp-bladen); de code laat het bewegen, belicht het en regelt de camera.
(async () => {
  'use strict'
  const $ = (id) => document.getElementById(id)
  const { Application, Container, Sprite, Texture, Rectangle, Text, Graphics, MeshRope, Point } = PIXI

  // ---------- gegevens ----------
  /** Uitsnede per stuk: blad, x, y, breed, hoog. */
  const STUK = {
    tafel: ['taken', 37, 33, 606, 484], speelgoed: ['taken', 733, 0, 555, 532], huiswerk: ['taken', 1379, 96, 635, 391], boeken: ['taken', 66, 544, 564, 480],
    tanden: ['taken', 824, 546, 346, 475], plant: ['taken', 1377, 514, 616, 515], fiets: ['taken', 31, 1039, 621, 476], afwas: ['taken', 700, 1051, 626, 456], pyjama: ['taken', 1404, 1038, 569, 475],
    loco: ['trein', 126, 34, 1086, 677], wiel: ['trein', 1398, 248, 446, 464], wagon: ['trein', 50, 869, 1032, 370], stoom: ['trein', 1136, 852, 438, 332], sein: ['trein', 1641, 749, 361, 501], rail: ['trein', 0, 1328, 2048, 179],
    telraam: ['leren', 1, 88, 512, 649], boek: ['leren', 503, 124, 554, 592], bord: ['leren', 1064, 85, 442, 651], podium: ['leren', 1515, 104, 530, 620],
    memory: ['leren', 1, 915, 486, 443], puzzel: ['leren', 504, 845, 505, 590], pot: ['leren', 1019, 835, 469, 600], kraam: ['leren', 1506, 843, 539, 584],
    paneel: ['knoppen', 27, 45, 874, 556], plank: ['knoppen', 922, 26, 1104, 527], groen: ['knoppen', 13, 671, 637, 294], creme: ['knoppen', 658, 671, 634, 295],
    vink: ['knoppen', 1307, 640, 345, 343], luid: ['knoppen', 1671, 636, 354, 351], schijf: ['knoppen', 11, 1039, 427, 441], zandloper: ['knoppen', 463, 1034, 331, 461],
    brief: ['knoppen', 831, 1086, 450, 352], medaille: ['knoppen', 1643, 1021, 386, 474],
  }
  const TAAK = {
    tafel: ['Tafel dekken', 5], speelgoed: ['Speelgoed opruimen', 5], huiswerk: ['Huiswerk maken', 10], boeken: ['15 minuten lezen', 10], tanden: ['Tanden poetsen', 5],
    plant: ['Plantjes water geven', 5], fiets: ['Fiets binnenzetten', 5], afwas: ['Vaatwasser uitruimen', 5], pyjama: ['Pyjama aandoen', 5],
  }
  const KIND = {
    luca: { naam: 'Luca', leest: true, sterren: 50, taken: ['huiswerk', 'tafel', 'boeken', 'afwas', 'fiets', 'tanden'], bord: '7 × 8' },
    yuna: { naam: 'Yuna', leest: true, sterren: 35, taken: ['tafel', 'huiswerk', 'plant', 'speelgoed', 'tanden'], bord: '8 + 5' },
    feline: { naam: 'Feline', leest: false, sterren: 20, taken: ['speelgoed', 'tafel', 'plant', 'pyjama'], bord: 'A' },
  }
  const HOEK = {
    leren: [['telraam', 'Rekenen', 240], ['boek', 'Lezen', 215], ['bord', 'Schrijven', 240]],
    spelen: [['podium', 'Springland', 235], ['memory', 'Memory', 165], ['puzzel', 'Puzzels', 200]],
  }
  /** De peertjes van de slinger, in punten van de kamer (1600 × 900). */
  const PEER = [[167, 88], [324, 108], [413, 110], [545, 102], [632, 85], [726, 55], [877, 55], [967, 86], [1056, 103], [1198, 110], [1295, 108], [1430, 84]]
  /** Licht per uur: [uur, kamer, buiten, zonnestraal, sterkte straal, lampen, nacht] */
  const LICHT = [
    [6, 0xb9a0c4, 0xc79bb8, 0xffb27a, .25, .35, .35], [8, 0xffe9cf, 0xffe3c8, 0xffcf8a, .62, 0, 0], [12, 0xffffff, 0xffffff, 0xfff0c4, .45, 0, 0], [16, 0xfff4e0, 0xfff2dc, 0xffe0a0, .5, 0, 0],
    [18.5, 0xf2b98f, 0xff9d6b, 0xff9a4e, .6, .3, 0], [20, 0x8a78ae, 0x6a5aa8, 0x8a7dff, .16, .8, .7], [22, 0x5f5a9a, 0x2f3a86, 0x7f9cff, .2, 1, 1],
  ]

  // ---------- hulpjes ----------
  const klem = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, kans = (a = 0, b = 1) => a + Math.random() * (b - a)
  const kleurMix = (a, b, t) => (Math.round(mix(a >> 16, b >> 16, t)) << 16) | (Math.round(mix(a >> 8 & 255, b >> 8 & 255, t)) << 8) | Math.round(mix(a & 255, b & 255, t))
  const uit = (t) => 1 - (1 - t) ** 3, inuit = (t) => t < .5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2, veer = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, recht = (t) => t
  const RUSTIG = matchMedia('(prefers-reduced-motion: reduce)').matches
  let tweens = []
  /** Laat waarden naar een doel lopen; geeft een belofte terug. */
  const loop = (o, doel, duur, ease = uit, wacht = 0) => new Promise((ok) => {
    tweens = tweens.filter((w) => w.o !== o || !Object.keys(doel).some((k) => k in w.doel) || (w.ok(), false))
    tweens.push({ o, doel, van: null, t: -wacht, duur, ease, ok })
  })
  const pauze = (s) => loop({}, {}, s)
  function tweenStap(dt) {
    const nu = tweens
    for (const w of nu) {
      w.t += dt; if (w.t < 0) continue
      if (!w.van) { w.van = {}; for (const k in w.doel) w.van[k] = w.o[k] }
      const p = klem(w.t / w.duur, 0, 1), e = w.ease(p)
      for (const k in w.doel) w.o[k] = mix(w.van[k], w.doel[k], e)
      if (p >= 1) { w.klaar = true; w.ok() }
    }
    tweens = tweens.filter((w) => !w.klaar)
  }

  // ---------- geluid: kleine klanken, zonder bestanden ----------
  let ac = null, geluid = true
  const wek = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch { /* zonder geluid */ } } if (ac?.state === 'suspended') ac.resume() }
  function toon(f, wanneer = 0, duur = .18, soort = 'triangle', luid = .12, naar = f) {
    if (!geluid || !ac || ac.state !== 'running') return
    const t = ac.currentTime + wanneer, o = ac.createOscillator(), g = ac.createGain()
    o.type = soort; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(naar, t + duur)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(luid, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + duur)
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + duur + .02)
  }
  const klank = {
    tik: () => toon(520, 0, .09, 'sine', .14, 760), hop: () => toon(260, 0, .22, 'sine', .14, 620), plof: () => toon(180, 0, .14, 'sine', .25, 90),
    ster: (i = 0) => { toon(880 * 1.122 ** (i % 8), 0, .25, 'triangle', .09); toon(1320 * 1.122 ** (i % 8), .05, .3, 'sine', .06) },
    fluit: () => { for (const d of [0, .32]) { toon(740, d, .24, 'triangle', .09); toon(932, d, .24, 'triangle', .08) } }, tsjoek: () => toon(120, 0, .08, 'square', .025, 70),
    feest: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => toon(f, i * .12, .3, 'triangle', .1)),
  }
  function zeg(tekst) {
    if (!geluid || !window.speechSynthesis) return
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(tekst); u.lang = 'nl-BE'; u.rate = .95; u.voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith('nl')) || null; speechSynthesis.speak(u) } catch { /* stil */ }
  }

  // ---------- laden ----------
  const app = new Application()
  await app.init({ background: 0x3a1f14, antialias: false, resolution: 1, autoDensity: true, preference: 'webgl', powerPreference: 'high-performance', width: innerWidth, height: innerHeight })
  $('doek').appendChild(app.canvas)
  const bladen = ['kamer', 'buiten', 'taken', 'trein', 'leren', 'knoppen', 'robot', 'sjaal', 'maan', 'ster', 'voor1', 'voor2'], T = {}
  let geladen = 0
  const letters = document.fonts.load("800 30px 'Baloo 2'").catch(() => {})
  await Promise.all(bladen.map(async (n) => {
    const b = await createImageBitmap(await (await fetch(`${n}.webp`)).blob(), { premultiplyAlpha: 'premultiply' })
    T[n] = new Texture({ source: new PIXI.ImageSource({ resource: b, alphaMode: 'premultiplied-alpha', autoGenerateMipmaps: true, scaleMode: 'linear' }) })
    $('balk').style.width = `${++geladen / bladen.length * 100}%`
  }))
  await Promise.race([letters, new Promise((ok) => setTimeout(ok, 2500))])
  for (const [n, [b, x, y, w, h]] of Object.entries(STUK)) T[n] = new Texture({ source: T[b].source, frame: new Rectangle(x, y, w, h) })

  /** Zachte lichtvlekken komen uit een klein doekje. */
  const doekje = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return Texture.from(c) }
  T.gloed = doekje(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(.6, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128) })
  T.straal = doekje(256, 256, (c) => {
    // vier banen licht door de ruitjes, breder en vager naar beneden
    c.filter = 'blur(5px)'
    for (const [a, b] of [[.12, .3], [.36, .52]]) { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.16, 'rgba(255,255,255,.45)'); g.addColorStop(.6, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(a * 256, 4); c.lineTo(b * 256, 4); c.lineTo((b * 1.25 + .3) * 256, 250); c.lineTo((a * 1.1 + .22) * 256, 250); c.fill() }
  })
  T.rand = doekje(256, 160, (c) => { const g = c.createRadialGradient(128, 74, 50, 128, 80, 165); g.addColorStop(0, 'rgba(30,8,20,0)'); g.addColorStop(.55, 'rgba(30,8,20,.1)'); g.addColorStop(1, 'rgba(30,8,20,.72)'); c.fillStyle = g; c.fillRect(0, 0, 256, 160) })

  // ---------- bouwstenen ----------
  const prent = (n, h, ax = .5, ay = 1) => { const s = new Sprite(T[n]); s.anchor.set(ax, ay); if (h) s.scale.set(h / T[n].height); return s }
  const licht = (kleur, r) => { const s = new Sprite(T.gloed); s.anchor.set(.5); s.tint = kleur; s.width = s.height = r * 2; s.blendMode = 'add'; return s }
  const schaduw = (b, a = .5) => { const s = new Sprite(T.gloed); s.anchor.set(.5); s.tint = 0x1c0a10; s.alpha = a; s.width = b; s.height = b * .22; return s }
  const letter = (t, maat, kleur = 0x4a2414, extra = {}) => { const s = new Text({ text: t, resolution: 2.5, style: { fontFamily: ['Baloo 2', 'sans-serif'], fontWeight: '800', fontSize: maat, fill: kleur, align: 'center', lineHeight: maat * 1.05, ...extra } }); s.anchor.set(.5); return s }
  const opTik = (o, f) => { o.eventMode = 'static'; o.cursor = 'pointer'; o.on('pointertap', (e) => { e.stopPropagation(); wek(); f() }) }

  // ---------- lagen ----------
  const teksten = new Container(), wereld = new Container(), hud = new Container(), bovenop = new Container()
  app.stage.addChild(wereld, hud, bovenop)
  const buiten = new Container(), kamer = new Container(), schijn = new Container(), vloer = new Container(), lucht = new Container(), voor = new Container()
  wereld.addChild(buiten, kamer, schijn, vloer, lucht, teksten, voor)
  vloer.sortableChildren = true

  // buiten: het landschap, sterren en de maan
  const land = new Sprite(T.buiten); land.anchor.set(.5); land.position.set(798, 330); land.height = 560; land.scale.x = land.scale.y; buiten.addChild(land)
  const hemel = new Container(); buiten.addChild(hemel)
  for (let i = 0; i < 26; i++) { const s = licht(0xfff3c8, kans(3, 8)); s.position.set(kans(610, 990), kans(150, 340)); s.fase = kans(0, 6); hemel.addChild(s) }
  const maan = new Sprite(T.maan); maan.anchor.set(.5); maan.width = maan.height = 78; maan.position.set(905, 232); const maanGloed = licht(0xffe7a8, 120); maanGloed.alpha = .5; maanGloed.position.copyFrom(maan.position); hemel.addChild(maanGloed, maan)
  // de kamer
  const wand = new Sprite(T.kamer); wand.width = 1600; wand.height = 900; kamer.addChild(wand)
  // peertjes
  const peren = PEER.map(([x, y]) => { const c = new Container(); c.position.set(x, y); c.a = 0; c.doel = 0; const g = licht(0xffb347, 95), k = licht(0xfff0b8, 26); c.addChild(g, k); schijn.addChild(c); return c })
  const warm = licht(0xff9a3c, 640); warm.position.set(800, 560); schijn.addChild(warm)
  // zonlicht en stofjes
  const straal = new Sprite(T.straal); straal.position.set(560, 150); straal.width = 980; straal.height = 720; straal.blendMode = 'add'; lucht.addChild(straal)
  const stofjes = Array.from({ length: 34 }, () => { const s = licht(0xffe9b0, kans(2.5, 6)); s.position.set(kans(500, 1250), kans(180, 820)); s.v = kans(4, 12); s.fase = kans(0, 6); lucht.addChild(s); return s })
  // vage voorgrond
  const voor1 = prent('voor1', 400), voor2 = prent('voor2', 230); voor.addChild(voor1, voor2)

  // ---------- het robotje: knipfiguur op een skelet ----------
  function maakRobot() {
    const W = .07, B = .5, px = (v) => v * W, DIJ = 175 * W, SCHEEN = 152 * W, ENKEL = 155 * W, HEUP = 470 * W, BOVENARM = 156 * W
    const D = {
      gewoon: [40, 80, 508, 424, 300, 484, 1.02], blij: [568, 80, 508, 424, 828, 484, 1.02], slaap: [1096, 80, 508, 424, 1356, 484, 1.02], romp: [88, 580, 412, 436, 290, 965, .75], sleutel: [624, 624, 292, 336, 902, 785, .68],
      bovenarm: [1096, 584, 192, 384, 1191, 665, .6], onderarm: [1516, 568, 220, 444, 1625, 620, .68], dij: [76, 1080, 184, 396, 169, 1157, .66], scheen: [360, 1096, 184, 297, 456, 1156, .66], schoen: [592, 1184, 356, 252, 735, 1214, .75],
      ring: [992, 1164, 352, 216, 1168, 1272, .93], antenne: [1700, 50, 260, 458, 1845, 494, .72],
    }
    const tx = {}
    const stuk = (n, ver) => { const [x, y, w, h, ax, ay, s] = D[n]; tx[n] ??= new Texture({ source: T.robot.source, frame: new Rectangle(x * B, y * B, w * B, h * B) }); const p = new Sprite(tx[n]); p.anchor.set((ax - x) / w, (ay - y) / h); p.scale.set(s * W / B); if (ver) p.tint = 0x9c86a6; return p }
    const hang = (x, y, ...k) => { const c = new Container(); c.position.set(x, y); c.addChild(...k); return c }
    const c = new Container(), fig = new Container(), sch = schaduw(74, .55)
    const been = (ver) => ({ schoen: hang(0, 0, stuk('schoen', ver)), scheen: hang(0, 0, stuk('scheen', ver)), dij: hang(0, 0, stuk('dij', ver)) })
    const arm = (x, y, ver) => { const onder = hang(0, BOVENARM, stuk('onderarm', ver)), a = hang(x, y, onder, stuk('bovenarm', ver)); a.onder = onder; return a }
    const bV = been(true), bA = been(false), sleutel = hang(px(-140), px(-150), stuk('sleutel')), armA = arm(px(78), px(-222), true), armV = arm(px(-66), px(-228), false)
    const antenne = hang(px(-26), px(-388), stuk('antenne')), gez = { gewoon: stuk('gewoon'), blij: stuk('blij'), slaap: stuk('slaap') }
    const kop = hang(px(12), px(-374), antenne, gez.gewoon, gez.blij, gez.slaap), lijf1 = hang(0, 0, sleutel, armA), lijf2 = hang(0, 0, stuk('romp')), lijf3 = hang(0, 0, armV, hang(px(4), px(-300), stuk('ring')), kop)
    const SJ = 124 / 13.5                  // het lint is 124 beeldpunten hoog geschilderd en 13,5 punten breed op het skelet
    const ketting = Array.from({ length: 11 }, () => new Point(0, 0)), sjaal = new MeshRope({ texture: T.sjaal, points: ketting }); sjaal.scale.set(1 / SJ)
    fig.addChild(lijf1, bV.schoen, bV.scheen, bV.dij, lijf2, bA.schoen, bA.scheen, bA.dij, lijf3)
    c.addChild(sch, sjaal, fig)
    const r = { c, x: 800, y: 730, schaal: 2.25, kijk: 1, loopt: 0, stand: 'rust', tot: 0, hoog: 0, z: 0, P: { vx: 2, vy: 0, ax: -2, ay: 0, vt: 0, at: 0, aF: 0, eF: .3, aB: 0, eB: .3, lean: 0, kop: 0, zak: 0 }, ant: 0, antv: 0, draai: 1 }
    const poot = (b, hx, hy, x, y, t) => {
      let dx = x - hx, dy = -(ENKEL + y) - hy, d = Math.hypot(dx, dy); const m = DIJ + SCHEEN - .05
      if (d > m) { dx *= m / d; dy *= m / d; d = m }
      const kn = Math.acos(klem((DIJ * DIJ + d * d - SCHEEN * SCHEEN) / (2 * DIJ * d), -1, 1)), a1 = Math.atan2(-dx, dy) - kn, kx = hx - Math.sin(a1) * DIJ, ky = hy + Math.cos(a1) * DIJ
      b.schoen.position.set(hx + dx, hy + dy); b.schoen.rotation = t; b.scheen.position.set(kx, ky); b.scheen.rotation = Math.atan2(-(hx + dx - kx), hy + dy - ky); b.dij.position.set(hx, hy); b.dij.rotation = a1
    }
    let vorigeX = r.x
    r.stap = (dt, t) => {
      const d = { vx: 5, vy: 0, vt: 0, ax: -5, ay: 0, at: 0, aF: .1, eF: .25, aB: -.05, eB: .25, lean: 0, kop: Math.sin(t * 1.25) * .04, zak: 1.2 + Math.sin(t * 2.4) * .7 }
      let snel = 12, gezicht = 'gewoon'
      if (r.tot && t > r.tot) { r.stand = 'rust'; r.tot = 0 }
      if (r.loopt) {
        r.z += dt * 10.5; const s = Math.sin(r.z), k = Math.cos(r.z)
        Object.assign(d, { vx: k * 13, vy: Math.max(0, -s) * 9, vt: -s * .3, ax: -k * 13, ay: Math.max(0, s) * 9, at: s * .3, aF: -k * .95, eF: .7, aB: k * .95, eB: .7, lean: .13, kop: Math.sin(r.z * 2) * .04, zak: 1.5 + Math.abs(k) * 1.6 }); snel = 26; gezicht = 'blij'
      } else if (r.stand === 'zwaai') { d.aF = 2.55 + Math.sin(t * 12) * .38; d.eF = .3; d.kop = -.1; d.lean = -.05; gezicht = 'blij' }
      else if (r.stand === 'wijs') { d.aF = 1.55 + Math.sin(t * 5) * .06; d.eF = .1; d.kop = -.05; d.lean = .08; gezicht = 'blij' }
      else if (r.stand === 'juich') { const q = Math.sin(t * 9); d.aF = 2.8 + q * .2; d.eF = .2; d.aB = 2.6 - q * .2; d.eB = .2; d.zak = 2 + q * 2; d.kop = -.15; gezicht = 'blij'; r.hoog = Math.max(0, Math.sin(t * 6.5)) * 16 }
      else if (r.stand === 'slaap') { d.kop = .22 + Math.sin(t * 1.4) * .05; d.lean = .06; d.zak = 4; gezicht = 'slaap' }
      if (r.stand !== 'juich') r.hoog *= Math.exp(-dt * 12)
      if (gezicht === 'gewoon' && t % 3.7 < .13) gezicht = 'slaap'
      const P = r.P, z = 1 - Math.exp(-dt * snel); for (const k in d) P[k] += (d[k] - P[k]) * z
      for (const g in gez) gez[g].visible = g === gezicht
      const hy = -HEUP + P.zak
      poot(bV, px(46), hy, P.ax, P.ay, P.at); poot(bA, px(-22), hy, P.vx, P.vy, P.vt)
      for (const l of [lijf1, lijf2, lijf3]) { l.position.y = hy; l.rotation = P.lean }
      armA.rotation = -P.aB; armA.onder.rotation = -P.eB; armV.rotation = -P.aF; armV.onder.rotation = -P.eF; kop.rotation = P.kop - P.lean * .45
      sleutel.scale.y = .2 + .8 * Math.abs(Math.cos(t * 1.6))
      const v = klem((r.x - vorigeX) / Math.max(dt, .001) / r.schaal, -200, 200); vorigeX = r.x
      r.antv += (-210 * r.ant - 7 * r.antv - v * r.kijk * .12 + Math.sin(t * 2.1) * 1.6 + r.hoog * .5) * dt; r.ant += r.antv * dt; antenne.rotation = klem(r.ant, -.5, .5) * 1.2
      r.draai += (r.kijk - r.draai) * (1 - Math.exp(-dt * 14)); const kr = Math.abs(r.draai) < .3 ? .3 * (Math.sign(r.draai) || 1) : r.draai
      fig.scale.x = kr; fig.y = -r.hoog; sch.alpha = .55 - r.hoog * .012
      // de sjaal waait achter het robotje aan (punten van staart naar hals)
      const nx = -5 * r.kijk, ny = hy - 22 - r.hoog, wind = klem(Math.abs(v) / 90, 0, 1)
      for (let i = 0; i < 11; i++) { const u = i / 10, p = ketting[10 - i]; p.x = SJ * (nx - r.kijk * u * mix(17, 36, wind) + Math.sin(t * 3 - u * 4) * u * 2); p.y = SJ * (ny + u * mix(26, 5, wind) + Math.sin(t * 7 - u * 6) * u * mix(.8, 3.5, wind)) }
      c.position.set(r.x, r.y); c.scale.set(r.schaal * L.k); c.zIndex = r.y
    }
    r.loopNaar = async (x, duurMax = 1.4) => { const af = Math.abs(x - r.x); if (af < 6) return; r.kijk = Math.sign(x - r.x); r.loopt++; await loop(r, { x }, klem(af / 420, .25, duurMax), (t) => t < .5 ? mix(recht(t), 2 * t * t, .5) : mix(recht(t), 1 - 2 * (1 - t) ** 2, .5)); r.loopt-- }
    r.doe = (stand, s = 1.6) => { r.stand = stand; r.tot = tijd + s }
    return r
  }

  // ---------- toestand ----------
  const L = { k: 1, W: 1440, H: 850, links: 80, rechts: 1520, onder: 880, spoor: 820, taakY: 726, n: 6, ww: 170 }
  const cam = { x: 800, y: 455, z: 1 }, zon = { uur: 10 }
  let tijd = 0, kind = KIND.luca, taken = [], hoek = null, bezig = false, sterren = 0, wijsX = 0, wijsY = 0, geladenTrein = false, ronde = 0
  const trein = new Container(); let wagons = [], wielen = [], loco = null
  const tr = { x: 0, wiebel: 0 }; let vorigeTrein = 0
  const spoor = [0, 1].map((i) => { const s = new Sprite(T.rail); s.anchor.set(0, 0); s.i = i; vloer.addChild(s); return s })
  vloer.addChild(trein)
  const robot = maakRobot(); vloer.addChild(robot.c)
  const stoom = Array.from({ length: 16 }, () => { const s = prent('stoom', 0, .5, .5); s.leven = 9; s.visible = false; vloer.addChild(s); s.zIndex = 2000; return s })
  let stoomNr = 0
  const pufje = (x, y, kracht = 1) => { const s = stoom[stoomNr++ % stoom.length]; Object.assign(s, { leven: 0, vx: kans(-34, -8), vy: kans(-75, -45) * kracht, groot: kans(.13, .21) * kracht, visible: true }); s.position.set(x, y); s.rotation = kans(-.6, .6) }
  const vonken = Array.from({ length: 90 }, () => { const s = new Sprite(T.ster); s.anchor.set(.5); s.leven = 9; s.visible = false; bovenop.addChild(s); return s }); let vonkNr = 0
  /** Sterretjes op het scherm (in beeldpunten). */
  const vonk = (x, y, n, kracht = 1) => { for (let i = 0; i < n; i++) { const s = vonken[vonkNr++ % vonken.length], a = kans(0, 6.28), v = kans(90, 340) * kracht * U; Object.assign(s, { leven: 0, duur: kans(.6, 1.2), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120 * U, vr: kans(-6, 6), groot: kans(.1, .3) * U, visible: true }); s.position.set(x, y) } }

  // ---------- hoeken: leren en spelen ----------
  const dingen = {}
  function maakDing(n, groep, naam) {
    const c = new Container(), s = prent(n, 200), sch = schaduw(T[n].width / T[n].height * 200 * 1.15, .6); sch.y = -4
    const bord = new Container(), kussen = prent('creme', 58, .5, .5), t = letter(naam, 27); kussen.width = Math.max(150, t.width + 56); bord.addChild(kussen, t); bord.y = 26; bord.alpha = 0
    c.addChild(sch, s, bord); c.s = s; c.bord = bord; c.groep = groep; c.naam = naam; c.n = n; c.fase = kans(0, 6); c.sprong = 0; vloer.addChild(c); dingen[n] = c
    opTik(c, () => tikDing(c)); return c
  }
  for (const g in HOEK) for (const [n, naam] of HOEK[g]) maakDing(n, g, naam)
  maakDing('kraam', 'winkel', 'Winkel')
  const krijt = letter('7 × 8', 74, 0xf3f0e2, { fontWeight: '700' }); krijt.position.set(8, -430); krijt.rotation = -.05; dingen.bord.s.addChild(krijt)
  const naambord = {}
  for (const [g, t] of [['leren', 'Leren'], ['spelen', 'Spelen']]) { const c = new Container(), k = prent('creme', 60, .5, .5), l = letter(t, 29); k.width = l.width + 62; c.addChild(k, l); teksten.addChild(c); naambord[g] = c; opTik(c, () => gaNaar(g)) }

  /** Waar elk ding staat: thuis dicht bij de rand, in zijn hoek groot naast elkaar. */
  function plaatsVan(n) {
    const k = L.k, y = L.taakY, l = L.links, r = L.rechts, ruim = klem((L.W - 1190) / 350, 0, 1)
    if (hoek && dingen[n].groep === hoek) { const i = HOEK[hoek].findIndex((d) => d[0] === n), q = kijkplek(hoek), st = L.W / q.z * .3; return [q.x + (i - 1 + (hoek === 'leren' ? -.2 : .2)) * st, q.y + L.H / q.z * .5 - 80, HOEK[hoek][i][2] * Math.min(1, L.H / q.z / 430)] }
    return { telraam: [l + 66 * k, y - 50 * k, 218 * k], bord: [l + (196 + ruim * 70) * k, y - 54 * k, 214 * k], boek: [l + (132 + ruim * 26) * k, y - 20 * k, 148 * k],
      podium: [r - 96 * k, y - 50 * k, 226 * k], kraam: [r - (232 + ruim * 70) * k, y - 58 * k, 186 * k], puzzel: [r - (176 + ruim * 40) * k, y - 22 * k, 104 * k], memory: [r - 50 * k, y - 22 * k, 84 * k] }[n]
  }
  const kijkplek = (g) => { const z = 1.62; const hw = L.W / z / 2, hh = L.H / z / 2; return { x: g === 'leren' ? Math.max(hw + 16, 300) : Math.min(1584 - hw, 1300), y: klem(L.taakY + 34 - hh * .82, hh + 10, 890 - hh), z } }
  const thuisplek = () => ({ x: 800, y: L.onder - L.H / 2, z: 1 })
  function zetDingen(duur = .7) { for (const n in dingen) { const c = dingen[n], [x, y, h] = plaatsVan(n), s = h / 200; loop(c, { x, y }, duur, inuit); loop(c.scale, { x: s, y: s }, duur, inuit); loop(c.bord.scale, { x: .84 / s, y: .84 / s }, duur, inuit); loop(c.bord, { alpha: hoek === c.groep && kind.leest ? 1 : 0 }, duur * .6); c.zIndex = y } }

  async function gaNaar(g) {
    if (bezig || hoek === g) return
    klank.hop(); hoek = g; bezig = true
    zetDingen(.9); toonThuis(!g)
    const q = g ? kijkplek(g) : thuisplek()
    if (g) { robot.y = L.taakY + 8; robot.loopNaar(g === 'leren' ? q.x + L.W / q.z * .4 : q.x - L.W / q.z * .4, 1).then(() => { robot.kijk = g === 'leren' ? -1 : 1; robot.doe('wijs', 2) }) } else naarTaak()
    if (!kind.leest && g) zeg(g === 'leren' ? 'Leren' : 'Spelen')
    await loop(cam, q, RUSTIG ? .01 : 1, inuit); bezig = false
  }
  function toonThuis(aan) {
    loop(trein, { alpha: aan ? 1 : 0 }, .4); for (const s of spoor) loop(s, { alpha: aan ? 1 : 0 }, .4)
    for (const t of taken) if (t.plek === 'vloer') loop(t.c, { alpha: aan ? 1 : 0 }, .35)
    for (const g in naambord) loop(naambord[g], { alpha: aan ? 1 : 0 }, .3)
    for (const n in dingen) if (dingen[n].groep !== hoek) loop(dingen[n], { alpha: aan ? 1 : 0 }, .35)
    for (const n in dingen) if (dingen[n].groep === hoek) loop(dingen[n], { alpha: 1 }, .2)
    ballon.alpha = 0; loop(hudLinks, { y: aan ? 0 : -260 * U }, .5, inuit); terug.eventMode = aan ? 'none' : 'static'; loop(terug, { alpha: aan ? 0 : 1 }, .4)
  }
  async function tikDing(c) {
    if (bezig) return
    if (c.groep !== 'winkel' && hoek !== c.groep) return gaNaar(c.groep)
    klank.tik(); c.sprong = 1; if (!kind.leest) zeg(c.naam)
    bezig = true; const voorCam = { ...cam }
    loop(cam, { x: klem(c.x, 330, 1270), y: c.y - 110, z: cam.z * 1.45 }, .8, inuit); await loop(iris, { a: 1 }, .75, inuit, .15)
    meld(kind.leest ? `Hier gaat ${c.naam} open` : '', c.n); await pauze(1.5); meldBord.visible = false
    Object.assign(cam, voorCam); await loop(iris, { a: 0 }, .5); bezig = false
  }

  // ---------- taken en de trein ----------
  function maakTrein() {
    trein.removeChildren().forEach((c) => c.destroy({ children: true })); wagons = []; wielen = []
    const k = L.k, n = taken.length, hl = 146 * k, bl = hl * 1086 / 677, vrij = L.W - bl - 24
    L.ww = Math.min(196 * k, vrij / n); const totaal = bl + n * L.ww - 8, x0 = 800 - totaal / 2
    const wiel = (o, x, d) => { const w = prent('wiel', d, .5, .5); w.position.set(x, -d / 2); w.d = d; o.addChild(w); wielen.push(w) }
    const sch = schaduw(totaal * 1.06, .55); sch.height = 40 * k; sch.position.set(800, 6); trein.addChild(sch)
    taken.forEach((t, i) => {
      const c = new Container(), lading = new Container(), s = prent('wagon', 0), d = 44 * k; s.scale.set((L.ww + 8 * k) / 1032); s.y = -d * .52
      c.position.set(x0 + (i + .5) * L.ww, 0); c.basis = c.x; c.vloerY = -d * .52 - L.ww * .25; lading.y = c.vloerY; c.lading = lading
      c.addChild(lading, s); wiel(c, -L.ww * .28, d); wiel(c, L.ww * .28, d); trein.addChild(c); wagons.push(c)
    })
    loco = new Container(); const s = prent('loco', hl), d = 62 * k; s.y = -d * .5; loco.addChild(s); wiel(loco, -bl * .31, d); wiel(loco, bl * .02, d * .82); wiel(loco, bl * .3, d * .82); loco.position.set(x0 + n * L.ww + bl / 2 - 6, 0); loco.basis = loco.x; loco.pijp = [bl * .3 - bl * .03, -d * .5 - hl]; trein.addChild(loco)
    opTik(loco, () => { klank.fluit(); for (let i = 0; i < 4; i++) setTimeout(() => pufVanTrein(1.3), i * 120); loop(tr, { wiebel: 1 }, .12).then(() => loop(tr, { wiebel: 0 }, .6)) })
  }
  const pufVanTrein = (kr = 1) => pufje(trein.x + loco.x + loco.pijp[0], trein.y + loco.pijp[1], kr * L.k)
  const maat = (n, m) => { const t = T[n]; return m / Math.max(t.width * .92, t.height) }
  function maakTaken() {
    for (const t of taken) t.c.destroy({ children: true })
    taken = kind.taken.map((n) => {
      const c = new Container(), s = prent(n), sch = schaduw(100, .6), gl = licht(0xffd873, 100); c.addChild(gl, sch, s); vloer.addChild(c)
      const t = { n, naam: TAAK[n][0], ster: TAAK[n][1], c, s, sch, gl, plek: 'vloer', stand: 'te_doen', sprong: 0, fase: kans(0, 6) }; gl.alpha = 0; opTik(c, () => tikTaak(t)); return t
    })
  }
  function plaatsTaken() {
    const n = taken.length, k = L.k, zij = (252 + klem((L.W - 1190) / 350, 0, 1) * 84) * k, st = Math.min(156 * k, (L.W - 2 * zij) / n)
    taken.forEach((t, i) => {
      t.x = 800 + (i - (n - 1) / 2) * st; t.y = L.taakY + (i % 2 ? -14 : 4) * k; t.m = Math.min(st * 1.02, 138 * k); if (t.plek !== 'vloer') return
      t.c.position.set(t.x, t.y); t.c.zIndex = t.y; const s = maat(t.n, t.m); t.s.scale.set(s); t.basis = s; t.sch.width = T[t.n].width * s * 1.15; t.sch.height = 24 * k; t.gl.width = t.gl.height = t.m * 1.9; t.gl.y = -t.m * .45
    })
  }
  const volgende = () => taken.find((t) => t.stand === 'te_doen')
  async function naarTaak() {
    const t = volgende(), r = ronde; robot.y = L.taakY + 10 * L.k
    if (!t) { robot.loopNaar(800); return }
    const kant = t.x > 800 ? -1 : 1; await robot.loopNaar(t.x - kant * (t.m * .5 + 46 * L.k)); if (r !== ronde || hoek || t.stand !== 'te_doen') return
    robot.kijk = kant; robot.doe('wijs', 2.6); ballonToon(t)
  }
  async function tikTaak(t) {
    if (bezig) return
    if (hoek) return
    if (t.stand === 'te_doen') { klank.tik(); t.sprong = 1; openKaart(t); return }
    klank.tik(); t.sprong = 1; zeg(t.stand === 'wacht' ? `${t.naam}. Mama of papa kijkt nog.` : `${t.naam}. Goed gedaan!`)
  }
  async function klaar(t) {
    if (t.stand !== 'te_doen') return
    t.stand = 'wacht'; bezig = true; const r = ronde, w = wagons[taken.indexOf(t)], ballon0 = ballon; ballon0.alpha = 0; hudTekst()
    const kant = t.x > robot.x ? 1 : -1; await robot.loopNaar(t.x - kant * (t.m * .5 + 30 * L.k), .7); if (r !== ronde) return
    robot.kijk = kant; robot.doe('juich', 1.1); klank.hop()
    // het voorwerp springt met een boog op zijn wagon
    const van = { x: t.c.x, y: t.c.y }, naar = { x: trein.x + w.x, y: trein.y + w.vloerY }, b = { p: 0 }, s0 = t.basis, s1 = maat(t.n, Math.min(L.ww * .74, 118 * L.k)); t.plek = 'lucht'; t.c.zIndex = 1500; t.gl.alpha = 0; t.sch.visible = false; t.boog = b
    t.boogStap = () => { const p = b.p; t.c.position.set(mix(van.x, naar.x, p), mix(van.y, naar.y, p) - Math.sin(p * Math.PI) * 170 * L.k); t.c.rotation = Math.sin(p * Math.PI) * .25 * kant; t.basis = mix(s0, s1, p) }
    await loop(b, { p: 1 }, .75, recht); if (r !== ronde) return
    t.plek = 'trein'; w.lading.addChild(t.c); t.c.position.set(0, 0); t.c.rotation = 0; t.sprong = -.8; klank.plof(); loop(w, { y: 7 }, .07).then(() => loop(w, { y: 0 }, .35, veer))
    const q = scherm(naar.x, naar.y - 40); vonk(q.x, q.y, 12, .8)
    t.merk = prent('zandloper', 44 * L.k, .5, .5); t.merk.position.set(L.ww * .3, -L.ww * .78); w.addChild(t.merk); t.merk.basis = t.merk.scale.x
    peertjes(); klank.ster(taken.filter((x) => x.stand !== 'te_doen').length); if (!kind.leest) zeg('Goed zo!')
    if (volgende()) { bezig = false; naarTaak() } else vertrek(r)
  }
  function peertjes() { const deel = taken.length ? taken.filter((t) => t.stand !== 'te_doen').length / taken.length : 0, n = Math.round(deel * PEER.length); peren.forEach((p, i) => { p.doel = i < n ? 1 : 0 }) }
  /** Alles klaar: de trein rijdt naar mama en papa en komt terug met de sterren. */
  async function vertrek(r) {
    robot.loopNaar(800); klank.fluit(); klank.feest(); hudTekst('Alles klaar!'); vonk(app.screen.width / 2, app.screen.height * .35, 40, 1.5); robot.doe('juich', 4)
    for (let i = 0; i < 5; i++) setTimeout(() => pufVanTrein(1.4), i * 150)
    await pauze(1.1); await loop(tr, { x: L.W + 260 }, 2.4, (t) => t ** 2.4); if (r !== ronde) return
    ballonTekst(kind.leest ? 'De trein brengt alles naar mama en papa' : ''); await pauze(1.8); if (r !== ronde) return
    ballon.alpha = 0; keurGoed(true); tr.x = -L.W - 260; vorigeTrein = tr.x; klank.fluit()
    await loop(tr, { x: 0 }, 2.6, uit); if (r !== ronde) return
    robot.doe('juich', 3); await sterrenNaarPot(); bezig = false
  }
  function keurGoed(stil) {
    for (const t of taken) if (t.stand === 'wacht' && t.merk) {
      t.stand = 'gedaan'; const w = wagons[taken.indexOf(t)]; t.merk.destroy(); t.merk = prent('medaille', 62 * L.k, .5, .5); t.merk.position.set(L.ww * .3, -L.ww * .8); w.addChild(t.merk); t.merk.basis = t.merk.scale.x; t.merk.nieuw = true
    }
    if (!stil) sterrenNaarPot()
  }
  async function sterrenNaarPot() {
    const beloftes = []; let i = 0
    for (const t of taken) if (t.merk?.nieuw) {
      t.merk.nieuw = false; const w = wagons[taken.indexOf(t)], q = scherm(trein.x + w.x, trein.y - L.ww * .6), doel = potPlek()
      for (let j = 0; j < 5; j++) { const s = new Sprite(T.ster), n = i++; s.anchor.set(.5); s.scale.set(.36 * U); s.position.set(q.x, q.y); s.alpha = 0; bovenop.addChild(s)
        const b = { p: 0 }, r = ronde, erbij = t.ster / 5; s.stap = () => { const p = b.p; s.alpha = p > 0 ? 1 : 0; s.position.set(mix(q.x, doel.x, p) + Math.sin(p * 3.14) * (j - 2) * 26 * U, mix(q.y, doel.y, p) - Math.sin(p * 3.14) * 90 * U); s.rotation = p * 5 }
        vliegers.add(s); beloftes.push(loop(b, { p: 1 }, .85, inuit, n * .07).then(() => { vliegers.delete(s); s.destroy(); if (r !== ronde) return; sterren += erbij; potTekst(); klank.ster(n); potje.sprong = 1 })) }
    }
    await Promise.all(beloftes)
  }
  const vliegers = new Set()

  // ---------- balk bovenaan ----------
  let U = 1
  const hudLinks = new Container(), hudRechts = new Container(), uithang = new Container(), potje = new Container(); hud.addChild(hudLinks, hudRechts); hudLinks.addChild(uithang)
  const plank = prent('plank', 0, .5, 0), groet = letter('', 40, 0xfff3d6, { stroke: { color: 0x17403f, width: 6, join: 'round' } }), sub = letter('', 24, 0xfff3d6, { fontWeight: '700', stroke: { color: 0x17403f, width: 4, join: 'round' } }); uithang.addChild(plank, groet, sub)
  const potGlas = prent('pot', 0, .5, .5), potSterren = new Container(), potAantal = new Container(), potKussen = prent('creme', 0, .5, .5), potLetter = letter('50', 32); potAantal.addChild(potKussen, potLetter); potje.addChild(potGlas, potSterren, potAantal); potje.sprong = 0
  const brief = new Container(), ik = new Container(); brief.addChild(prent('brief', 74, .5, .5))
  { const kopje = new Sprite(new Texture({ source: T.robot.source, frame: new Rectangle(20, 40, 254, 212) })); kopje.anchor.set(.5); kopje.scale.set(.3); ik.addChild(prent('schijf', 96, .5, .5), kopje) }
  for (const [c, m] of [[ik, 170], [brief, 160], [potje, 230]]) { const d = licht(0x1c0a10, m / 1.35); d.blendMode = 'normal'; d.alpha = .8; c.addChildAt(d, 0) }
  hudRechts.addChild(ik, brief, potje)
  const terug = new Container(); { const pijl = new Graphics().moveTo(10, -20).lineTo(-12, 0).lineTo(10, 20).stroke({ width: 12, color: 0xfff3d6, cap: 'round', join: 'round' }); terug.addChild(prent('schijf', 100, .5, .5), pijl) } terug.alpha = 0; hud.addChild(terug)
  opTik(terug, () => gaNaar(null)); terug.eventMode = 'none'
  opTik(potje, () => { klank.ster(3); potje.sprong = 1; zeg(`Je hebt ${Math.round(sterren)} sterren`) })
  opTik(brief, () => { klank.tik(); brief.sprong = 1; if (!kind.leest) zeg('Berichtje sturen') }); opTik(ik, () => { klank.tik(); ik.sprong = 1; if (!kind.leest) zeg('Ik') })
  opTik(uithang, () => { klank.tik(); zwaai.v += 2.2; const n = taken.filter((t) => t.stand === 'te_doen').length; zeg(`Hoi ${kind.naam}! ${n ? `Nog ${n} ${n === 1 ? 'taak' : 'taken'}.` : 'Alles is klaar!'}`) })
  const zwaai = { a: .05, v: 0 }
  const potPlek = () => ({ x: hudRechts.x + potje.x, y: hudRechts.y + potje.y })
  function hudTekst(vast) { const n = taken.filter((t) => t.stand === 'te_doen').length; groet.text = `Hoi ${kind.naam}!`; sub.text = vast || (n ? `Nog ${n} ${n === 1 ? 'taak' : 'taken'} voor de trein` : 'Alles klaar!'); sub.visible = kind.leest; groet.y = kind.leest ? 100 : 114 }
  function potTekst() {
    potLetter.text = String(Math.round(sterren)); const n = klem(Math.round(sterren / 5), 0, 22)
    while (potSterren.children.length < n) { const i = potSterren.children.length, rij = i < 5 ? 0 : i < 11 ? 1 : i < 17 ? 2 : 3, inRij = [5, 6, 6, 5][rij], j = i - [0, 5, 11, 17][rij], s = new Sprite(T.ster); s.anchor.set(.5); s.scale.set(.25); s.position.set((j - (inRij - 1) / 2) * 15 + (rij % 2) * 2, 36 - rij * 15); s.rotation = i * 1.3; potSterren.addChild(s) }
    while (potSterren.children.length > n) potSterren.removeChildAt(potSterren.children.length - 1).destroy()
  }

  // ---------- ballon, kaart en melding ----------
  const ballon = new Container(), ballonK = prent('creme', 0, .5, 1), ballonT = letter('', 25, 0x4a2414, { wordWrap: true, wordWrapWidth: 270 }), ballonS = prent('luid', 54, .5, .5); ballon.addChild(ballonK, ballonT, ballonS); ballon.alpha = 0; teksten.addChild(ballon); ballon.zIndex = 1800
  let ballonTaak = null; opTik(ballon, () => { if (ballonTaak && ballon.alpha > .5) { zeg(ballonTaak.naam) } })
  function ballonTekst(t) { ballonTaak = null; if (!t) return; ballonT.text = t; ballonT.visible = true; ballonS.visible = false; ballonK.height = ballonT.height + 34; ballonK.width = ballonT.width + 60; ballonT.y = -ballonK.height / 2; ballon.pivot.y = 0; toonBallon() }
  function ballonToon(t) { if (kind.leest) { ballonTekst(taken.every((x) => x.stand === 'te_doen') ? `Zullen we beginnen? ${t.naam}!` : `${t.naam}?`); ballonTaak = t } else { ballonTaak = t; ballonT.visible = false; ballonS.visible = true; ballonK.width = 110; ballonK.height = 78; ballonS.y = -39; toonBallon() } }
  function toonBallon() { ballon.scale.set(.3 * L.k); loop(ballon, { alpha: 1 }, .2); loop(ballon.scale, { x: L.k, y: L.k }, .45, veer) }

  const waas = new Sprite(Texture.WHITE); waas.tint = 0x1d0a12; waas.alpha = 0; waas.visible = false; waas.eventMode = 'static'; waas.on('pointertap', () => sluitKaart())
  const kaart = new Container(); kaart.visible = false; bovenop.addChildAt(waas, 0); bovenop.addChildAt(kaart, 1)
  let kaartTaak = null
  function openKaart(t) {
    kaartTaak = t; bezig = true; kaart.removeChildren().forEach((c) => c.destroy({ children: true })); ballon.alpha = 0
    const p = prent('paneel', 460, .5, .5), v = licht(0xffd873, 190), s = prent(t.n, 0, .5, .5); s.scale.set(maat(t.n, 220)); s.position.set(-158, -8); v.position.set(-158, -8); v.alpha = .55; s.fase = 1; kaart.vang = s
    const luid = new Container(); luid.addChild(prent('luid', 92, .5, .5)); luid.position.set(300, -168); opTik(luid, () => { zeg(t.naam); loop(luid.scale, { x: 1.15, y: 1.15 }, .08).then(() => loop(luid.scale, { x: 1, y: 1 }, .3, veer)) })
    kaart.addChild(p, v, s, luid); p.eventMode = 'static'; p.on('pointertap', (e) => e.stopPropagation())
    const knop = (n, tekst, x, y, h, kleur, f) => { const c = new Container(), k = prent(n, h, .5, .5); c.addChild(k); if (tekst) { const l = letter(tekst, h * .42, kleur); l.y = -1; c.addChild(l) } c.position.set(x, y); opTik(c, f); kaart.addChild(c); return c }
    if (kind.leest) {
      const n = letter(t.naam, 42, 0x4a2414, { wordWrap: true, wordWrapWidth: 270 }); n.position.set(110, -92); kaart.addChild(n)
      const st = new Container(), l = letter(`+${t.ster}`, 38, 0xb5530f), z = new Sprite(T.ster); z.anchor.set(.5); z.scale.set(.52); z.x = 42; l.x = -18; st.addChild(l, z); st.position.set(105, -12); kaart.addChild(st)
      knop('groen', 'Klaar!', 118, 62, 92, 0xffffff, () => { sluitKaart(true); klaar(t) }); knop('creme', 'Nog niet', 118, 136, 54, 0x4a2414, () => sluitKaart())
    } else {
      knop('vink', '', 122, -22, 178, 0, () => { sluitKaart(true); klaar(t) }); for (let i = 0; i < t.ster; i++) { const z = new Sprite(T.ster); z.anchor.set(.5); z.scale.set(.4); z.position.set(122 + (i - (t.ster - 1) / 2) * 42, 104); kaart.addChild(z) } zeg(`${t.naam}. Klaar?`)
    }
    kaart.visible = waas.visible = true; const m = Math.min(app.screen.width / 800, app.screen.height / 540, 1.5 * U); kaart.position.set(app.screen.width / 2, app.screen.height / 2); kaart.scale.set(m * .4); kaart.alpha = 0
    loop(waas, { alpha: .55 }, .25); loop(kaart, { alpha: 1 }, .15); loop(kaart.scale, { x: m, y: m }, .5, veer)
  }
  function sluitKaart(gaDoor) { if (!kaartTaak) return; kaartTaak = null; klank.tik(); if (!gaDoor) bezig = false; kaart.vang = null; loop(waas, { alpha: 0 }, .25).then(() => { if (!kaartTaak) kaart.visible = waas.visible = false }); loop(kaart, { alpha: 0 }, .18); loop(kaart.scale, { x: kaart.scale.x * .7, y: kaart.scale.y * .7 }, .2) }
  const irisVlak = new Sprite(Texture.WHITE); irisVlak.tint = 0x2a120c; irisVlak.alpha = 0; const iris = { a: 0 }
  const meldBord = new Container(); meldBord.visible = false; bovenop.addChild(irisVlak, meldBord)
  function meld(tekst, n) { meldBord.removeChildren().forEach((c) => c.destroy({ children: true })); const s = prent(n, 300, .5, .5); s.y = -40; meldBord.addChild(licht(0xffb75a, 300), s); if (tekst) { const l = letter(tekst, 40, 0xfff3d6); l.y = 160; meldBord.addChild(l) } meldBord.position.set(app.screen.width / 2, app.screen.height / 2); const m = Math.min(1.3 * U, app.screen.height / 480); meldBord.scale.set(m * .6); meldBord.visible = true; loop(meldBord.scale, { x: m, y: m }, .5, veer) }
  const rand = new Sprite(T.rand); app.stage.addChildAt(rand, 1)

  // ---------- maten ----------
  let scherpte = 0
  /** Grootte van een punt in de wereld op het scherm. */
  const S = () => app.screen.width / L.W * cam.z
  const scherm = (x, y) => ({ x: app.screen.width / 2 + (x - kijkX) * S(), y: app.screen.height / 2 + (y - kijkY) * S() })
  let kijkX = 800, kijkY = 455
  function meet() {
    const w = innerWidth, h = innerHeight, a = w / h
    $('draai').style.display = a < 1.15 ? 'grid' : 'none'
    // nooit meer dan ongeveer 3 miljoen beeldpunten tekenen: scherp genoeg op 2800 × 2000, en vlot
    const top = Math.min(window.devicePixelRatio || 1, Math.sqrt(3.0e6 / (w * h)), 2.5); scherpte = scherpte ? Math.min(scherpte, top) : top
    app.renderer.resize(w, h, scherpte)
    L.W = Math.min(1540, 852 * a); L.H = L.W / a; L.k = klem(L.H / 850, .8, 1); L.onder = L.H > 820 ? 886 : mix(800, 886, klem((L.H - 700) / 120, 0, 1))
    L.links = 800 - L.W / 2 + 12; L.rechts = 800 + L.W / 2 - 12; L.spoor = L.onder - 62 * L.k; L.taakY = L.spoor - 100 * L.k
    U = klem(Math.min(w / 1194, h / 760), .6, 2.2)
    const bs = 1130 * L.k / 2048; spoor.forEach((s, i) => { s.scale.set(i ? -bs : bs, bs); s.x = i ? 800 + 2048 * bs : 800 - 2048 * bs; s.x += i ? 0 : 0; s.y = L.spoor - 179 * bs * .24; s.zIndex = L.spoor - 40 })
    trein.y = L.spoor; trein.zIndex = L.spoor
    voor1.position.set(L.links - 34, L.onder + 170 * L.k); voor2.position.set(L.rechts + 6, L.onder + 116 * L.k)
    plank.scale.set(330 / 1104); plank.y = -4; for (const t of [groet, sub]) t.x = 0; sub.y = 0
    uithang.scale.set(U * 1.04); uithang.position.set((172 + 14) * U, -34 * U); sub.y = 134; plank.scale.set(340 / 1104, 340 / 1104 * 1.06)
    hudRechts.position.set(w, 0); hudRechts.scale.set(1)
    potGlas.scale.set(136 / 600); potSterren.y = 8; potKussen.width = 92; potKussen.height = 44; potAantal.y = 70; potje.position.set(-76 * U, 88 * U); brief.position.set(-186 * U, 62 * U); ik.position.set(-290 * U, 64 * U)
    terug.position.set(74 * U, 74 * U); terug.scale.set(U)
    rand.width = irisVlak.width = waas.width = w; rand.height = irisVlak.height = waas.height = h
    for (const [g, x] of [['leren', L.links + (118 + klem((L.W - 1190) / 350, 0, 1) * 30) * L.k], ['spelen', L.rechts - (122 + klem((L.W - 1190) / 350, 0, 1) * 30) * L.k]]) { const c = naambord[g]; c.position.set(x, L.taakY - 274 * L.k); c.scale.set(L.k); c.zIndex = 1200; c.visible = kind.leest }
  }
  function opnieuwPlaatsen() {
    meet(); hudTekst()
    const mee = taken.map((t) => ({ t, merk: t.merk ? (t.stand === 'gedaan' ? 'medaille' : 'zandloper') : null })); for (const { t } of mee) if (t.plek === 'trein') t.c.removeFromParent()
    maakTrein(); plaatsTaken()
    mee.forEach(({ t, merk }, i) => { if (t.plek !== 'trein') return; const w = wagons[i]; w.lading.addChild(t.c); t.basis = maat(t.n, Math.min(L.ww * .74, 118 * L.k)); if (merk) { t.merk = prent(merk, (merk === 'medaille' ? 62 : 44) * L.k, .5, .5); t.merk.position.set(L.ww * .3, -L.ww * .78); t.merk.basis = t.merk.scale.x; w.addChild(t.merk) } })
    zetDingen(.01); robot.y = L.taakY + 10 * L.k; Object.assign(cam, hoek ? kijkplek(hoek) : thuisplek())
  }
  async function start(k, metIntro = true) {
    const r = ++ronde; for (const w of tweens) w.klaar = true; tweens = []; kind = KIND[k]; hoek = null; iris.a = 0; meldBord.visible = false; kaartTaak = null; kaart.visible = waas.visible = false; waas.alpha = 0; robot.loopt = 0; robot.stand = 'rust'; ballon.alpha = 0; hudLinks.y = 0; terug.alpha = 0; terug.eventMode = 'none'
    for (const s of vliegers) s.destroy(); vliegers.clear()
    sterren = kind.sterren; krijt.text = kind.bord; maakTaken(); potTekst(); opnieuwPlaatsen(); peertjes(); trein.alpha = 1; for (const s of spoor) s.alpha = 1; for (const n in dingen) dingen[n].alpha = 1; for (const g in naambord) naambord[g].alpha = 1
    for (const b of document.querySelectorAll('#kinderen button')) b.setAttribute('aria-pressed', b.dataset.k === k)
    if (!metIntro || RUSTIG) { tr.x = 0; robot.x = 800; bezig = false; naarTaak(); return }
    // binnenkomen: van het raam naar de hele kamer, de trein rijdt binnen, het robotje komt zwaaien
    bezig = true; Object.assign(cam, { x: 800, y: 345, z: 1.75 }); tr.x = -L.W; vorigeTrein = tr.x; robot.x = L.links - 160; hud.alpha = 0
    taken.forEach((t, i) => { t.basis0 = t.basis; t.c.alpha = 0; t.c.y -= 260; loop(t.c, { alpha: 1 }, .15, recht, 1.3 + i * .12); loop(t.c, { y: t.y }, .5, (p) => p * p, 1.3 + i * .12).then(() => { if (r === ronde) { t.sprong = -.9; klank.plof() } }) })
    loop(cam, thuisplek(), 2.4, inuit, .3); loop(hud, { alpha: 1 }, .6, uit, 2); loop(tr, { x: 0 }, 3, uit, .3).then(() => { if (r === ronde) klank.fluit() })
    await pauze(1.2); if (r !== ronde) return
    await robot.loopNaar(800 - 60, 1.5); if (r !== ronde) return
    robot.kijk = 1; robot.doe('zwaai', 1.8); if (!kind.leest) zeg(`Hoi ${kind.naam}!`); await pauze(1.5); if (r !== ronde) return
    bezig = false; naarTaak()
  }

  // ---------- elk beeld ----------
  const kleur = (i, a, b, f) => kleurMix(a[i], b[i], f)
  function stap(dt) {
    tijd += dt; const t = tijd; tweenStap(dt)
    // licht
    let i = 0; while (i < LICHT.length - 2 && zon.uur > LICHT[i + 1][0]) i++
    const A = LICHT[i], B = LICHT[i + 1], f = klem((zon.uur - A[0]) / (B[0] - A[0]), 0, 1), kl = kleur(1, A, B, f), nacht = mix(A[6], B[6], f), lamp = mix(A[5], B[5], f)
    wand.tint = kl; vloer.tint = kleurMix(kl, 0xffffff, .36); voor.tint = kl; land.tint = kleur(2, A, B, f); straal.tint = kleur(3, A, B, f); straal.alpha = mix(A[4], B[4], f) * (.92 + Math.sin(t * .7) * .08)
    hemel.alpha = nacht; hemel.visible = nacht > .02; for (const s of hemel.children) if (s.fase) s.alpha = .55 + Math.sin(t * 2 + s.fase) * .4
    let som = 0
    peren.forEach((p, j) => { p.a += (Math.max(p.doel, lamp * .62) - p.a) * (1 - Math.exp(-dt * 5)); const fl = 1 + Math.sin(t * 2.3 + j * 1.7) * .06; p.alpha = p.a * fl; p.visible = p.a > .01; som += p.a })
    warm.alpha = som / 12 * (.1 + nacht * .32); rand.alpha = .55 + nacht * .4
    for (const s of stofjes) { s.y -= s.v * dt; s.x += Math.sin(t * .5 + s.fase) * 6 * dt; if (s.y < 150) s.y = 840; s.alpha = (.25 + .35 * Math.sin(t * 1.3 + s.fase) ** 2) * (nacht > .5 ? 1.3 : 1) }
    // camera: ademt een beetje en volgt de vinger
    const adem = RUSTIG ? 0 : 1, speelX = Math.max(0, 800 - L.W / 2 - 2)
    kijkX = cam.x + klem((Math.sin(t * .23) * 9 + wijsX * 16) * adem / cam.z, -speelX, speelX); kijkY = cam.y + (Math.sin(t * .31) * 2.5 + wijsY * 4) * adem / cam.z
    kijkY = Math.min(kijkY, 900 - L.H / cam.z / 2)
    const s = S(); wereld.scale.set(s); wereld.position.set(app.screen.width / 2 - kijkX * s, app.screen.height / 2 - kijkY * s)
    const dx = kijkX - 800, dy = kijkY - 460; buiten.position.set(dx * .55 + 0, dy * .5); lucht.position.set(-dx * .12, 0); voor.position.set(-dx * .55, -(cam.z - 1) * -260)
    // trein
    trein.x = tr.x; const dv = tr.x - vorigeTrein; vorigeTrein = tr.x; for (const w of wielen) w.rotation += dv / (w.d / 2)
    const v = Math.abs(dv) / Math.max(dt, .001); wagons.forEach((w, j) => { w.x = w.basis + Math.sin(tr.wiebel * 6 + j) * tr.wiebel * 4; w.lading.rotation = Math.sin(t * 14 + j * 2) * klem(v / 900, 0, 1) * .05 })
    loco.scale.y = 1 + Math.sin(t * (v > 20 ? 16 : 4.2)) * (v > 20 ? .012 : .007)
    puf -= dt * (v > 20 ? 1 : .22); if (puf < 0) { puf = v > 20 ? .16 : .5; if (trein.alpha > .5) { pufVanTrein(v > 20 ? 1.1 : .7); if (v > 20) klank.tsjoek() } }
    for (const p of stoom) if (p.visible) { p.leven += dt; const q = p.leven / 1.7; if (q >= 1) { p.visible = false; continue } p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= Math.exp(-dt * .8); p.scale.set(p.groot * (.45 + q * 1.1)); p.alpha = Math.min(1, q * 8) * (1 - q) * .9 * trein.alpha; p.rotation += dt * .3 }
    // taken
    const eerst = volgende()
    for (const x of taken) {
      x.boogStap && x.plek === 'lucht' && x.boogStap(); x.sprong *= Math.exp(-dt * 6)
      const hup = x.plek === 'vloer' && x === eerst && !hoek ? Math.max(0, Math.sin(t * 3.2)) ** 2 * (Math.sin(t * .8) > 0 ? 9 : 2) : 0, p = Math.sin(x.sprong * 9) * x.sprong * .22 + Math.sin(t * 1.8 + x.fase) * .008
      x.s.scale.set(x.basis * (1 - p), x.basis * (1 + p)); x.s.y = -hup * L.k; if (x.plek === 'vloer') x.gl.alpha += ((x === eerst && !hoek ? .5 + Math.sin(t * 3.2) * .16 : 0) - x.gl.alpha) * (1 - Math.exp(-dt * 4))
      if (x.merk) { const g = x.merk.basis; x.merk.scale.set(g * (1 + Math.sin(t * 3 + x.fase) * .05)); x.merk.rotation = x.stand === 'wacht' ? (t * .5 % 1 > .86 ? Math.PI * uit((t * .5 % 1 - .86) / .14) : 0) : Math.sin(t * 2.2 + x.fase) * .1 }
    }
    for (const n in dingen) { const c = dingen[n]; c.sprong *= Math.exp(-dt * 5); const p = Math.sin(c.sprong * 9) * c.sprong * .16 + Math.sin(t * 1.5 + c.fase) * .007, b = 200 / T[c.n].height; c.s.scale.set(b * (1 - p), b * (1 + p)) }
    robot.stap(dt, t); ballon.position.set(klem(robot.x + 20 * L.k, L.links + 345 * L.k, L.rechts - 345 * L.k), robot.y - 196 * L.k + Math.sin(t * 2) * 3)
    // bovenaan
    zwaai.v += (-22 * zwaai.a - 1.3 * zwaai.v + Math.sin(t * 1.1) * .12) * dt; zwaai.a += zwaai.v * dt; uithang.rotation = zwaai.a
    potje.sprong *= Math.exp(-dt * 7); potje.scale.set(U * (1 + potje.sprong * .12)); for (const c of [brief, ik]) { c.sprong = (c.sprong || 0) * Math.exp(-dt * 6); c.scale.set(U * (1 + Math.sin(c.sprong * 9) * c.sprong * .16)) }
    brief.rotation = Math.sin(t * 1.7) * .04
    if (kaart.vang) { kaart.vang.rotation = Math.sin(t * 1.6) * .04; kaart.vang.y = -8 + Math.sin(t * 2.3) * 5 }
    irisVlak.alpha = iris.a; for (const x of vliegers) x.stap()
    for (const p of vonken) if (p.visible) { p.leven += dt; const q = p.leven / p.duur; if (q >= 1) { p.visible = false; continue } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * U * dt; p.rotation += p.vr * dt; p.scale.set(p.groot * (1 - q * q)) }
  }
  let puf = 1, beelden = 0, sinds = performance.now(), traagst = 0, traag = 0
  const handmatig = new URLSearchParams(location.search).has('stil')
  function meetFps(ms) {
    beelden++; traagst = Math.max(traagst, ms); const nu = performance.now(); if (nu - sinds < 1000) return
    const fps = beelden * 1000 / (nu - sinds); if (!$('fps').hidden) $('fps').textContent = `${Math.round(fps)} fps, traagste beeld ${Math.round(traagst)} ms, ${app.canvas.width} × ${app.canvas.height}`
    // blijft het onder 45 beelden per seconde, dan iets minder scherp tekenen
    traag = fps < 45 && document.visibilityState === 'visible' ? traag + 1 : 0; if (traag >= 3 && scherpte > .8) { traag = 0; scherpte = Math.max(.8, scherpte * .82); app.renderer.resize(innerWidth, innerHeight, scherpte) }
    beelden = 0; traagst = 0; sinds = nu
  }
  addEventListener('pointermove', (e) => { doelX = e.clientX / innerWidth * 2 - 1; doelY = e.clientY / innerHeight * 2 - 1 }); let doelX = 0, doelY = 0
  if (handmatig) { app.ticker.stop(); window.proef = { stap: (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) stap(dt) }, render: () => app.render(), start, gaNaar, tikTaak: (i) => openKaart(taken[i]), klaar: (i) => { sluitKaart(true); klaar(taken[i]) }, zon, taken: () => taken, tikDing: (n) => tikDing(dingen[n]), L, app, cam } }
  else app.ticker.add((k) => { wijsX += (doelX - wijsX) * .04; wijsY += (doelY - wijsY) * .04; stap(Math.min(.05, k.deltaMS / 1000)); meetFps(k.elapsedMS) })

  // ---------- proefknoppen ----------
  $('kinderen').innerHTML = Object.entries(KIND).map(([k, v]) => `<button data-k="${k}" id="kind-${k}">${v.naam}</button>`).join('')
  $('kinderen').onclick = (e) => { const k = e.target.dataset.k; if (k) { wek(); start(k) } }
  $('open').onclick = () => { const p = $('paneel'); p.hidden = !p.hidden; $('open').setAttribute('aria-expanded', !p.hidden) }
  $('doek').addEventListener('pointerdown', () => { wek(); if (!$('paneel').hidden) { $('paneel').hidden = true; $('open').setAttribute('aria-expanded', false) } })
  const zetUur = (u) => { zon.uur = u; $('uurtekst').textContent = `Het is ${Math.floor(u)} uur: ${u < 11 ? 'ochtend' : u < 17 ? 'middag' : u < 19.6 ? 'avond' : 'nacht'}` }
  $('uur').oninput = (e) => zetUur(+e.target.value)
  $('goed').onclick = () => { wek(); if (!bezig) keurGoed() }
  $('alles').onclick = async () => { wek(); $('paneel').hidden = true; if (hoek) await gaNaar(null); const r = ronde; while (volgende() && r === ronde) { if (!bezig) klaar(volgende()); await pauze(.2) } }
  $('opnieuw').onclick = () => { wek(); start(Object.keys(KIND).find((k) => KIND[k] === kind)) }
  $('fpsknop').onclick = (e) => { $('fps').hidden = !$('fps').hidden; e.target.setAttribute('aria-pressed', !$('fps').hidden) }
  $('geluid').onclick = (e) => { geluid = !geluid; e.target.setAttribute('aria-pressed', geluid); if (!geluid) window.speechSynthesis?.cancel() }
  $('vol').onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch?.(() => {}) }
  let wachtMaat = 0; addEventListener('resize', () => { clearTimeout(wachtMaat); wachtMaat = setTimeout(() => { scherpte = 0; opnieuwPlaatsen() }, 120) })
  zetUur(10); start('luca'); $('laden').style.opacity = 0; setTimeout(() => $('laden').remove(), 600)
})().catch((e) => { console.error(e); document.getElementById('laden').firstElementChild.textContent = 'De kamer kan hier niet open: ' + (e?.message || e) })
