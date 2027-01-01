// Beelden voor de tien spelletjes (src/assets/spelen/<naam>.webp): naam: [breed, hoog, schaal, tekening, kwaliteit, fijnheid van het schilderen].
/* eslint-disable */
// ---- Hulpjes ----
const lap = (v, x, y, b, h, kleur, mat = 'vilt', k = 0.5) => { // een vlak zonder rand: kleur met de stof erover (loopt door aan de zijkanten)
  const c = v.c; c.save(); c.fillStyle = kleur; c.fillRect(x, y, b, h); c.globalCompositeOperation = 'multiply'
  const q = c.createPattern(v.stof[mat], 'repeat'); q.setTransform(new DOMMatrix().scale(k)); c.fillStyle = q; c.fillRect(x, y, b, h); c.restore()
}
const tekst = (v, t, x, y, maat, kleur = W) => { const c = v.c; c.save(); c.font = `800 ${maat}px 'Baloo 2', 'Nunito', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = maat * 0.16; c.strokeStyle = 'rgba(50,14,20,.55)'; c.strokeText(t, x, y + 1); c.fillStyle = kleur; c.fillText(t, x, y); c.restore() }
const noot = (v, x, y, s) => { v.vorm(cirkel(x, y + 5 * s, 34 * s, 38 * s), { kleur: '#B8743A', mat: 'glad', lijn: 3.4 }); v.vorm(`M${x - 40 * s} ${y - 4 * s}q${2 * s} ${-36 * s} ${40 * s} ${-38 * s}q${38 * s} ${2 * s} ${40 * s} ${38 * s}q${-40 * s} ${14 * s} ${-80 * s} 0z`, { kleur: '#7E4C28', lijn: 3 }); v.steek(`M${x - 28 * s} ${y - 10 * s}q${28 * s} ${9 * s} ${56 * s} 0`, { dik: 1.8 }); v.vorm(blok(x - 5 * s, y - 54 * s, 10 * s, 16 * s, 4 * s), { kleur: '#6A3E20', lijn: 2.6 }) }
DIER.eekhoorn = { k: '#D07A38', b: '#FFE9C8', d: '#9A4C1E' }
const eekhoorn = (v, metNoot = true) => {
  v.vorm('M132 178q54 4 56-54q2-30-10-52q-14-28-40-20q-16 8-10 24q4 10 16 6q10 22-6 48q-16 22-18 44z', { kleur: '#B8602A', mat: 'pluche', haar: 4 })
  v.vorm('M146 166q28-6 26-46q-2-34-20-46', { kleur: '#E9A060', mat: 'pluche', lijn: 0, haar: 2, schaduw: 0, diep: 0.5 })
  for (const s of [1, -1]) { v.vorm(`M${100 + s * 46} 74q${s * 10}-30 ${s * 4}-54q${s * -18} 8 ${s * -30} 34z`, { kleur: '#B8602A', mat: 'pluche', haar: 3 }); v.vorm(`M${100 + s * 41} 66q${s * 5}-16 ${s * 2}-30q${s * -10} 6 ${s * -16} 20z`, { kleur: '#F2B78C', mat: 'pluche', lijn: 0, haar: 1, schaduw: 0 }) }
  tekenDier(v, 'eekhoorn'); oog(v, 80, 94, 8.5); oog(v, 120, 94, 8.5)
  v.vorm('M91 104q9-6 18 0q1 6-9 10q-10-4-9-10z', { kleur: '#4A2A22', mat: 'glad', lijn: 1.4, schaduw: 0.6 }); v.vorm(blok(94, 120, 12, 9, 2), { kleur: '#FFFDF2', mat: 'glad', lijn: 1.4 })
  if (metNoot) noot(v, 100, 156, 0.44)
}
/** Alleen de kop van een pluchen dier. */
const kop = (v, soort, x, y, maat) => {
  const w = new Verf(200, 200, v.s, v.stof); dier(soort)(w); const c = v.c
  const deel = (spiegel, vul) => { c.save(); c.translate(x - maat / 2, y - maat * 0.45); c.scale(maat / 200, maat / 200); if (spiegel) { c.translate(200, 0); c.scale(-1, 1) } const p = new Path2D(); vul(p); c.clip(p); c.drawImage(w.doek, 0, 0, 200, 200); c.restore() }
  // de zijkanten (oren, manen) komen twee keer van links: rechts zit de staart in de weg
  deel(false, (p) => { p.rect(0, 0, 200, 96); p.ellipse(100, 91, 55, 46, 0, 0, 7) }); for (const k of [false, true]) deel(k, (p) => p.rect(0, 94, 50, 34))
}
/** Een pluchen voetballer (220 × 280). armen: 'laag' of 'hoog'; achter = op de rug gezien; benen: -1, 0, 1 (stap) of 'trap'. */
const speler = (soort, trui, nr, { armen = 'laag', achter = false, benen = 0, handschoen } = {}) => (v) => {
  const { k, b } = DIER[soort], P = (d, kleur, o = {}) => v.vorm(d, { kleur, mat: 'pluche', haar: 1.4, ...o })
  if (soort === 'vos') P('M124 196q58 14 60-34q0-18-10-28q-6 22-24 30q-20 8-26 32z', k, { haar: 3 })
  for (const s of [1, -1]) {
    const stap = benen === 'trap' ? (s > 0 ? 1.7 : 0) : benen * s, x = 110 + s * 21, r = benen === 'trap' ? (s > 0 ? -52 : 4) : -s * 3, op = stap * (benen === 'trap' ? 14 : 9), d = [r, x, 200]
    P(blok(x - 13, 192, 26, 56 - Math.max(0, op * 0.6), 12), k, { draai: d }); v.vorm(blok(x - 14, 222 - Math.max(0, op * 0.6), 28, 18, 5), { kleur: W, draai: d, lijn: 2.4 }); v.vorm(cirkel(x + s * 2, 252 - Math.max(0, op * 0.6), 19, 13), { kleur: '#4A3A44', draai: d })
  }
  const arm = (s) => { const hoog = armen === 'hoog', x = 110 + s * 38, d = [hoog ? -s * 132 : -s * 30, x, 136]; P(blok(x - 12, 128, 24, 62, 12), k, { draai: d }); v.vorm(blok(x - 15, 124, 30, 34, 11), { kleur: trui, draai: d }); if (handschoen) v.vorm(cirkel(x, 194, 18, 19), { kleur: handschoen, draai: d }) }
  if (armen === 'laag') { arm(1); arm(-1) }
  v.vorm('M74 196h72l6 26q-22 8-42 2q-20 6-42-2z', { kleur: '#3E4A66' })
  v.vorm('M80 120q30-10 60 0q14 6 14 24l-4 58q-40 10-80 0l-4-58q0-18 14-24z', { kleur: trui }); v.steek('M74 192q36 9 72 0', { dik: 2 }); tekst(v, nr, 110, achter ? 164 : 170, 44)
  if (armen === 'hoog') { arm(1); arm(-1) }
  if (achter) {
    for (const s of [1, -1]) P(`M${110 + s * 48} 70q${s * 6}-34 0-52q${s * -8}-4 ${s * -7} 0q${s * -18} 12 ${s * -28} 26z`, k)
    P('M110 34c34 0 52 18 52 44c0 26-22 42-52 42s-52-16-52-42c0-26 18-44 52-44z', k); v.steek('M110 40q4 36 0 74', { kleur: '#B4551C', dik: 1.6, steek: [4, 3] })
  } else kop(v, soort, 110, 80, 208)
}
const auto = (kleur, streep, nr) => (v) => { // speelgoedauto van bovenaf, rijdt naar boven
  for (const [x, y] of [[8, 34], [92, 34], [8, 132], [92, 132]]) v.vorm(blok(x, y, 20, 40, 8), { kleur: '#4A3A44' })
  v.vorm('M32 8q28-8 56 0q16 6 18 30v124q-2 22-16 26q-30 6-60 0q-14-4-16-26V38q2-24 18-30z', { kleur, mat: 'hout', lijn: 4 })
  v.vorm(blok(50, 6, 20, 180, 4), { kleur: streep, lijn: 0, schaduw: 0, diep: 0.4 })
  v.vorm('M26 66q34-14 68 0l-8 26q-26-8-52 0z', { kleur: '#A9DDEE', mat: 'glad', lijn: 3 }); v.vorm(blok(32, 92, 56, 48, 10), { kleur, mat: 'hout', lijn: 2.4 }); v.vorm('M34 142q26 8 52 0l6 18q-32 8-64 0z', { kleur: '#A9DDEE', mat: 'glad', lijn: 3 })
  for (const x of [28, 92]) v.vorm(cirkel(x, 20, 8), { kleur: '#FFE08A', mat: 'glad', lijn: 2 }); for (const x of [26, 94]) v.vorm(cirkel(x, 180, 6), { kleur: '#E2483C', mat: 'glad', lijn: 1.8 })
  if (nr) { v.vorm(cirkel(60, 116, 21), { kleur: W, lijn: 2.4 }); tekst(v, nr, 60, 119, 30, '#C9362C') }
}
const wolk = (v, x, y, s) => v.vorm(`M${x - 70 * s} ${y + 24 * s}q${-26 * s} ${-6 * s} ${-18 * s} ${-28 * s}q${10 * s} ${-18 * s} ${32 * s} ${-12 * s}q${10 * s} ${-34 * s} ${46 * s} ${-28 * s}q${26 * s} ${4 * s} ${32 * s} ${26 * s}q${28 * s} ${-10 * s} ${40 * s} ${10 * s}q${10 * s} ${24 * s} ${-16 * s} ${32 * s}z`, { kleur: '#FFFBF0', mat: 'pluche', haar: 5, lijn: 2.6 })
const struik = (v, x, y, s, kleur = '#5E9A44') => { for (const [a, b, r] of [[-34, 6, 30], [34, 8, 28], [0, -10, 40]]) v.vorm(cirkel(x + a * s, y + b * s, r * s, r * s * 0.9), { kleur, mat: 'pluche', haar: 4 }) }
const madelief = (v, x, y, s, kleur) => { for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; v.vorm(cirkel(x + Math.cos(a) * 14 * s, y + Math.sin(a) * 14 * s, 10 * s), { kleur, lijn: 2.2 * s, schaduw: 0.5 }) } v.knoop(x, y, 9 * s, Y) }
const E = 100 // eten: 100 × 100
const eten = (f) => [E, E, 1.6, f]
const plaat = (v) => { v.vorm(cirkel(120, 134, 108, 30), { kleur: '#E9EEF2', mat: 'glad' }); v.vorm(cirkel(120, 130, 82, 19), { kleur: '#FFFFFF', mat: 'glad', lijn: 1.4, schaduw: 0 }) }
const schaal = (v, vulling) => { v.vorm('M24 66q4 90 96 92q92-2 96-92z', { kleur: B, mat: 'glad', lijn: 4 }); v.steek('M36 96q10 44 84 46q74-2 84-46', { dik: 2.4, steek: [8, 6] }); v.vorm(cirkel(120, 66, 97, 24), { kleur: '#5F9CD6', mat: 'glad' }); v.vorm(cirkel(120, 68, 84, 18), { kleur: vulling, lijn: 2 }) }

const SPEL = {
  // Memory: de rug in rood vilt met een ster, de voorkant in crème papier met een stiksel.
  'kaart-rug': [200, 200, 1.3, (v) => {
    v.vorm(blok(9, 7, 182, 182, 30), { kleur: '#C9443A', lijn: 4 }); v.steek(blok(21, 19, 158, 158, 21), { dik: 2.4, steek: [8, 6] })
    v.vorm(ster5(100, 98, 52), { kleur: '#F2B632', lijn: 3 }); v.steek(ster5(100, 98, 40), { dik: 1.8 })
    for (const [x, y] of [[44, 42], [156, 42], [44, 154], [156, 154]]) v.knoop(x, y, 9, '#FFE2A0')
  }],
  'kaart-voor': [200, 200, 1.3, (v) => { v.vorm(blok(9, 7, 182, 182, 30), { kleur: '#FFF1D2', lijn: 4, diep: 0.5 }); v.steek(blok(20, 18, 160, 160, 22), { kleur: '#C9443A', dik: 2.2, steek: [8, 6] }) }],
  // Vilt om in te kleuren (grijs, loopt aan alle kanten door): Racen en Penalty's leggen het over hun velden.
  vilt: [260, 260, 1, (v) => { const c = v.c; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(v.stof.vilt, 0, 0, v.doek.width, v.doek.height); c.restore() }],
  // Vier op een rij
  'rij-noot': [120, 120, 1.2, (v) => { v.vorm(cirkel(60, 59, 51), { kleur: '#C07F3E', lijn: 4 }); v.steek(cirkel(60, 59, 42), { dik: 2, steek: [6, 5] }); for (const [x, y, r] of [[42, 46, 6], [72, 38, 5], [78, 66, 6.5], [52, 76, 6], [62, 56, 4]]) v.vorm(cirkel(x, y, r), { kleur: '#7A4420', mat: 'glad', lijn: 1.6 }) }],
  'rij-mandarijn': [120, 120, 1.2, (v) => { v.vorm(cirkel(60, 60, 51, 49), { kleur: '#F08A2A', lijn: 4 }); for (const d of ['M60 30v62', 'M44 34q-20 28 2 56', 'M76 34q20 28-2 56']) v.steek(d, { kleur: '#FFD9A0', dik: 2, steek: [5, 5] }); v.vorm('M60 28q6-20 32-16q-6 22-32 16z', { kleur: G, lijn: 3 }); v.vorm(cirkel(59, 27, 6), { kleur: '#5E7F2E', lijn: 2 }) }],
  'rij-gat': [120, 120, 1.2, (v) => { const c = v.c; const ring = (r, k, a = 1) => { c.globalAlpha = a; c.fillStyle = k; c.beginPath(); c.arc(60, 60, r, 0, 7); c.fill(); c.globalAlpha = 1 }; ring(54, LIJN); ring(50, '#2B7E78'); ring(48, '#7FC4B4', 0.5); ring(46, '#3B1811'); const g = c.createRadialGradient(60, 74, 8, 60, 60, 46); g.addColorStop(0, '#A8683A'); g.addColorStop(1, '#5A2C18'); c.fillStyle = g; c.beginPath(); c.arc(60, 61, 43, 0, 7); c.fill() }],
  eekhoorn: [200, 200, 1.4, (v) => eekhoorn(v)],
  // Doolhof
  noot: [100, 110, 1.2, (v) => noot(v, 50, 58, 1)],
  herfstboom: [200, 220, 1.3, (v) => {
    v.vorm('M82 214q8-30 4-70h28q-4 40 4 70q-18 6-36 0z', { kleur: '#8A5630', mat: 'hout', lijn: 4 })
    for (const [x, y, r, k] of [[52, 104, 42, R], [148, 104, 42, Y], [66, 60, 42, O], [136, 58, 42, '#E2652E'], [100, 100, 48, O], [100, 44, 38, Y]]) v.vorm(cirkel(x, y, r, r * 0.92), { kleur: k, mat: 'pluche', haar: 5 })
    v.vorm(cirkel(100, 120, 27, 30), { kleur: '#8A5630', mat: 'hout', lijn: 4 }); v.vorm(cirkel(100, 122, 18, 21), { kleur: '#3B1B12', lijn: 1.4, schaduw: 0 }); v.vorm(ster5(100, 74, 12), { kleur: '#FFF1B0', lijn: 2 })
  }],
  // Racen
  'race-rood': [120, 196, 1.3, auto('#DA4338', W, '8')], 'race-groen': [120, 196, 1.1, auto('#5FA046', Y)], 'race-blauw': [120, 196, 1.1, auto('#3F83C0', '#A9DDEE')],
  'race-kegel': [120, 120, 1.1, (v) => { v.vorm(blok(12, 84, 96, 24, 9), { kleur: '#D9632A' }); v.vorm('M50 16q10-8 20 0l22 72q-32 12-64 0z', { kleur: O, lijn: 3.6 }); v.vorm('M42 44q18 7 36 0l6 18q-24 9-48 0z', { kleur: W, lijn: 1.6, schaduw: 0 }) }],
  'race-olie': [140, 110, 1.1, (v) => { v.vorm('M20 56q-6-34 34-36q18-20 44-4q34 0 28 34q14 30-20 38q-24 18-46 4q-38 4-40-36z', { kleur: '#4A3452', mat: 'glad', lijn: 3.6 }); v.streep('M46 44q16-14 34-8', '#C99AE0', 6, 0.6); v.streep('M84 74q16 0 22-14', '#7FC4D8', 5, 0.5) }],
  'race-ster': [120, 120, 1.1, (v) => { gloed(v, 60, 60, 60); v.vorm(ster5(60, 60, 46), { kleur: Y, lijn: 3.6 }); v.steek(ster5(60, 60, 34), { dik: 2 }) }],
  'race-struik': [150, 120, 1.1, (v) => { struik(v, 75, 64, 1); v.knoop(58, 58, 7, R); v.knoop(94, 66, 7, Y) }],
  'race-boom': [150, 150, 1.1, (v) => { v.vorm(cirkel(75, 73, 60), { kleur: '#4F8E48', mat: 'pluche', haar: 6 }); v.vorm(cirkel(72, 68, 40), { kleur: '#6BAA52', mat: 'pluche', haar: 5, lijn: 0, schaduw: 0.4 }); v.vorm(cirkel(69, 64, 20), { kleur: '#8CC266', mat: 'pluche', haar: 4, lijn: 0, schaduw: 0.3 }) }],
  'race-bloem': [60, 60, 1.1, (v) => madelief(v, 30, 30, 1, ROZE)],
  // Penalty's
  bal: [120, 120, 1.3, (v) => { const w = new Verf(200, 200, v.s, v.stof); DING.penalty(w); v.c.imageSmoothingQuality = 'high'; v.c.drawImage(w.doek, 0, 0, 120, 120) }],
  'keeper-beer': [220, 280, 1.1, speler('beer', O, '1', { handschoen: Y })], 'keeper-beer-duik': [220, 280, 1.1, speler('beer', O, '1', { armen: 'hoog', handschoen: Y })],
  'keeper-leeuw': [220, 280, 1.1, speler('leeuw', G, '1', { handschoen: R })], 'keeper-leeuw-duik': [220, 280, 1.1, speler('leeuw', G, '1', { armen: 'hoog', handschoen: R })],
  'spits-links': [220, 280, 1.1, speler('vos', '#C9362C', '9', { achter: true, benen: -1 })], 'spits-rechts': [220, 280, 1.1, speler('vos', '#C9362C', '9', { achter: true, benen: 1 })], 'spits-trap': [220, 280, 1.1, speler('vos', '#C9362C', '9', { achter: true, benen: 'trap' })],
  roos: [140, 140, 1.1, (v) => { gloed(v, 70, 70, 70); v.vorm(cirkel(70, 70, 54), { kleur: Y, lijn: 3.6 }); v.vorm(cirkel(70, 70, 42), { kleur: '#D8443A', lijn: 2 }); v.vorm(ster5(70, 70, 30), { kleur: Y, lijn: 2.6 }) }],
  publiek: [720, 100, 1, (v) => { ['hond', 'konijn', 'dino', 'olifant', 'aap', 'uil', 'pinguin', 'kat'].forEach((s, i) => { v.vorm(`M${10 + i * 90} 100q4-34 35-36q31 2 35 36z`, { kleur: [R, Y, B, O, G, P, ROZE, TEAL][i] }); kop(v, s, 45 + i * 90, 46, 92) }) }],
  // Touwspringen: de speelplaats (grond op 470 van 820)
  speelplaats: [1500, 820, 0.8, (v) => {
    lap(v, 0, 0, 1500, 600, '#8CCBE6'); const g = v.c.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(40,110,170,.35)'); g.addColorStop(1, 'rgba(255,240,205,.5)'); v.c.fillStyle = g; v.c.fillRect(0, 0, 1500, 600)
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; v.vorm(blok(1011, 341, 18, 28, 8), { kleur: '#F6C95A', draai: [(a * 180) / Math.PI, 1020, 430], lijn: 2.6 }) } v.vorm(cirkel(1020, 430, 44), { kleur: Y, lijn: 4 }); v.steek(cirkel(1020, 430, 35), { dik: 2.4, steek: [8, 6] })
    wolk(v, 540, 420, 0.7); wolk(v, 1290, 400, 0.8); wolk(v, 230, 390, 0.8); wolk(v, 480, 270, 0.7); wolk(v, 210, 190, 1); wolk(v, 1300, 220, 1); wolk(v, 760, 130, 0.9); wolk(v, 1130, 60, 0.6); wolk(v, 420, 60, 0.6)
    v.vorm('M-20 640V540q160-70 340-20q200-80 420-6q220-80 420-4q190-50 380 26v110z', { kleur: '#8DBB5C', lijn: 4 }); v.steek('M-10 556q160-66 330-18q200-76 420-6q220-76 420-4q190-46 350 22', { dik: 3, steek: [10, 8] })
    for (let x = 10; x < 1500; x += 62) v.vorm(`M${x} 560l22-20l22 20v130h-44z`, { kleur: '#E9C48E', mat: 'hout', lijn: 3.4 }); for (const y of [582, 640]) v.vorm(blok(-10, y, 1520, 17, 5), { kleur: '#D9A866', mat: 'hout', lijn: 3 })
    for (const [x, s] of [[120, 1.3], [560, 0.9], [960, 0.9], [1400, 1.3]]) struik(v, x, 652, s); for (const [x, y, k] of [[96, 640, R], [150, 656, ROZE], [566, 640, Y], [950, 646, ROZE], [1380, 636, Y], [1430, 654, R]]) madelief(v, x, y, 0.8, k)
    v.vorm(blok(-30, 676, 1560, 200, 14), { kleur: '#6FAE4C', lijn: 4 }); v.steek('M0 694h1500', { dik: 3, steek: [10, 8] }); for (const [x, y, k] of [[260, 750, W], [420, 790, ROZE], [1090, 760, W], [1260, 795, Y], [60, 780, Y]]) madelief(v, x, y, 0.8, k)
  }, 0.82, 1],
  // Koken
  'eten-ei': eten((v) => { v.vorm('M50 10c20 0 32 26 32 46c0 20-14 34-32 34s-32-14-32-34c0-20 12-46 32-46z', { kleur: '#FFF3DC', mat: 'glad' }) }),
  'eten-melk': eten((v) => { v.vorm('M26 34l14-22h20l14 22v54q-24 6-48 0z', { kleur: '#FBFBF6' }); v.vorm(blok(38, 6, 24, 12, 4), { kleur: B, lijn: 2.4 }); v.vorm('M27 50q23 6 46 0v24q-23 6-46 0z', { kleur: B, lijn: 1.6, schaduw: 0 }); v.steek('M30 56q20 5 40 0', { dik: 1.6 }) }),
  'eten-bloem': eten((v) => { v.vorm('M22 26q28-10 56 0l6 60q-34 8-68 0z', { kleur: '#F0DDB6' }); v.vorm('M20 22q30-14 60 0l-4 12q-26-8-52 0z', { kleur: '#E2C48C', lijn: 2.4 }); v.steek('M26 78q24 6 48 0', { kleur: '#B07A3E', dik: 2 }); v.streep('M50 44v26M50 54q-10-2-10-10M50 54q10-2 10-10M50 64q-10-2-10-10M50 64q10-2 10-10', '#B07A3E', 3) }),
  'eten-boter': eten((v) => { v.vorm(cirkel(50, 74, 44, 13), { kleur: '#E9EEF2', mat: 'glad' }); v.vorm('M18 42l12-10h52v28l-10 12H18z', { kleur: '#F8DC6C', mat: 'glad' }); v.streep('M18 42h54v30M72 42l10-10', '#C99A2C', 2.2) }),
  'eten-suiker': eten((v) => { for (const [x, y] of [[8, 50], [52, 50], [30, 12]]) { v.vorm(blok(x, y, 40, 38, 6), { kleur: '#FFFDF6', mat: 'glad' }); v.streep(`M${x + 8} ${y + 30}h24`, '#D8CDBD', 2) } }),
  'eten-tomaat': eten((v) => { v.vorm(cirkel(50, 56, 38, 34), { kleur: '#E0402F', mat: 'glad' }); v.vorm('M50 32q-12-14-24-6q6 10 18 8q-6 10 2 16q8-4 6-14q10 8 22 0q-6-12-24-4z', { kleur: G, lijn: 2.4 }); v.vorm(blok(47, 14, 7, 18, 3), { kleur: '#4E8436', lijn: 2 }) }),
  'eten-kaas': eten((v) => { v.vorm('M8 58L74 24q18 8 18 32v24q-42 8-84 2z', { kleur: '#F6C63C' }); v.streep('M9 58q42 6 82-2', '#C98F1E', 2.4); for (const [x, y, r] of [[30, 72, 7], [58, 70, 5], [76, 72, 6], [66, 42, 6]]) v.vorm(cirkel(x, y, r, r * 0.8), { kleur: '#D9981E', lijn: 1.4, schaduw: 0 }) }),
  'eten-deeg': eten((v) => { v.vorm('M12 66q-4-30 26-32q12-14 30-2q26 2 22 34q-4 20-40 20t-38-20z', { kleur: '#F3D6A4' }); v.streep('M30 56q10-8 20 0q10 8 20 0', '#C79858', 3) }),
  'eten-champignon': eten((v) => { v.vorm('M38 50h24l4 34q-16 8-32 0z', { kleur: '#F7E8CE' }); v.vorm('M8 54q2-42 42-42t42 42q-42 12-84 0z', { kleur: '#B87844' }); for (const [x, y, r] of [[32, 34, 6], [56, 26, 5], [70, 42, 6]]) v.vorm(cirkel(x, y, r), { kleur: '#F7E8CE', lijn: 1.4, schaduw: 0 }) }),
  'eten-paprika': eten((v) => { for (const [x, r] of [[30, 20], [70, 20], [50, 20]]) v.vorm(cirkel(x, 58, r, 32), { kleur: '#5FA83F', mat: 'glad', schaduw: 0.4 }); v.vorm('M46 30q-2-14 6-22l8 5q-6 7-4 17z', { kleur: '#3E7A2C', lijn: 2.4 }) }),
  'eten-banaan': eten((v) => { v.vorm('M16 18q2 44 40 58q20 6 34-6q-2-10-10-8q-32 2-50-46z', { kleur: '#F7CE3E' }); v.vorm(blok(14, 10, 14, 12, 4), { kleur: '#8A5A2E', lijn: 2 }); v.steek('M24 32q12 32 44 40', { kleur: '#C98F1E', dik: 1.8 }) }),
  'eten-aardbei': eten((v) => { v.vorm('M14 34q36-18 72 0q-4 36-36 58q-32-22-36-58z', { kleur: '#E23B3B' }); v.vorm('M50 30q-20 14-32 2q10-14 26-12l6-12l6 12q16-2 26 12q-12 12-32-2z', { kleur: G, lijn: 2.4 }); for (const [x, y] of [[34, 48], [52, 50], [68, 46], [42, 64], [60, 64], [51, 77]]) v.vorm(cirkel(x, y, 2.6, 3.4), { kleur: '#FFE59A', lijn: 0, schaduw: 0 }) }),
  'eten-appel': eten((v) => { v.vorm('M50 34q-14-12-28-2q-16 14-6 40q10 22 24 20q8-3 10-3t10 3q14 2 24-20q10-26-6-40q-14-10-28 2z', { kleur: '#D93A34', mat: 'glad' }); v.vorm('M47 34q0-14 8-22l6 4q-7 8-6 18z', { kleur: '#7A4A28', lijn: 2 }); v.vorm('M58 22q12-14 28-6q-10 14-28 6z', { kleur: G, lijn: 2.4 }) }),
  'eten-druiven': eten((v) => { v.vorm(blok(46, 6, 8, 20, 3), { kleur: '#7A4A28', lijn: 2 }); for (const [x, y] of [[28, 34], [50, 32], [72, 34], [38, 52], [61, 52], [50, 71]]) v.vorm(cirkel(x, y, 14), { kleur: '#8E5DB2', mat: 'glad', lijn: 2.4 }); v.vorm('M54 18q14-12 26-2q-10 14-26 2z', { kleur: G, lijn: 2.4 }) }),
  'eten-kers': eten((v) => { for (const [d, k] of [['M30 64q8-34 32-50q2 30 10 46', LIJN]]) { v.streep(d, k, 7); v.streep(d, '#6E9A3C', 3.4) } v.vorm('M62 14q14-12 28 0q-12 12-28 0z', { kleur: G, lijn: 2.4 }); for (const [x, y] of [[29, 72], [72, 68]]) v.vorm(cirkel(x, y, 18), { kleur: '#CC2B33', mat: 'glad' }) }),
  'eten-wortel': eten((v) => { for (const r of [-24, 0, 24]) v.vorm('M50 32q-10-14 0-28q10 14 0 28z', { kleur: G, draai: [r, 50, 34], lijn: 2.4 }); v.vorm('M32 34q18-12 36 0q0 32-18 60q-18-28-18-60z', { kleur: '#EE8130' }); for (const d of ['M36 46h12', 'M52 58h11', 'M40 70h9']) v.streep(d, '#B4551C', 2.4) }),
  'eten-ui': eten((v) => { v.vorm('M50 8q4 18 22 30q22 20 10 40q-10 14-32 14t-32-14q-12-20 10-40q18-12 22-30z', { kleur: '#C98A48', mat: 'glad' }); for (const d of ['M50 24v64', 'M42 32q-20 24-6 54', 'M58 32q20 24 6 54']) v.streep(d, '#8E5428', 2.2, 0.8) }),
  'eten-aardappel': eten((v) => { v.vorm('M10 58q0-30 34-34q46-4 46 28q-4 32-42 32q-36 0-38-26z', { kleur: '#CFA268' }); for (const [x, y] of [[32, 50], [56, 42], [66, 62], [42, 68]]) v.streep(`M${x - 3} ${y}q3 3 6 0`, '#7E5428', 2.6) }),
  'eten-prei': eten((v) => { for (const r of [-16, 16, 0]) v.vorm('M38 50q-6-30 12-46q18 16 12 46z', { kleur: r ? '#4E8E3C' : '#74B050', draai: [r, 50, 56], lijn: 2.6 }); v.vorm('M37 44q13-6 26 0v42q-13 8-26 0z', { kleur: '#F6F4DC' }); v.streep('M45 50v34M55 50v34', '#B9CC92', 2.2); v.streep('M42 91l-3 6M50 92v6M58 91l3 6', '#8A6A3E', 2) }),
  'eten-chocolade': eten((v) => { v.vorm(blok(18, 10, 64, 78, 7), { kleur: '#7A4628', mat: 'glad' }); for (const x of [24, 52]) for (const y of [16, 39]) v.vorm(blok(x, y, 24, 19, 4), { kleur: '#8E5630', mat: 'glad', lijn: 1.4, schaduw: 0.4 }); v.vorm('M16 60l10 5l10-5l10 5l10-5l10 5l10-5l8 4v26q-34 6-68 0z', { kleur: R, lijn: 2.6 }); v.steek('M22 80h56', { dik: 1.8 }) }),
  'gerecht-pannenkoeken': [240, 170, 1.7, (v) => { plaat(v); for (const [y, x] of [[118, 0], [102, 3], [86, -3], [70, 1]]) v.vorm(cirkel(120 + x, y, 74, 19), { kleur: '#E4A754', lijn: 3.4 }); v.vorm('M66 66q54-20 108 0q2 18-6 34q-8 6-10-6q-2-12-10-6q-4 40-14 36q-8-4-6-28q-10-6-18 0q-2 20-10 18q-8-2-6-22q-10-8-14 2q-10 12-14-6z', { kleur: '#9A5520', mat: 'glad', lijn: 2 }); v.vorm(blok(100, 46, 40, 22, 5), { kleur: '#F9E07A', mat: 'glad' }) }],
  'gerecht-pizza': [240, 170, 1.7, (v) => { plaat(v); v.vorm(cirkel(120, 94, 104, 50), { kleur: '#E2A452', lijn: 4 }); v.vorm(cirkel(120, 90, 86, 38), { kleur: '#D8443A', lijn: 1.6, schaduw: 0 }); v.vorm('M50 86q10-26 50-28q30-10 56 6q34 4 36 26q-2 26-46 32q-40 8-66-4q-28-8-30-32z', { kleur: '#F8D66A', lijn: 1.4, schaduw: 0.5 }); for (const [x, y] of [[80, 84], [126, 70], [162, 90], [118, 106]]) v.vorm(cirkel(x, y, 15, 9.5), { kleur: '#D93A2E', mat: 'glad', lijn: 2 }); for (const [x, y] of [[104, 88], [148, 108], [94, 110], [152, 70]]) v.vorm(`M${x - 11} ${y}q1-12 11-12t11 12l-7 1v7h-8v-7z`, { kleur: '#F1DDBE', lijn: 1.8 }); for (const [x, y, r] of [[136, 90, 20], [82, 102, -30], [106, 70, 10], [176, 78, 60]]) v.vorm(blok(x - 8, y - 3, 16, 6, 3), { kleur: G, draai: [r, x, y], lijn: 1.6 }) }],
  'gerecht-fruitsla': [240, 170, 1.7, (v) => { schaal(v, '#FFF0C8'); for (const [n, x, y, m, r] of [['druiven', 126, 0, 66, 14], ['appel', 40, 4, 64, -12], ['banaan', 84, -6, 72, 10], ['aardbei', 150, 18, 58, 16], ['kers', 104, 22, 54, 0], ['aardbei', 66, 28, 52, -14]]) { const w = new Verf(100, 100, v.s, v.stof); SPEL['eten-' + n][3](w); v.c.save(); v.c.translate(x + m / 2, y + m / 2); v.c.rotate(r / 57.3); v.c.drawImage(w.doek, -m / 2, -m / 2, m, m); v.c.restore() } v.vorm('M23 72q97 34 194 0q-3 14-6 24q-91 30-182 0q-4-10-6-24z', { kleur: B, mat: 'glad', lijn: 3 }) }],
  'gerecht-soep': [240, 170, 1.7, (v) => { for (const x of [84, 120, 156]) { const d = `M${x} 40q-10-10 0-19q10-8 0-17`; v.streep(d, 'rgba(255,252,240,.9)', 8, 0.9) } schaal(v, '#EE8A3A'); for (const [x, y, k] of [[78, 64, G], [104, 74, '#F7C14A'], [136, 62, '#F9EBC8'], [164, 70, G], [120, 60, '#D8443A'], [92, 58, '#F9EBC8']]) v.vorm(cirkel(x, y, 9, 5.5), { kleur: k, lijn: 1.6, schaduw: 0.6 }) }],
  'gerecht-taart': [240, 170, 1.7, (v) => { plaat(v); v.vorm('M50 66v56q70 24 140 0V66z', { kleur: '#7A4628', lijn: 4 }); v.vorm('M50 92q70 22 140 0v10q-70 22-140 0z', { kleur: '#F7E3C4', lijn: 1.4, schaduw: 0 }); v.vorm(cirkel(120, 62, 71, 20), { kleur: '#F29DC0' }); v.vorm('M49 62q71 38 142 0q2 14-8 20q-8 2-10-6q-6 24-16 18q-6-6-10-10q-8 26-18 16q-4-10-12-10q-10 18-18 4q-6-12-14-6q-10 10-16-4q-10 10-16-4z', { kleur: '#F29DC0', lijn: 2.4 }); for (const x of [72, 104, 136, 168]) v.vorm(cirkel(x, 56 + Math.abs(x - 120) * -0.06, 11, 9), { kleur: W, mat: 'pluche', haar: 2, lijn: 2 }); v.vorm(cirkel(120, 36, 14), { kleur: '#CC2B33', mat: 'glad' }); v.streep('M121 24q4-12 14-14', LIJN, 5); v.streep('M121 24q4-12 14-14', '#6E9A3C', 2.4) }],
  ...Object.fromEntries([['pan', '#4A3438'], ['pan-vol', '#F2CF94']].map(([n, k]) => [n, [300, 210, 1.7, (v) => { v.vorm(blok(236, 72, 62, 24, 11), { kleur: HOUT, mat: 'hout', lijn: 4 }); v.vorm('M28 76h232q4 60-18 90q-14 24-50 26h-96q-36-2-50-26q-22-30-18-90z', { kleur: R, mat: 'glad', lijn: 4 }); v.steek('M42 116q102 26 204 0', { dik: 3, steek: [10, 8] }); v.vorm(cirkel(144, 76, 119, 28), { kleur: '#E8685A', mat: 'glad', lijn: 4 }); v.vorm(cirkel(144, 78, 104, 20), { kleur: k, lijn: 2.4, schaduw: 0 }) }]])),
  lepel: [60, 170, 1.3, (v) => { v.vorm(blok(23, 6, 14, 110, 7), { kleur: HOUT, mat: 'hout', lijn: 3.4 }); v.vorm(cirkel(30, 134, 22, 28), { kleur: '#D79A58', mat: 'hout', lijn: 3.4 }); v.vorm(cirkel(30, 134, 13, 18), { kleur: '#B9783C', mat: 'hout', lijn: 0, schaduw: 0 }) }],
  // Nieuwjaar (docs/nieuwjaar.md): het cadeau in twee stukken, de slinger met het jaar en de sneeuwheuvels
  'nieuwjaar-pak': [320, 250, 1.6, (v) => {
    v.vorm('M34 22h252l-10 200q-116 24-232 0z', { kleur: '#8E3B8C', lijn: 5 }); for (const [x, y, r] of [[76, 70, 15], [92, 168, 13], [246, 78, 13], [232, 176, 15], [66, 122, 8], [256, 128, 8]]) { v.vorm(ster5(x, y, r), { kleur: Y, lijn: 1.8, schaduw: 0.5 }) }
    v.vorm('M132 22h56l-3 211q-25 2-50 0z', { kleur: Y, lijn: 3.4 }); v.steek('M141 30l3 198M179 30l-3 198', { kleur: '#FFF6D8', dik: 2.4, steek: [8, 6] })
  }],
  'nieuwjaar-deksel': [360, 210, 1.6, (v) => {
    for (const s of [1, -1]) { v.vorm(`M180 118q${s * 30}-96 ${s * 96}-92q${s * 42} 8 ${s * 20} 58q${s * -24} 40 ${s * -116} 34z`, { kleur: Y, lijn: 4 }); v.vorm(`M${180 + s * 30} 100q${s * 30}-48 ${s * 60}-44q${s * 18} 8 ${s * 2} 26q${s * -20} 18 ${s * -62} 18z`, { kleur: '#B87B18', lijn: 2, schaduw: 0 }) }
    v.vorm(blok(16, 128, 328, 62, 12), { kleur: '#A64AA2', lijn: 5 }); v.steek('M30 178h300', { dik: 2.4, steek: [8, 6] }); v.vorm('M150 128h60v62h-60z', { kleur: Y, lijn: 3.4 }); v.vorm(blok(152, 84, 56, 50, 18), { kleur: '#F7C64A', lijn: 4 })
  }],
  'nieuwjaar-slinger': [900, 190, 1.2, (v) => {
    v.streep('M0 18Q450 120 900 18', LIJN, 9); v.streep('M0 18Q450 120 900 18', '#F6E3B8', 5)
    ;[[84, 32, R], [194, 50, Y], [306, 62, '#4BA39B'], [402, 67, P], [498, 67, O], [594, 62, B], [706, 50, ROZE], [816, 32, G]].forEach(([x, y, k], i) => {
      const r = (450 - x) / 36; v.vorm(`M${x - 44} ${y}h88l-6 92l-38-16l-38 16z`, { kleur: k, draai: [r, x, y] }); v.steek(`M${x - 34} ${y + 9}h68`, { dik: 2.2, draai: [r, x, y] })
      if (i > 1 && i < 6) tekst(v, '2027'[i - 2], x, y + 47, 62); else v.vorm(ster5(x + (i < 2 ? -4 : 4), y + 46, 18), { kleur: W, lijn: 2 })
    })
  }, 0.86, 2],
  'nieuwjaar-heuvels': [1600, 480, 0.95, (v) => {
    const spar = (x, y, s) => { v.vorm(blok(x - 9 * s, y - 16 * s, 18 * s, 34 * s, 3), { kleur: '#6A4028', mat: 'hout' }); for (const [a, b, h] of [[62, -10, 62], [48, -48, 56], [34, -84, 52]]) v.vorm(`M${x} ${y + (b - h) * s}L${x + a * s} ${y + b * s}q${-a * s} ${16 * s} ${-2 * a * s} 0z`, { kleur: '#3E7A66', mat: 'pluche', haar: 3 }); v.vorm(`M${x} ${y - 138 * s}l${18 * s} ${26 * s}q${-9 * s} ${9 * s} ${-18 * s} 0q${-9 * s} ${9 * s} ${-18 * s} 0z`, { kleur: '#F4F6FF', lijn: 2, schaduw: 0.4 }) }
    const huis = (x, y, s, k, d) => { v.vorm(blok(x + 22 * s, y - 132 * s, 20 * s, 46 * s, 3), { kleur: '#9A4B3A' }); v.vorm(blok(x - 54 * s, y - 72 * s, 108 * s, 84 * s, 5), { kleur: k }); v.vorm(`M${x - 72 * s} ${y - 66 * s}L${x} ${y - 132 * s}L${x + 72 * s} ${y - 66 * s}z`, { kleur: d }); v.vorm(`M${x - 74 * s} ${y - 68 * s}L${x} ${y - 138 * s}L${x + 74 * s} ${y - 68 * s}q${-12 * s} ${10 * s} ${-24 * s} ${-6 * s}L${x} ${y - 106 * s}L${x - 50 * s} ${y - 74 * s}q${-12 * s} ${16 * s} ${-24 * s} ${6 * s}z`, { kleur: '#F4F6FF', lijn: 2.4 }); for (const a of [-30, 30]) { gloed(v, x + a * s, y - 40 * s, 44 * s); v.vorm(blok(x + (a - 13) * s, y - 54 * s, 26 * s, 28 * s, 4), { kleur: '#FFD76A', mat: 'glad', lijn: 2.6 }) } v.vorm(blok(x - 11 * s, y - 28 * s, 22 * s, 40 * s, 6), { kleur: '#7A4630', mat: 'hout', lijn: 2.6 }) }
    v.vorm('M-20 500V210q200-90 420-20q220 60 400-16q240-90 420 0q220 60 400-20v346z', { kleur: '#8FA3CF', lijn: 4 }); v.steek('M-10 226q200-88 410-20q220 60 400-16q240-88 420 0q220 60 390-18', { dik: 3, steek: [10, 9] })
    for (const [x, y, s] of [[60, 208, 0.8], [620, 218, 0.7], [985, 172, 0.7], [1540, 200, 0.85]]) spar(x, y, s)
    huis(250, 186, 0.9, '#D8695A', '#7A3B4E'); huis(430, 212, 0.75, '#E3B45A', '#8A4A36'); huis(1160, 166, 0.85, '#5FA79F', '#4A4470'); huis(1340, 196, 0.95, '#D9835A', '#6A3C58')
    v.vorm('M-20 500V330q260-96 560-44q300 52 560-4q280-62 520 32v186z', { kleur: '#DCE6FA', lijn: 4 }); v.steek('M-10 348q250-90 548-42q300 50 560-4q280-60 510 28', { kleur: '#8FA3CF', dik: 3, steek: [10, 9] })
    spar(130, 372, 1.15); spar(1490, 366, 1.2); spar(20, 420, 1.1); spar(1590, 424, 1.1)
  }, 0.84, 1],
  // welkomstpad: de verjaardagstaart; de kaarsjes en de vlammetjes zijn los, zodat er evenveel op staan als het kind oud is
  'welkom-taart': [300, 220, 2, (v) => {
    v.vorm(cirkel(150, 184, 142, 24), { kleur: '#F3E6CC', mat: 'glad' }); v.streep('M22 186q128 34 256 0', '#3F83C0', 4)
    v.vorm('M34 84v88q116 40 232 0V84z', { kleur: '#FF9EC4' }); v.vorm('M34 122q116 40 232 0v16q-116 40-232 0z', { kleur: '#FFFDF0', mat: 'glad', lijn: 1.6, schaduw: 0.3 })
    for (const [x, y] of [[58, 165], [98, 176], [150, 180], [202, 176], [242, 165]]) v.vorm(ster5(x, y - 3, 11), { kleur: Y, lijn: 2 })
    v.vorm('M32 82q118 46 236 0q6 24-12 30q-12 2-15-10q-8 32-24 27q-11-5-14-15q-12 32-28 21q-9-7-16-12q-16 30-30 9q-6-9-15-8q-14 20-28-2q-8 12-24 2q-9-9-12-18q-14 2-18-24z', { kleur: '#FFFFFF', mat: 'glad', lijn: 3 })
    v.vorm(cirkel(150, 78, 118, 32), { kleur: '#FFFFFF', mat: 'glad' })
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + 0.2; v.vorm(cirkel(150 + Math.cos(a) * 103, 78 + Math.sin(a) * 24, 7.5, 7), { kleur: i % 2 ? '#D8443A' : '#F29DC0', lijn: 1.8, schaduw: 0.5 }) }
  }],
  ...Object.fromEntries([['blauw', '#5B9BD8'], ['geel', '#F2B632'], ['rood', '#E0604F']].map(([n, k]) => [`welkom-kaars-${n}`, [30, 74, 2, (v) => {
    v.vorm(blok(8, 8, 14, 60, 5), { kleur: k, mat: 'glad', lijn: 2.6 }); for (const y of [20, 36, 52]) v.streep(`M9 ${y + 5}l12 -7`, '#FFF6E6', 3.4); v.streep('M15 9V3', LIJN, 2.4)
  }]])),
  'welkom-vlam': [34, 46, 2, (v) => { v.vorm('M17 4q15 17 11 28q-4 10-11 10t-11-10q-4-11 11-28z', { kleur: '#F58A2C', mat: 'glad', lijn: 2.4 }); v.vorm('M17 19q8 9 5 15q-2 5-5 5t-5-5q-3-6 5-15z', { kleur: '#FFE27A', mat: 'glad', lijn: 0, schaduw: 0 }) }],
}
