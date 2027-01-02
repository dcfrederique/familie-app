// De mensen in de verhalen. mens(p, naam, { x, y, s, t, ... }): x,y = de voeten (bij zit: het zitvlak), s = schaal (kind is 100 hoog).
/* eslint-disable */
const HUID = '#F3C9A3', HUIDN = '#D9A06F'
const WIE = {
  noor: { huid: HUIDN, haar: '#3A2420', kap: 'krullen', trui: '#E0A526', jas: '#DB9D27', sjaal: '#8E3553', broek: '#4B5876', schoen: '#8A4B33', oog: '#4A2A18' },
  daan: { huid: HUID, haar: '#8A4E28', kap: 'warrig', trui: '#34507F', jas: '#2F4770', sjaal: '#8D929C', broek: '#6B5A48', schoen: '#5A3A28', oog: '#4A2F1E', sproet: 1 },
  jules: { huid: HUID, haar: '#C9542A', kap: 'warrig', trui: '#2F6E5E', jas: '#2B6355', sjaal: '#C9A24B', broek: '#54503F', schoen: '#4A3328', oog: '#3E4A35', sproet: 1 },
  fien: { huid: '#F7D3B5', haar: '#E3B25A', kap: 'vlecht', trui: '#D98BA0', jas: '#E0A0B0', broek: '#8B6F92', schoen: '#8A4B5C', oog: '#3F5A78', k: 0.86 },
  kindA: { huid: '#8D5A3B', haar: '#2A1B1A', kap: 'krullen', trui: '#7E4E8F', jas: '#7E4E8F', sjaal: '#E0A526', broek: '#44506B', schoen: '#4A3328', oog: '#2F1C12' },
  kindB: { huid: HUID, haar: '#D9A550', kap: 'warrig', trui: '#B8473E', jas: '#B8473E', sjaal: '#EAD9B8', broek: '#4D5A48', schoen: '#4A3328', oog: '#3F5A78' },
  kindC: { huid: HUIDN, haar: '#2E2022', kap: 'vlecht', trui: '#3E8C8A', jas: '#3E8C8A', sjaal: '#D98BA0', broek: '#5A4A6B', schoen: '#4A3328', oog: '#3A2418' },
  opa: { groot: 1, huid: '#F0C19C', haar: '#F2EDE4', kap: 'kaal', baard: 1, bril: 1, trui: '#EDE0C4', vest: '#4F6B45', jas: '#7A5A3F', sjaal: '#A33F3A', broek: '#6F5542', schoen: '#4A3328', pet: '#6B5A4B', oog: '#3E3228', dik: 1.12 },
  buurvrouw: { groot: 1, huid: '#F2C6A4', haar: '#C4BFBF', kap: 'grijs', bril: 1, trui: '#8A4668', jas: '#3F7357', sjaal: '#8E3553', rok: '#6B4A63', schoen: '#5A3A3A', oog: '#4A3A34', k: 0.94 },
  oma: { groot: 1, huid: '#F2C6A4', haar: '#DAD6D2', kap: 'knot', bril: 1, trui: '#5D7FA3', jas: '#5D7FA3', rok: '#54607C', schoen: '#5A3A3A', oog: '#4A3A34', k: 0.94 },
  mama: { groot: 1, huid: HUIDN, haar: '#33201D', kap: 'knot', trui: '#B5523A', jas: '#9C4636', sjaal: '#EAD9B8', rok: '#4F5B78', schoen: '#5A3A3A', oog: '#4A2A18' },
  bakker: { groot: 1, huid: HUID, haar: '#6B3F22', kap: 'kort', baard: 2, trui: '#F4EBDD', schort: '#3F6A96', muts: 'bakker', broek: '#6E6A70', schoen: '#4A3328', oog: '#3E2A1C', dik: 1.14 },
  sint: { groot: 1, huid: HUID, haar: '#F6F1E8', kap: 'lang', baard: 3, trui: '#F6EFE2', jas: '#B3262E', muts: 'mijter', rok: '#F6EFE2', schoen: '#7A4A2A', oog: '#3E4A5A' },
  haven: { groot: 1, huid: '#DDA27A', haar: '#5A4438', kap: 'kort', baard: 2, trui: '#2F4770', jas: '#2F4770', muts: 'kapitein', broek: '#3A4258', schoen: '#2E2A30', oog: '#3A2A20' },
  bode: { groot: 1, huid: HUIDN, haar: '#3A2420', kap: 'kort', trui: '#3F7E4D', jas: '#3F7E4D', muts: 'klep', mutskl: '#3F7E4D', broek: '#54503F', schoen: '#4A3328', oog: '#3A2418' },
  post: { groot: 1, huid: HUID, haar: '#8A5A32', kap: 'kort', trui: '#B8352E', jas: '#B8352E', muts: 'klep', mutskl: '#B8352E', broek: '#3A4258', schoen: '#4A3328', oog: '#3A2418' },
}
const K = { kind: { kop: -77, kr: 0.98, sch: -59, sx: 10.5, heup: -32, arm: [14, 13], dik: 7.2, hand: 3.7 }, groot: { kop: -127, kr: 0.9, sch: -106, sx: 16, heup: -60, arm: [23, 21], dik: 10.5, hand: 4.9 } }
// Waar een hand heen gaat, per kant (x naar buiten), in maten van het kind.
const HAND = { neer: [13.5, -31.5], op: [34, -84], wijs: [32, -66], wijsop: [34, -84], kin: [6, -61.5], wang: [20, -61.5], mond: [5, -66], heup: [12, -38], voor: [5, -44], vooruit: [20, -50], klap: [1.5, -54], uit: [32, -60], oog: [12, -80], haar: [15, -88], tafel: [11, -35], hart: [2, -51], schouder: [27, -58], rug: [9, -42] }

function kleurMond(p, soort, x, y, s = 1) {
  const L = '#6B2A2A', c = p
  if (soort === 'glim') c.l(`M${x - 5 * s} ${y - 0.6}Q${x} ${y + 4.2 * s} ${x + 5 * s} ${y - 0.6}`, L, 1)
  else if (soort === 'lach') { c.vul(`M${x - 6 * s} ${y - 1.5}Q${x} ${y + 1} ${x + 6 * s} ${y - 1.5}Q${x + 4.6 * s} ${y + 7.5 * s} ${x} ${y + 7.5 * s}Q${x - 4.6 * s} ${y + 7.5 * s} ${x - 6 * s} ${y - 1.5}z`, '#7C2230'); c.vul(`M${x - 4.9 * s} ${y - 0.7}Q${x} ${y + 1.2} ${x + 4.9 * s} ${y - 0.7}l-.6 1.9Q${x} ${y + 2.6} ${x - 4.3 * s} ${y + 1.2}z`, '#FFF8EA'); c.vul(rond(x, y + 5.7 * s, 2.7 * s, 1.5 * s), '#E0747A'); c.l(`M${x - 6.4 * s} ${y - 1.8}Q${x} ${y + 1} ${x + 6.4 * s} ${y - 1.8}`, L, 0.7) }
  else if (soort === 'o') { c.vul(rond(x, y + 2, 2.3 * s, 2.9 * s), '#7C2230'); c.l(rond(x, y + 2, 2.3 * s, 2.9 * s), L, 0.7) }
  else if (soort === 'zing') { c.vul(rond(x, y + 2.6, 3.6 * s, 4.2 * s), '#7C2230'); c.vul(rond(x, y + 5, 2.3 * s, 1.5 * s), '#E0747A'); c.l(rond(x, y + 2.6, 3.6 * s, 4.2 * s), L, 0.7) }
  else if (soort === 'sip') c.l(`M${x - 3.8 * s} ${y + 2.4}Q${x} ${y - 1.4} ${x + 3.8 * s} ${y + 2.4}`, L, 1)
  else if (soort === 'recht') c.l(`M${x - 3.4 * s} ${y + 1}Q${x} ${y + 0.4} ${x + 3.4 * s} ${y + 0.6}`, L, 1)
  else if (soort === 'scheef') c.l(`M${x - 4 * s} ${y + 1.4}Q${x + 1} ${y + 2.6} ${x + 4.6 * s} ${y - 1.4}`, L, 1)
  else if (soort === 'tong') { c.l(`M${x - 4.6 * s} ${y}Q${x} ${y + 3 * s} ${x + 4.6 * s} ${y}`, L, 1); c.vul(`M${x + 0.5} ${y + 1.4}q3.4 -.6 3 1.8q-.6 2.6 -2.4 1.8q-1.4 -1 -.6 -3.6z`, '#E0747A') }
}
function oog(p, x, y, { soort = 'open', k = [0, 0], kleur = '#4A2A18', s = 1, kant = 1 }) {
  const Z = '#2A1518'
  if (soort === 'dicht') return p.l(`M${x - 3.6 * s} ${y}Q${x} ${y + 3.4 * s} ${x + 3.6 * s} ${y}`, Z, 1.1)
  if (soort === 'blij') return p.l(`M${x - 3.7 * s} ${y + 1.4}Q${x} ${y - 4 * s} ${x + 3.7 * s} ${y + 1.4}`, Z, 1.2)
  const rx = (soort === 'groot' ? 4.5 : 4) * s, ry = (soort === 'groot' ? 5.7 : soort === 'moe' ? 3 : 5) * s, ix = x + k[0] * 1.5 * s, iy = y + k[1] * 1.6 * s + 0.2
  p.vul(rond(x, y, rx, ry), '#FFFaf0'); const c = p.c; c.save(); c.clip(new Path2D(rond(x, y, rx, ry))); p.vul(rond(ix, iy, 3.3 * s, 4.2 * s), kleur); p.vlek(ix, iy + 2.2 * s, 3 * s, 2.4 * s, '#B97A45', 0.75); p.vul(rond(ix, iy - 0.2, 2 * s, 2.7 * s), '#170B0E'); c.restore()
  p.vul(rond(ix - 1.1 * s, iy - 1.7 * s, 1.15 * s), '#FFFFFF'); p.vul(rond(ix + 1.2 * s, iy + 1.5 * s, 0.55 * s), '#FFFFFF', 0.8)
  p.l(`M${x - rx - 0.3} ${y - ry * 0.25}Q${x - rx * 0.7} ${y - ry * 1.08} ${x} ${y - ry * 1.06}Q${x + rx * 0.7} ${y - ry * 1.08} ${x + rx + 0.3} ${y - ry * 0.25}`, Z, 1.1); p.l(`M${x - rx * 0.6} ${y + ry * 0.95}Q${x} ${y + ry * 1.12} ${x + rx * 0.6} ${y + ry * 0.95}`, '#8A5040', 0.5)
}
const lok = (a, b, c, w) => buis([a, b, c], [w, w * 0.85, 0])
/** Het hoofd, straal 20, middelpunt 0,0. */
function hoofd(p, w, o) {
  const t = o.t ?? 0, h = w.haar, hx = -t * 3.2, kap = w.kap, hoed = o.muts === 0 ? 0 : o.muts ?? (o.kl === 'buiten' && w.pet ? 'pet' : w.muts)
  const ring = (n, a0, a1, rx, ry, r, cy = -3) => Array.from({ length: n }, (_, i) => { const a = (a0 + (a1 - a0) * i / (n - 1)) * Math.PI / 180; return rond(hx + Math.cos(a) * rx + tv(-1, 1), cy + Math.sin(a) * ry + tv(-1, 1), tv(r * 0.85, r * 1.12)) }).join('')
  const krul = (n, a0, a1, rx, ry, cy = -3) => { for (let i = 0; i < n; i++) { const a = tv(a0, a1) * Math.PI / 180, q = tv(0.86, 1.14), x = hx + Math.cos(a) * rx * q, y = cy + Math.sin(a) * ry * q, r = tv(2.2, 3.8), s = tv(0, 6); p.l(`M${R1(x + Math.cos(s) * r)} ${R1(y + Math.sin(s) * r)}A${r} ${r} 0 1 1 ${R1(x + Math.cos(s + 4) * r)} ${R1(y + Math.sin(s + 4) * r)}`, i % 3 ? licht(h, 0.28) : donker(h, 0.5), 0.8, { alfa: 0.75 }) } }
  // haar achter het hoofd
  if (kap === 'krullen') { p.v(ring(17, 128, 412, 21, 21, 7.4, -1) + rond(hx, -3, 21), h, { diep: 0.8 }); krul(34, 130, 410, 22, 23, -1) }
  if (kap === 'vlecht') { for (const k of [-1, 1]) { const x = hx + k * 18; p.v(rond(x + k, 14, 4.6, 5) + rond(x + k * 2.4, 22, 4.2, 4.8) + rond(x + k * 3, 30, 3.6, 4.4) + lok([x + k * 3, 32], [x + k * 3.4, 37], [x + k * 3, 41], 5), h); p.v(rond(x + k * 3, 34.5, 2.2), '#C0455A', { lijn: 0.6 }) } p.v(rond(hx, -4, 21.5, 21), h) }
  if (kap === 'grijs') { p.v(ring(13, 150, 390, 19, 19, 6.6, -3) + rond(hx, -5, 19), h, { diep: 0.8 }); krul(24, 150, 390, 20, 20) }
  if (kap === 'knot') { p.v(rond(hx - t * 4, -26, 9, 8), h); p.v(rond(hx, -4, 21, 20.5), h); if (w.haar === '#33201D') krul(10, 200, 340, 19, 26, -4) }
  if (kap === 'lang') p.v(bol([[-20 + hx, -8], [-14, -24], [0, -27], [14, -24], [20 + hx, -8], [23, 14], [18, 30], [0, 26], [-18, 30], [-23, 14]]), h)
  if (kap === 'warrig' || kap === 'kort') p.v(rond(hx, -4, 20.6, 20) + (kap === 'warrig' ? [200, 225, 250, 272, 295, 318, 340].map((a, i) => { const q = a * Math.PI / 180, x = hx + Math.cos(q) * 17, y = -4 + Math.sin(q) * 17; return lok([x, y], [hx + Math.cos(q + 0.15) * 24, -4 + Math.sin(q + 0.15) * 24], [hx + Math.cos(q + 0.42) * 27, -4 + Math.sin(q + 0.42) * 26], 10) }).join('') : ''), h)
  if (o.achter) { // van achteren gezien
    if (kap === 'kaal') { p.v(rond(0, -2, 19.5, 20.5), w.huid, { tex: 'zacht' }); p.v(ring(11, 10, 170, 18, 12, 5, 2), h) }
    else if (kap === 'krullen' || kap === 'grijs') { p.v(ring(9, 0, 360, 12, 13, 9) + rond(0, -2, 15), h); krul(26, 0, 360, 14, 15) }
    else { p.v(rond(0, -1, 20, 20.5), h); for (let i = 0; i < 9; i++) p.l(`M${tv(-3, 3)} -18Q${(i - 4) * 4} -8 ${(i - 4) * 4.4} ${tv(10, 17)}`, donker(h, 0.4), 0.8, { alfa: 0.5 }) }
    hoedje(p, w, o, hoed, t); return
  }
  // oren
  const oor = (k) => { const x = k * 18.6 + hx * 1.2; p.v(rond(x, 2, 3.8, 4.8), w.huid, { tex: 'zacht' }); p.l(`M${x + k * 1.4} 0q${-k * 2.4} 1.6 ${-k * 1} 4`, donker(w.huid, 0.45), 0.6) }
  if (kap !== 'krullen' && kap !== 'grijs' && kap !== 'lang') { if (t < 0.55) oor(1); if (t > -0.55) oor(-1) }
  // gezicht
  p.v(bol([[-18.2, -4], [-15, -17], [0, -22.5], [15, -17], [18.2, -4], [17.4, 7], [10.5, 16.6], [0, 19.6], [-10.5, 16.6], [-17.4, 7]]), w.huid, { tex: 'zacht', diep: 0.75 })
  const f = t * 6.5, ey = 1 + (o.hef ?? 0) * -3, dx = 7.9
  for (const k of [-1, 1]) p.vlek(f * 0.9 + k * 11.2, 8.4, 5.4, 4, '#E8584E', w.huid === HUID || w.huid === '#F7D3B5' ? 0.5 : 0.42)
  if (w.sproet) for (const k of [-1, 1]) for (const [a, b] of [[-2, 0], [0, 1.6], [2, 0.2], [0.4, -1.3]]) p.vul(rond(f * 0.95 + k * 9 + a, 6.8 + b, 0.5), '#B0693F', 0.8)
  const os = w.groot ? 0.84 : 1, k = o.kijk ?? [t, 0]
  for (const q of [-1, 1]) { const x = f + q * dx * (q * t > 0 ? 1 - Math.abs(t) * 0.22 : 1); oog(p, x, ey, { soort: o.oog ?? 'open', k, kleur: w.oog, s: os, kant: q }) ; const wb = { blij: [-8.6, 0], boos: [-6.2, -q * 2], sip: [-7.8, q * 2], hoog: [-10, 0], gewoon: [-8, 0] }[o.wenk ?? 'gewoon']; p.l(`M${x - 3.9} ${ey + wb[0] - (q < 0 ? 0 : 0) + (q < 0 ? -wb[1] : wb[1]) * -0.5 * q}Q${x} ${ey + wb[0] - 2.2} ${x + 3.9} ${ey + wb[0] + (q < 0 ? wb[1] : -wb[1]) * 0.5 * q}`, w.baard === 1 || w.kap === 'grijs' || w.kap === 'lang' ? '#B9AFA6' : donker(h, 0.25), 1.5) }
  const ny = 7 + (o.hef ?? 0) * -3; p.vlek(f * 1.25, ny, 3.2, 2.6, '#E0705A', 0.5); p.l(`M${f * 1.25 - 1.7} ${ny + 0.8}Q${f * 1.25 + (t < 0 ? -1 : 1) * 0.6} ${ny + 2.6} ${f * 1.25 + 1.9} ${ny + 0.6}`, donker(w.huid, 0.5), 0.9)
  if (w.groot && w.baard) p.v(rond(f * 1.25, ny - 0.4, 3.3, 2.8), meng(w.huid, '#E07A5E', 0.28), { lijn: 0.5, tex: 'zacht' })
  const my = 11.5 + (o.hef ?? 0) * -3, baard = w.baard
  if (baard) {
    const b = h, lang = baard === 3 ? 21 : 0
    p.v(bol([[-18.4, 1], [-17, 9], [-9.5 + f * 0.6, 8.6], [-5 + f, 9.2], [0 + f, 8.4], [5 + f, 9.2], [9.5 + f * 0.6, 8.6], [17, 9], [18.4, 1], [19, 12], [14, 23 + lang * 0.7], [5, 28 + lang], [0, 29 + lang], [-5, 28 + lang], [-14, 23 + lang * 0.7], [-19, 12]]), b, { haar: 1.2 }); this.x = 0
    for (let i = 0; i < 12; i++) { const x = tv(-13, 13); p.l(`M${x} ${tv(13, 17)}q${tv(-2, 2)} 4 ${-x * 0.15} ${tv(6, 10) + lang * 0.5}`, i % 2 ? donker(b, 0.3) : '#FFFFFF', 0.6, { alfa: 0.5 }) }
    if (o.mond && o.mond !== 'glim' && o.mond !== 'recht') kleurMond(p, o.mond, f, my + 2, 0.8); else p.l(`M${f - 3.6} ${my + 2.4}q3.6 2.6 7.2 0`, '#8A4A40', 1)
    for (const q of [-1, 1]) p.v(buis([[f, 9.6], [f + q * 5, 10.4], [f + q * 10.5, 8.6 + (o.mond === 'lach' ? -1.4 : 0)]], [4.6, 4.2, 0]), licht(b, 0.2), { lijn: 0.5 })
  } else kleurMond(p, o.mond ?? 'glim', f * 1.1, my, 1)
  // haar voor
  if (kap === 'krullen') { p.v(ring(9, 186, 354, 17.6, 17.6, 5.2, -3) + ring(7, 205, 335, 11, 19.5, 5, -2) + rond(-18.5 + hx * 0.3, 5, 4.2) + rond(18.5 + hx * 0.3, 5, 4.2) + rond(-19 + hx * 0.3, 13, 4.2) + rond(19 + hx * 0.3, 13, 4.2), h, { diep: 0.8 }); krul(22, 190, 350, 15, 19, -2) }
  if (kap === 'grijs') { p.v(ring(9, 192, 348, 15, 16.5, 4.8, -3), h); krul(14, 195, 345, 15, 17, -3) }
  if (kap === 'knot') p.v(`M${-19 + hx} 1Q-21 -22 ${f} -25Q21 -22 ${19 + hx} 1Q15 -8 ${f + 3} -15Q-12 -13 ${-19 + hx} 1z`, h)
  if (kap === 'vlecht') p.v(`M${-19 + hx} 3Q-22 -24 0 -25.5Q22 -24 ${19 + hx} 3Q16 -6 12 -11Q5 -7.5 ${f} -10Q-6 -7.5 -12 -11Q-16 -6 ${-19 + hx} 3z`, h)
  if (kap === 'lang') p.v(bol([[-20, 4], [-19, -14], [-8, -24], [8, -24], [19, -14], [20, 4], [14, -10], [0, -16], [-14, -10]]), h)
  if (kap === 'warrig') { const l = []; for (let i = 0; i < 8; i++) { const x = -15 + i * 4.4; l.push(lok([x * 0.62 + f * 0.3, -22], [x * 0.96 + f * 0.4 - 2, -15], [x * 1.05 + f * 0.5 + 2.6, -7.2 + (i % 3) * 1.5 + Math.abs(i - 3.5) * 0.7], 8.6)) } l.push(lok([-15, -14], [-19, -6], [-17.4 + hx * 0.5, 3], 7), lok([15, -14], [19, -6], [17.4 + hx * 0.5, 3], 7)); p.v(l.join('') + `M-18.6 -7Q-21.5 -25 0 -26.5Q21.5 -25 18.6 -7Q12 -17 0 -18Q-12 -17 -18.6 -7z` + [235, 262, 290, 315].map((a) => { const q = a * Math.PI / 180; return lok([Math.cos(q) * 15, -6 + Math.sin(q) * 15], [Math.cos(q + 0.15) * 24, -4 + Math.sin(q + 0.15) * 24], [Math.cos(q + 0.4) * 27, -4 + Math.sin(q + 0.4) * 27], 10) }).join(''), h); for (let i = 0; i < 7; i++) { const x = -12 + i * 4; p.l(`M${x * 0.6} -23Q${x - 1} -18 ${x + 1.5} ${-12 + (i % 2) * 1.5}`, licht(h, 0.5), 0.8, { alfa: 0.6 }) } }
  if (kap === 'kort') p.v(`M${-18.6 + hx} 2Q-21 -23 0 -25Q21 -23 ${18.6 + hx} 2Q16 -9 10 -13Q-4 -18 -12 -11Q-17 -8 ${-18.6 + hx} 2z`, h)
  if (kap === 'kaal') { for (const q of [-1, 1]) p.v(rond(q * 18 + hx, -3, 4.4, 5) + rond(q * 18.6 + hx, 4, 4, 4.6) + rond(q * 16.6 + hx, -9, 3.6, 3.8), h, { haar: 0.8 }); p.vlek(-5 + f, -16, 7, 3.6, '#FFFFFF', 0.4) }
  if (w.bril) { for (const q of [-1, 1]) { const x = f + q * 7.9; p.vul(rond(x, ey, 6.4), '#DFF2FF', 0.16); p.l(rond(x, ey, 6.4), '#5A4028', 1.1); p.l(`M${x - 3} ${ey - 3.6}q1.4 -1.4 3 -1.4`, '#FFFFFF', 0.8, { alfa: 0.8 }); p.l(`M${x + q * 6.4} ${ey - 1}L${q * 18.4 + hx} ${ey - 2}`, '#5A4028', 1) } p.l(`M${f - 1.6} ${ey}q1.6 -1.6 3.2 0`, '#5A4028', 1.1) }
  hoedje(p, w, o, hoed, t)
  if (o.verf) for (const [x, y, kl] of o.verf) p.vul(rond(x + f, y, 2), kl)
}
function hoedje(p, w, o, hoed, t) {
  const f = t * 4
  if (hoed === 'pet') { p.v(bol([[-20, -11], [-19, -22], [-6, -29], [9, -28], [20, -20], [20, -11], [0, -14]]), o.mutskl ?? w.pet ?? '#6B5A4B', { tex: 'wol' }); p.v(bol([[-15 + f * 2, -12], [0 + f * 2, -15.5], [15 + f * 2, -12], [11 + f * 2.4, -7.6], [-11 + f * 2.4, -7.6]]), donker(o.mutskl ?? w.pet ?? '#6B5A4B', 0.2)) }
  if (hoed === 'muts') { const k = o.mutskl ?? w.sjaal ?? '#8E3553'; p.v(rond(f * 0.3, -33, 5.6), licht(k, 0.45), { haar: 1.6 }); p.v(bol([[-20, -9], [-18, -22], [-8, -30], [8, -30], [18, -22], [20, -9], [0, -13]]), k, { tex: 'wol' }); p.v(bol([[-21.4, -12], [0, -17], [21.4, -12], [21, -6], [0, -10.6], [-21, -6]]), licht(k, 0.18), { tex: 'wol' }) }
  if (hoed === 'bakker') { p.v(rond(-10, -33, 9) + rond(3, -37, 11) + rond(14, -32, 8) + vak(-16, -32, 32, 14), '#FBF6EC', { diep: 0.7 }); p.v(bol([[-17.5, -22], [0, -25], [17.5, -22], [18, -12], [0, -15.5], [-18, -12]]), '#F3ECDD') }
  if (hoed === 'mijter') { p.v(`M-17 -13Q-22 -34 ${f} -58Q22 -34 17 -13Q0 -19 -17 -13z`, '#C12B33'); p.v(`M-17.4 -13Q0 -19 17.4 -13L18 -20Q0 -26 -18 -20z`, '#E7B93C', { lijn: 0.7, tex: 'glad' }); p.v(vak(-2.3 + f * 0.8, -48, 4.6, 24, 1) + vak(-9 + f * 0.8, -39, 18, 4.6, 1), '#E7B93C', { lijn: 0.6, tex: 'glad' }) }
  if (hoed === 'kapitein' || hoed === 'klep') { const k = o.mutskl ?? w.mutskl ?? '#2B3E63'; p.v(bol([[-19, -13], [-22, -23], [-8, -30], [10, -30], [22, -23], [19, -13], [0, -16]]), k); p.v(bol([[-18.6, -18], [0, -21], [18.6, -18], [18.6, -12], [0, -15], [-18.6, -12]]), hoed === 'klep' ? donker(k, 0.3) : '#E7D9B0'); p.v(bol([[-14 + f * 2, -13], [0 + f * 2, -16], [14 + f * 2, -13], [10 + f * 2.4, -7.5], [-10 + f * 2.4, -7.5]]), '#26222E', { tex: 'glad' }) }
}
/** Twee stukken arm of been tussen a en b; kant kiest waar de elleboog heen gaat. */
function knik(a, b, l1, l2, kant) { let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); const m = (l1 + l2) * 0.985; if (d > m) { b = [a[0] + dx * m / d, a[1] + dy * m / d]; dx = b[0] - a[0]; dy = b[1] - a[1]; d = m } d = Math.max(d, Math.abs(l1 - l2) + 0.5); const q = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), h = Math.atan2(dy, dx) + q * kant; return [[a[0] + Math.cos(h) * l1, a[1] + Math.sin(h) * l1], b] }
function handje(p, x, y, r, kleur, hoek, soort) {
  p.op(x, y, r / 4, () => {
    if (soort === 'wijs') { p.v(buis([[1, 0], [6, -0.4], [9.5, -0.6]], [3.2, 2.8, 2.2]), kleur, { tex: 'zacht', lijn: 0.7 }); p.v(rond(0.5, 0, 4.3, 3.9), kleur, { tex: 'zacht', lijn: 0.7 }); p.l('M1 -2.6q3 .4 3 2.4M.6 .4q3 .4 2.6 2.6', donker(kleur, 0.5), 0.6) }
    else if (soort === 'open') { for (const [a, l] of [[-0.95, 6.4], [-0.4, 8.4], [0, 8.8], [0.4, 8.2]]) p.v(buis([[0, 0], [Math.cos(a) * l, Math.sin(a) * l]], [3, 2.5]), kleur, { tex: 'zacht', lijn: 0.6 }); p.v(buis([[0, 1], [1.5, 6]], [3, 2.6]), kleur, { tex: 'zacht', lijn: 0.6 }); p.v(rond(1, 0, 4.3, 4.1), kleur, { tex: 'zacht', lijn: 0 }) }
    else { p.v(rond(1.4, 0, 4.7, 4.3), kleur, { tex: 'zacht', lijn: 0.8 }); p.v(buis([[-0.5, -2.6], [3, -3.4]], [3, 2.6]), kleur, { tex: 'zacht', lijn: 0.6 }); p.l('M5.4 -1.4q-2 -.2 -2.6 .6M5.6 .8q-2 -.2 -2.6 .6', donker(kleur, 0.5), 0.6) }
  }, hoek)
}
function mens(p, naam, o = {}) {
  const w = { ...WIE[naam], ...o.w }, b = w.groot ? K.groot : K.kind, s = (o.s ?? 1.6) * (w.k ?? 1), v = b.arm[0] / K.kind.arm[0], dik = w.dik ?? 1
  const buiten = o.kl === 'buiten', py = o.kl === 'pyjama', kl = py ? '#9DB8D9' : o.kleur ?? (buiten ? w.jas : w.trui), t = o.t ?? 0, tex = buiten || py ? 'potlood' : 'wol', pose = o.pose ?? 'staat'
  if (pose === 'staat' && o.grond !== 0) p.vlek(o.x, o.y, 19 * s * v, 4.4 * s, '#2E1430', 0.42)
  p.op(o.x, o.y, s, () => {
    const hp = b.heup, zit = pose === 'zit' || pose === 'kniel', romp = () => {
      const sx = b.sx * dik, sy = b.sch, br = (w.groot ? 17 : 11.5) * dik, on = (buiten ? hp + (w.groot ? 34 : 13) : hp + 3) + (zit ? (buiten ? -8 : 0) : 0), bo = (buiten ? 1.22 : 1) * br
      if (w.rok && !buiten) { const rl = naam === 'sint' ? 54 : 30; p.v(bol([[-br, hp - 6], [0, hp - 9], [br, hp - 6], [br * 1.4, hp + rl], [0, hp + rl + 3], [-br * 1.4, hp + rl]]), w.rok) } 
      p.v(bol([[-sx * 0.55, sy - 2.4], [0, sy - 3.4], [sx * 0.55, sy - 2.4], [sx * 1.08, sy + 2.5], [br * 1.04, (sy + on) / 2], [bo, on - 1], [0, on + 1.6], [-bo, on - 1], [-br * 1.04, (sy + on) / 2], [-sx * 1.08, sy + 2.5]]), kl, { tex })
      if (!buiten && !py && !w.vest) p.v(bol([[-bo, on - 4.4], [0, on - 2], [bo, on - 4.4], [bo, on], [0, on + 2.4], [-bo, on]]), donker(kl, 0.14), { tex: 'wol', lijn: 0.6 })
      if (w.vest && !buiten) { for (const q of [-1, 1]) p.v(bol([[q * sx * 0.5, sy - 2], [q * sx * 1.02, sy + 2], [q * br * 1.06, (sy + on) / 2], [q * bo * 1.02, on], [q * 2.4, on + 2], [q * 2, sy + 20], [q * sx * 0.42, sy + 6]]), w.vest, { tex: 'wol' }); for (let i = 0; i < 3; i++) p.v(rond(0.6 + t * 2, sy + 24 + i * 8, 1.3), '#C9A24B', { lijn: 0.5, tex: 'glad' }) }
      if (buiten) { p.l(`M${t * 3} ${sy + 2}Q${t * 4.4} ${(sy + on) / 2} ${t * 3} ${on}`, donker(kl, 0.55), 1); for (let i = 0; i < 3; i++) p.v(rond(t * 3.6 + 2.6, sy + (w.groot ? 16 : 11) + i * (w.groot ? 14 : 7.6), w.groot ? 1.7 : 1.3), '#6B4327', { lijn: 0.5, tex: 'glad' }); for (const q of [-1, 1]) p.v(bol([[q * br * 0.35, hp - 1], [q * br * 0.95, hp - 2], [q * br * 1.0, hp + (w.groot ? 11 : 6)], [q * br * 0.38, hp + (w.groot ? 12 : 7)]]), kl, { lijn: 0.6 }) }
      if (py) for (let i = -2; i < 3; i++) p.l(`M${i * 5} ${sy}V${on}`, '#FFFFFF', 1, { alfa: 0.55 })
      if (w.schort || o.schort) p.v(bol([[-br * 0.6, sy + 9], [0, sy + 11], [br * 0.6, sy + 9], [br * 1.02, hp - 12], [br * 1.1, hp + (w.groot ? 34 : 10)], [0, hp + (w.groot ? 38 : 12)], [-br * 1.1, hp + (w.groot ? 34 : 10)], [-br * 1.02, hp - 12]]), o.schort ?? w.schort)
      if (naam === 'sint') { p.v(vak(-3, sy + 2, 6, on - sy - 6, 1), '#E7B93C', { lijn: 0.6 }) }
    }
    const benen = () => {
      const bk = py ? '#9DB8D9' : w.broek ?? w.huid, ld = (w.groot ? 11 : 8.4) * dik, sk = buiten && !w.groot ? '#7A3B34' : w.schoen, ho = (w.groot ? 7 : 5) * dik
      const been = (q, kn, vt, neus) => { p.v(buis([[q * ho, hp], kn, vt], [ld * 1.1, ld, ld * 0.8]), bk); p.v(bol([[-4.6, -3.4], [2.4, -4], [8, -0.6], [8.4, 3], [1, 3.4], [-5, 3]].map(([x, y]) => [vt[0] + x * neus, vt[1] + y])), py ? '#C9D8EA' : sk) }
      const nz = t < -0.15 ? -1 : 1
      if (pose === 'loopt' || pose === 'ren') { const g = (pose === 'ren' ? 1.5 : 1) * (w.groot ? 13 : 8); been(-nz, [-nz * ho - nz * g * 0.1, hp / 2], [-nz * g * 1.5, pose === 'ren' ? -9 : -4], nz); been(nz, [nz * (ho + g * 0.5), hp / 2 - 1], [nz * (ho + g * 0.8), -3], nz) }
      else if (pose === 'zit') { const kn = w.groot ? 22 : 15, lg = w.groot ? 30 : 17; for (const q of [-1, 1]) been(q, [q * ho + nz * kn * (o.front ? 0.15 : 0.9), hp + (o.front ? kn * 0.35 : 2)], [q * ho + nz * kn * (o.front ? 0.2 : 1), hp + lg + 2], nz) }
      else if (pose === 'kniel') { for (const q of [-1, 1]) { const kx = q * ho * 1.3 + nz * (w.groot ? 11 : 7); p.v(buis([[q * ho, hp], [kx, hp + (w.groot ? 20 : 11)], [kx - nz * (w.groot ? 24 : 15), hp + (w.groot ? 22 : 12)]], [ld * 1.15, ld * 1.1, ld * 0.8]), bk) } }
      else if (!w.rok || buiten) for (const q of [-1, 1]) been(q, [q * ho, hp / 2], [q * ho, -3], q * (Math.abs(t) > 0.3 ? q * nz : 1))
      else for (const q of [-1, 1]) been(q, [q * ho, hp / 2], [q * ho, -3], nz)
    }
    const arm = (q, doel, vast, vorm) => {
      if (doel === 'geen') return
      const d = typeof doel === 'string' ? (() => { const h = HAND[doel] ?? HAND.neer, y = (h[1] + 59) * v + b.sch; return [q * h[0] * v, doel === 'kin' || doel === 'wang' || doel === 'mond' || doel === 'oog' || doel === 'haar' ? (h[1] + 77) * 1 + b.kop : y] })() : [q * doel[0] * v, (doel[1] + 59) * v + b.sch]
      const sch = [q * b.sx * 0.92 * dik, b.sch + 3], [el, h] = knik(sch, d, ...b.arm, d[1] < b.sch - 10 * v ? -q : q * (d[0] * q < b.sx * 0.6 ? 1 : 1) * (d[1] > b.sch + 5 ? -1 : -1)), hk = Math.atan2(h[1] - el[1], h[0] - el[0]) * 180 / Math.PI
      const hv = vorm ?? (typeof doel === 'string' && /^wijs/.test(doel) ? 'wijs' : doel === 'op' || doel === 'uit' ? 'open' : 'dicht'), mouw = [el[0] + (h[0] - el[0]) * 0.86, el[1] + (h[1] - el[1]) * 0.86]
      const teken = () => { handje(p, h[0], h[1], b.hand * (hv === 'dicht' ? 1 : 0.95), o.want ?? w.huid, hk, hv) }
      if (vast && vast.achterhand) vast.f(p, h[0], h[1], hk)
      teken(); p.v(buis([sch, el, mouw], [b.dik * 1.14 * dik, b.dik * 1.05, b.dik * 0.96]), kl, { tex }); p.v(buis([[mouw[0] - (mouw[0] - el[0]) * 0.22, mouw[1] - (mouw[1] - el[1]) * 0.22], [mouw[0] + (mouw[0] - el[0]) * 0.08, mouw[1] + (mouw[1] - el[1]) * 0.08]], [b.dik * 1.12, b.dik * 1.12], 1), donker(kl, 0.16), { tex: 'geen', lijn: 0.6 })
      if (vast && !vast.achterhand) { vast(p, h[0], h[1], hk); if (vast.hand !== 0) handje(p, h[0], h[1], b.hand * 0.92, o.want ?? w.huid, hk, 'dicht') }
    }
    if (naam === 'sint' || o.mantel) { const m = o.mantel ?? '#B3262E'; p.v(bol([[-14, b.sch - 4], [14, b.sch - 4], [26, b.sch + 30], [33, -4], [0, 0], [-33, -4], [-26, b.sch + 30]]), m) }
    if (o.armachter) arm(o.armachter, o[o.armachter < 0 ? 'L' : 'R'] ?? 'neer', o[o.armachter < 0 ? 'hl' : 'hr'])
    if (!o.half) benen(); p.op(0, hp, 1, () => p.op(0, -hp, 1, () => {
      romp()
      const kopje = () => p.op(t * 1.5, b.kop, b.kr, () => hoofd(p, w, o), o.kop ?? 0)
      p.v(buis([[0, b.sch + 1], [t, b.kop + 14]], [w.groot ? 11 : 8, w.groot ? 11 : 8]), w.huid, { tex: 'zacht', lijn: 0 })
      const voorkop = (d) => ['kin', 'wang', 'mond', 'oog', 'haar'].includes(d)
      for (const [q, n, h] of [[-1, 'L', 'hl'], [1, 'R', 'hr']]) if (o.armachter !== q && !voorkop(o[n]) && !o.sjaalvoor) arm(q, o[n] ?? 'neer', o[h], o[n + 'v'])
      kopje()
      const sj = o.sjaal === 0 ? 0 : o.sjaal ?? (buiten ? w.sjaal : 0)
      if (sj) { const y = b.sch - 1, r = w.groot ? 15 : 12.4; p.v(buis([[t * 2 + 5, y + 2], [t * 2 + 8, y + 12], [t * 2 + 7, y + (w.groot ? 30 : 21)]], [6.4, 6.8, 7.4]), sj, { tex: 'wol' }); p.v(bol([[-r, y - 4], [0, y - 1], [r, y - 4], [r * 0.98, y + 4], [0, y + 7.4], [-r * 0.98, y + 4]]), sj, { tex: 'wol' }) }
      for (const [q, n, h] of [[-1, 'L', 'hl'], [1, 'R', 'hr']]) if (o.armachter !== q && (voorkop(o[n]) || o.sjaalvoor)) arm(q, o[n], o[h], o[n + 'v'])
    }), o.helling ?? 0)
  }, 0, o.spiegel ? -1 : 1)
}
