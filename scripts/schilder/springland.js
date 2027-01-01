// Springland, wereld 2: de Dinovallei. Alles kijkt naar links, net als de andere bladen van Springland.
/* eslint-disable */
const WIT = '#FFF3DC', HOORN = '#F6E3B8', MOS = '#6FA84A', BLAD = '#4F9A5B', STEEN = '#9A7FA6', LAVA = '#F26B2E'
/** Een oog in de stijl van Springland: wit met een grote pupil die naar links kijkt, en een wenkbrauw. */
const kijker = (v, x, y, r, { boos = false, wenk = '#3B1811', kijk = -0.28 } = {}) => {
  v.vorm(cirkel(x, y, r * 0.92, r), { kleur: '#FFF6E6', mat: 'glad', lijn: r * 0.16, schaduw: 0.5, diep: 0.5 })
  const c = v.c; c.save(); c.beginPath(); c.ellipse(x, y, r * 0.9, r * 0.97, 0, 0, 7); c.clip()
  const px = x + kijk * r, py = y + r * 0.06, g = c.createRadialGradient(px, py + r * 0.2, 0, px, py, r * 0.62); g.addColorStop(0, '#7A3A4C'); g.addColorStop(0.55, '#3E1428'); g.addColorStop(1, '#200814')
  c.fillStyle = g; c.beginPath(); c.ellipse(px, py, r * 0.56, r * 0.66, 0, 0, 7); c.fill()
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(px - r * 0.18, py - r * 0.3, r * 0.17, r * 0.2, 0, 0, 7); c.fill(); c.globalAlpha = 0.6; c.beginPath(); c.arc(px + r * 0.2, py + r * 0.28, r * 0.09, 0, 7); c.fill(); c.restore()
  if (boos) v.vorm(`M${x - r * 1.35} ${y - r * 0.5}q${r * 0.2} ${-r * 0.6} ${r * 0.9} ${-r * 0.75}q${r * 0.9} ${-r * 0.35} ${r * 1.7} ${-r * 0.1}q${r * 0.3} ${r * 0.35} ${-r * 0.2} ${r * 0.5}q${-r * 1.1} ${-r * 0.05} ${-r * 2.1} ${r * 0.55}q${-r * 0.3} ${r * 0.05} ${-r * 0.3} ${-r * 0.2}z`, { kleur: wenk, mat: 'wol', lijn: r * 0.14, draai: [-14, x, y] })
}
const blos = (v, x, y, r) => { const c = v.c; c.save(); c.globalCompositeOperation = 'source-atop'; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(240,96,90,.55)'); g.addColorStop(1, 'rgba(240,96,90,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore() }
const stip = (v, x, y, r, kleur) => { v.vorm(cirkel(x, y, r, r * 0.9), { kleur, mat: 'wol', lijn: 0, schaduw: 0.35, diep: 0.5 }); v.steek(cirkel(x, y, r * 0.72, r * 0.62), { dik: 1.1, steek: [2.8, 2.2], kleur: helder(kleur, 0.55) }) }
/** Een varentak van lengte l die vanaf (x, y) in richting `draai` groeit. */
const varenblad = (v, x, y, l, draai = 0, kleur = BLAD) => {
  const a = (draai * Math.PI) / 180, buig = draai * 0.006, p = (u, z) => { const h = a + buig * u, d = u * l; return [x + Math.sin(a + buig * u * 0.5) * d + Math.cos(h) * z, y - Math.cos(a + buig * u * 0.5) * d + Math.sin(h) * z] }
  const n = Math.max(4, Math.round(l / 13)), b = l * 0.3
  for (let i = 0; i < n; i++) for (const k of [-1, 1]) { const u = 0.16 + (i / n) * 0.74, w = b * Math.sin(Math.min(1, (1.16 - u) * 1.1) * 1.5), [q, r] = p(u, 0), [s, t] = p(u + 0.16, k * w), h = ((a + buig * u) * 180) / Math.PI
    v.vorm(cirkel((q + s) / 2, (r + t) / 2, Math.hypot(s - q, t - r) * 0.56, l * 0.052 + 1.6), { kleur: i % 2 ? kleur : helder(kleur, 0.12), mat: 'wol', lijn: Math.min(3, l * 0.032), schaduw: 0.5, draai: [(Math.atan2(t - r, s - q) * 180) / Math.PI, (q + s) / 2, (r + t) / 2] }); void h }
  const [t1, t2] = p(1, 0), [m1, m2] = p(0.5, 0); v.streep(`M${x} ${y}Q${m1} ${m2} ${t1} ${t2}`, LIJN, l * 0.06 + 1.6); v.streep(`M${x} ${y}Q${m1} ${m2} ${t1} ${t2}`, '#CDE58A', l * 0.026 + 0.6)
}
/** De afdruk van een dinopoot met drie tenen. */
const voetspoor = (v, x, y, r, draai = 0, kleur = '#F8DDA0', lijn = 2.4) => { const o = { kleur, mat: 'wol', lijn, schaduw: 0.5, draai: [draai, x, y] }; for (const [a, h] of [[-38, 0.96], [38, 0.96], [0, 1.24]]) { const q = (a * Math.PI) / 180, tx = x + Math.sin(q) * r * h, ty = y - Math.cos(q) * r * h, cs = Math.cos(q), sn = Math.sin(q), b = r * 0.26, pt = (u, w) => `${(x + (tx - x) * u + cs * w).toFixed(1)} ${(y + (ty - y) * u + sn * w).toFixed(1)}`; v.vorm(`M${pt(0, -b * 0.7)}C${pt(0.5, -b * 1.5)} ${pt(0.85, -b)} ${pt(1, 0)}C${pt(0.85, b)} ${pt(0.5, b * 1.5)} ${pt(0, b * 0.7)}z`, o) } v.vorm(cirkel(x, y + r * 0.12, r * 0.5, r * 0.42), o) }
const STUK = {
  // ---------- dieren ----------
  driehoorn: [200, 168, (v) => {
    const k = '#E88A3C', w = { mat: 'wol', lijn: 3.4 }
    v.vorm('M150 92q34 4 42 30q2 12-8 10q-14-14-36-8z', { kleur: k, ...w })
    v.vorm('M108 52c40 0 64 24 64 56c0 32-26 46-64 46s-60-14-60-46c0-32 22-56 60-56z', { kleur: k, ...w })
    for (const [x, y, r] of [[132, 78, 9], [152, 100, 10], [130, 108, 7]]) stip(v, x, y, r, '#F8C05A')
    v.steek('M118 62q36 14 42 52', { kleur: '#FFD9A0' })
    // kraag met schulpen
    for (const [x, y] of [[62, 24], [84, 14], [106, 22], [122, 42], [126, 66], [118, 90], [102, 108]]) v.vorm(cirkel(x, y, 13), { kleur: '#36988F', mat: 'wol', lijn: 3.2 })
    v.vorm('M52 28q28-20 54 0q22 20 14 52q-8 30-36 34q-40 0-46-38q-2-34 14-48z', { kleur: '#45B0A2', ...w }); v.steek('M60 34q24-16 44 2q18 16 11 42', { dik: 2 })
    // kop
    v.vorm('M66 46c26 0 40 18 40 42c0 26-18 40-44 40c-30 0-50-10-52-28c-2-14 8-20 14-28c8-14 20-26 42-26z', { kleur: helder(k, 0.12), ...w })
    v.vorm('M12 92q-8 16 6 24q12 4 22-4q-14-6-16-22q-8-4-12 2z', { kleur: HOORN, mat: 'glad', lijn: 3 })
    for (const [x, y, s] of [[88, 54, 1], [58, 48, 1.1]]) v.vorm(`M${x - 9 * s} ${y + 6}q${-4 * s} ${-26 * s} ${-16 * s} ${-36 * s}q${26 * s} ${4 * s} ${36 * s} ${32 * s}q${-8 * s} ${8 * s} ${-20 * s} ${4 * s}z`, { kleur: HOORN, mat: 'glad', lijn: 3.2 })
    v.vorm('M20 76q-6-14-4-24q16 6 18 20q-6 6-14 4z', { kleur: HOORN, mat: 'glad', lijn: 3 })
    kijker(v, 60, 82, 13, { boos: true, wenk: '#8C3A1E' }); v.streep('M24 116q14-8 28 0', LIJN, 3.4); blos(v, 78, 104, 13)
  }],
  voetdino: [92, 64, (v) => {
    v.vorm('M34 6q22-6 34 8q10 14 8 34q-2 8-14 8h-44q-14-2-12-14q2-12 18-14q8-4 10-22z', { kleur: '#E88A3C', mat: 'wol', lijn: 3.4 })
    for (const x of [14, 29, 44]) v.vorm(`M${x - 7} 55q0-13 8-13q8 0 8 13z`, { kleur: HOORN, mat: 'glad', lijn: 2.4 })
  }],
  stekelbol: [210, 150, (v) => {
    const k = '#5C8FC4', w = { mat: 'wol', lijn: 3.4 }, punt = (x, y, s, d) => v.vorm(`M${x - 13 * s} ${y + 8 * s}q${8 * s} ${-18 * s} ${13 * s} ${-38 * s}q${5 * s} ${20 * s} ${13 * s} ${38 * s}q${-13 * s} ${7 * s} ${-26 * s} 0z`, { kleur: '#F2C24B', mat: 'glad', lijn: 3.2, draai: [d, x, y + 8 * s] })
    v.vorm('M150 112q26 2 34-18q6-6 12 0q4 30-26 40q-18 4-28-2z', { kleur: k, ...w }); v.vorm(cirkel(190, 88, 15, 14), { kleur: '#3F6EA8', ...w })
    for (const [x, y, sc, d] of [[78, 42, 0.9, -24], [150, 52, 0.95, 34]]) punt(x, y, sc, d)
    v.vorm('M110 34c44 0 62 32 62 62c0 30-24 46-62 46s-60-18-60-46c0-32 22-62 60-62z', { kleur: k, ...w })
    v.vorm('M60 84q10-50 52-52q46 0 60 54q-10 14-22 4q-10 14-26 2q-12 14-28 2q-14 12-36-10z', { kleur: '#3F6EA8', ...w }); v.steek('M70 82q12-38 42-39q36 0 48 40', { dik: 2 })
    for (const [x, y, sc, d] of [[92, 44, 1.1, -12], [116, 42, 1.15, 4], [140, 50, 1.1, 22]]) punt(x, y, sc, d)
    v.vorm('M56 72c24-4 40 12 40 34c0 24-18 34-42 34c-28 0-46-10-46-28c0-18 22-36 48-40z', { kleur: helder(k, 0.18), ...w })
    kijker(v, 52, 98, 13, { boos: true, wenk: '#2A4D80' }); v.streep('M16 118q12-7 24 1', LIJN, 3.4); v.streep('M13 104l.1 .1', LIJN, 4.5); blos(v, 74, 120, 12)
  }],
  vlieger: [190, 130, (v) => {
    const k = '#E4637F', w = { mat: 'wol', lijn: 3.4 }
    v.vorm('M150 74q20-10 32-4q-2 14-14 18q8 6 2 14q-18 2-30-12z', { kleur: '#B83F63', ...w })
    v.vorm('M88 30q30-26 62-20q-8 22-34 34z', { kleur: '#F2B632', ...w })
    v.vorm('M112 40c28 0 46 18 46 40c0 24-20 38-46 38s-48-14-48-38c0-22 20-40 48-40z', { kleur: k, ...w })
    v.vorm('M70 92q14 26 46 26q26 0 38-20q-20 8-40 2q-22-8-44-8z', { kleur: '#FFD9C9', mat: 'wol', lijn: 0, schaduw: 0, diep: 0.5 })
    v.vorm('M76 52q-34 2-66 26q-4 6 4 8q36 2 64 12z', { kleur: HOORN, mat: 'glad', lijn: 3.4 }); v.streep('M14 82q34-6 62-4', '#8C5A32', 2.4)
    v.vorm('M88 34c20 0 32 12 32 32c0 20-14 32-34 32s-30-14-28-34c2-18 12-30 30-30z', { kleur: helder(k, 0.1), ...w })
    kijker(v, 82, 62, 13, { boos: true, wenk: '#8C2A4A' }); blos(v, 98, 82, 11)
  }],
  vleugeldino: [150, 130, (v) => {
    v.vorm('M12 116q-4-60 40-98q10-8 18 0q40 14 72 62q2 10-8 8q-14-4-22 6q-10-6-20 6q-12-4-20 8q-14-4-24 8q-16-2-26 8q-8 2-10-8z', { kleur: '#F2845C', mat: 'wol', lijn: 3.4 })
    v.steek('M24 104q2-46 34-76M58 30q20 26 20 60M60 28q34 18 50 54', { dik: 2, kleur: '#FFE0B8' })
  }],
  bolbuik: [230, 170, (v) => {
    const k = '#8BBF4A', w = { mat: 'wol', lijn: 3.6 }
    v.vorm('M176 128q34 0 46-24q6 30-22 44q-16 8-34 4z', { kleur: k, ...w })
    for (const [x, y, d] of [[62, 64, -16], [158, 62, 16]]) { v.vorm(`M${x - 13} ${y + 30}q-4-40 6-52q12-6 18 4q8 24 0 48z`, { kleur: k, ...w, draai: [d, x, y + 20] }); for (const q of [-7, 1, 9]) v.vorm(cirkel(x + q + d * 0.62, y - 18 + Math.abs(q - 1) * 0.5, 4.4, 5), { kleur: HOORN, mat: 'glad', lijn: 1.8, schaduw: 0.3 }) }
    v.vorm('M112 58c52 0 80 26 80 60c0 30-30 46-80 46s-82-16-82-46c0-34 30-60 82-60z', { kleur: k, ...w })
    v.vorm('M112 50c40 0 62 16 62 36c0 20-24 30-62 30s-62-10-62-30c0-20 22-36 62-36z', { kleur: '#FFE3A6', ...w, diep: 1.2 }); v.steek(cirkel(112, 82, 50, 24), { kleur: '#E88533', dik: 2.4, steek: [6, 4.4] })
    v.knoop(112, 84, 10, '#E4573C')
    v.vorm('M50 92c22 0 36 14 36 34c0 22-16 34-40 34s-40-12-40-32c0-20 20-36 44-36z', { kleur: helder(k, 0.14), ...w })
    for (const y of [124]) for (const x of [34, 62]) { v.streep(`M${x - 8} ${y}q8-9 16 0`, LIJN, 3.6) } v.streep('M36 140q11 9 22 0', LIJN, 3.4); blos(v, 24, 138, 10); blos(v, 72, 138, 10); for (const x of [43, 53]) v.streep(`M${x} 130l.1 .1`, LIJN, 3)
  }],
  // de langnek: zijn platte kop is een lift, zijn nek bestaat uit houten kralen
  langnek: [360, 190, (v) => {
    const k = '#4FA7A0', w = { mat: 'wol', lijn: 4 }
    v.vorm('M252 92q54-6 74 26q12 30-4 66h-84q-4-40-34-56z', { kleur: k, ...w })
    v.vorm('M64 46q110-16 222-4q54 8 58 48q0 46-64 54q-90 14-196 6q-66-6-70-50q2-44 50-54z', { kleur: helder(k, 0.08), ...w })
    v.vorm('M20 110q60 26 160 24q70-2 120-14q-20 24-60 26q-90 10-160 4q-50-6-60-40z', { kleur: '#CFEBD0', mat: 'wol', lijn: 0, schaduw: 0, diep: 0.5 })
    v.streep('M24 108q40 22 128 20', LIJN, 4); for (const x of [26, 42]) v.streep(`M${x} ${82 - (x - 26) * 0.5}l.1 .1`, LIJN, 6)
    for (const x of [96, 128]) stip(v, x + 130, 104 - (x - 96) * 0.3, 11, '#F2C24B')
    kijker(v, 168, 88, 17, { kijk: -0.2 }); blos(v, 196, 114, 18)
    v.vorm('M42 30q140-20 276 0q12 4 10 20q-2 16-14 18q-14 10-26-1q-14 11-28 0q-14 11-28 0q-14 11-28 0q-14 11-28 0q-14 11-28 0q-14 11-28 0q-14 11-28 0q-14 11-28 0q-22 8-26-16q-2-16 4-21z', { kleur: '#D8443A', ...w, lijn: 3.6 }); v.steek('M50 42q130-16 260 0', { dik: 2.6, steek: [7, 5] })
    for (const x of [90, 180, 270]) v.knoop(x, 52 - Math.sin((x - 42) / 276 * 3.14) * 6, 7)
  }],
  nekkraal: [100, 62, (v) => { v.vorm(blok(6, 6, 88, 50, 22), { kleur: '#4FA7A0', mat: 'wol', lijn: 4 }); v.steek('M12 31h76', { dik: 2.2, steek: [6, 4.4] }) }],
  bot: [300, 92, (v) => { // een bot aan touwen dat losschiet
    v.vorm('M44 24q-6-20 14-20q18 0 20 18h144q2-18 20-18q20 0 14 20q22-4 26 14q2 20-20 22q6 22-16 24q-18 0-22-18h-148q-4 18-22 18q-22-2-16-24q-22-2-20-22q4-18 26-14z', { kleur: '#F4E4BE', mat: 'wol', lijn: 4, diep: 1.1 })
    v.steek('M92 36h116', { kleur: '#C99A5B', dik: 2.4, steek: [7, 5] }); for (const [x, y] of [[40, 40], [260, 40]]) v.streep(`M${x - 6} ${y}q6 6 12 0`, '#C9A468', 2.4)
  }],
  boomstam: [420, 210, (v) => { // een holle stam vol mos: zwevend eiland
    for (const [x, l] of [[70, 46], [130, 30], [300, 52], [356, 32]]) { v.streep(`M${x} 120q10 ${l * 0.6} 0 ${l + 24}`, LIJN, 7); v.streep(`M${x} 120q10 ${l * 0.6} 0 ${l + 24}`, '#5B9C48', 3.6); v.vorm(cirkel(x, 146 + l, 9, 12), { kleur: '#E4637F', mat: 'wol', lijn: 3 }) }
    v.vorm('M40 52h330q34 4 36 40q-2 40-40 44h-322q-34-6-34-44q2-36 30-40z', { kleur: '#A9683A', mat: 'hout', lijn: 4.4 }); for (const y of [88, 108, 122]) v.streep(`M70 ${y}q80 ${y % 3 ? 7 : -6} 170 0t110 2`, '#6E3D22', 2.2, 0.6)
    v.vorm(cirkel(376, 94, 26, 36), { kleur: '#E9BE82', mat: 'hout', lijn: 4 }); v.streep(cirkel(376, 94, 16, 24), '#A9683A', 2.6); v.streep(cirkel(376, 94, 7, 11), '#A9683A', 2.6)
    v.vorm('M20 34q190-20 380 0q16 6 12 24q-2 16-18 16q-16 16-32-1q-16 18-34 1q-16 16-34 0q-16 18-34 0q-16 16-34 0q-16 18-34 0q-16 16-34 0q-16 18-34 0q-16 16-34 0q-16 16-32 0q-22 10-34-2q-16-4-12-22q2-12 8-16z', { kleur: MOS, mat: 'wol', lijn: 4 }); v.steek('M28 50q180-18 364 0', { dik: 2.6, steek: [8, 6], kleur: '#DDF0A8' })
    for (const [x, s] of [[46, 1], [352, 0.9]]) varenblad(v, x, 34, 34 * s, 5)
  }],
  // ---------- gevaar ----------
  ammoniet: [320, 320, (v) => {
    const k = '#B45F8E', punt = (a, r) => [160 + Math.cos(a) * r, 160 + Math.sin(a) * r]
    v.vorm(cirkel(160, 160, 148), { kleur: k, mat: 'wol', lijn: 6, diep: 1.1 })
    for (let i = 0; i < 20; i++) { const a = i * 0.31416; const [x1, y1] = punt(a, 100), [x2, y2] = punt(a + 0.1, 144); v.streep(`M${x1} ${y1}Q${punt(a + 0.16, 122).join(' ')} ${x2} ${y2}`, '#6E2A58', 5, 0.75) }
    let d = ''; for (let i = 0; i <= 150; i++) { const a = i * 0.1, r = 150 * Math.pow(0.905, a); const [x, y] = punt(-a + 0.6, r); d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}` } v.streep(d, LIJN, 9); v.steek(d, { kleur: '#F8C9DA', dik: 2.6, steek: [8, 6], draai: [14, 160, 160] })
    for (let i = 0; i < 7; i++) { const [x, y] = punt(i * 0.9 + 0.4, 76); stip(v, x, y, 9, '#F2C24B') }
  }],
  ammoogen: [150, 90, (v) => { kijker(v, 44, 54, 25, { boos: true, wenk: '#6E2A58' }); kijker(v, 104, 52, 25, { boos: true, wenk: '#6E2A58' }) }],
  druipsteen: [110, 190, (v) => {
    v.vorm('M8 8q46-10 94 0q4 30-14 70q-12 62-32 102q-8 6-12 0q-20-50-28-104q-14-40-8-68z', { kleur: '#8C7BD0', mat: 'wol', lijn: 4.4, diep: 1.3 }); v.vorm('M18 10q36-8 74 0q-2 26-12 36q-14 10-24-4q-12 16-26 2q-12-10-12-34z', { kleur: '#B9ACF0', mat: 'wol', lijn: 3 })
    v.steek('M40 64q6 50 14 84', { dik: 2.4, steek: [7, 5] }); v.streep('M70 62q-2 36-10 66', '#D9D0FF', 5, 0.6)
  }],
  kristaldoorn: [300, 100, (v) => {
    for (const [x, h, d, kl] of [[40, 56, -16, '#7AD3E0'], [78, 80, -6, '#A78BE8'], [122, 62, 6, '#F08AC0'], [162, 84, -4, '#7AD3E0'], [204, 62, 10, '#A78BE8'], [244, 72, 4, '#F08AC0'], [272, 44, 20, '#7AD3E0']]) { v.vorm(`M${x - 17} 96l3 ${-h * 0.6}l14 ${-h * 0.4}l14 ${h * 0.4}l3 ${h * 0.6}z`, { kleur: kl, mat: 'glad', lijn: 3.8, draai: [d, x, 92] }); v.streep(`M${x - 3} ${92 - h * 0.1}l${h * 0.01 * d} ${-h * 0.62}`, '#FFFFFF', 3, 0.55) }
    v.vorm('M10 98q4-16 30-14q18-10 36 0q22-10 44 0q24-10 46 0q20-8 42 0q24-10 44 0q34-4 38 14z', { kleur: '#5D4A86', mat: 'wol', lijn: 3.8 })
  }],
  lavadoorn: [300, 100, (v) => {
    for (const [x, h, d] of [[40, 52, -16], [80, 78, -6], [122, 58, 6], [164, 84, -4], [206, 60, 10], [244, 72, 4], [272, 44, 20]]) { v.vorm(`M${x - 18} 96q12 ${-h * 0.4} 18 ${-h}q8 ${h * 0.5} 18 ${h}z`, { kleur: '#5A3350', mat: 'wol', lijn: 3.8, draai: [d, x, 92] }); v.vorm(`M${x - 9} ${98 - h * 0.62}q6 ${-h * 0.14} 9 ${-h * 0.36}q4 ${h * 0.2} 9 ${h * 0.36}q-9 7-18 0z`, { kleur: LAVA, mat: 'glad', lijn: 2.6, draai: [d, x, 92], schaduw: 0 }) }
    v.vorm('M10 98q4-16 30-14q18-10 36 0q22-10 44 0q24-10 46 0q20-8 42 0q24-10 44 0q34-4 38 14z', { kleur: '#E2572B', mat: 'wol', lijn: 3.8 })
  }],
  barst: [160, 120, (v) => { // gebarsten steen die een stamp niet overleeft
    v.vorm(blok(4, 4, 152, 112, 16), { kleur: '#E3B368', mat: 'wol', lijn: 4, diep: 1.1 }); v.steek(blok(14, 14, 132, 92, 11), { dik: 2.2, steek: [6, 5], kleur: '#FFF0C8' })
    v.streep('M80 8l-12 22l16 16l-22 24l12 18l-10 26M84 46l26 8l12 24l22 4M62 70l-26-6l-20 14', LIJN, 5); v.streep('M80 8l-12 22l16 16l-22 24l12 18l-10 26M84 46l26 8l12 24l22 4M62 70l-26-6l-20 14', '#8A4B28', 2)
    for (const [x, y, d] of [[114, 32, 20], [34, 36, -16], [118, 96, 4]]) voetspoor(v, x, y, 13, d)
  }],
  // ---------- versiering ----------
  varen: [200, 140, (v) => { for (const d of [-48, 48, -22, 24, 0]) varenblad(v, 100, 132, d ? 92 : 106, d) }],
  palmpje: [170, 230, (v) => {
    v.vorm('M70 226q6-70-4-134q18-8 34 0q0 70 8 134q-20 6-38 0z', { kleur: '#B9743E', mat: 'hout', lijn: 4 }); for (const y of [112, 136, 160, 184, 208]) v.streep(`M68 ${y}q18 10 36 0`, LIJN, 3, 0.7)
    for (const d of [-112, 112, -78, 78, -40, 40, 0]) varenblad(v, 84, 92, 78, d, '#5FAF5A')
    for (const [x, y] of [[70, 100], [98, 98], [84, 108]]) v.vorm(cirkel(x, y, 11), { kleur: '#8A4A2A', mat: 'wol', lijn: 3 })
  }],
  ei: [110, 130, (v) => { v.vorm('M55 6c28 0 46 44 46 74c0 30-20 46-46 46s-46-16-46-46c0-30 18-74 46-74z', { kleur: '#FFE9C2', mat: 'wol', lijn: 4 }); for (const [x, y, r] of [[38, 48, 9], [74, 66, 12], [36, 88, 11], [72, 102, 8]]) stip(v, x, y, r, '#E4637F') }],
  eibaby: [140, 160, (v) => {
    v.vorm('M70 20c30 0 42 20 42 42c0 24-16 40-42 40s-42-16-42-40c0-22 12-42 42-42z', { kleur: '#8BBF4A', mat: 'wol', lijn: 4 }); for (const [x, y, d] of [[54, 18, -16], [72, 12, 0], [90, 18, 16]]) v.vorm(`M${x - 8} ${y + 10}l8-18l8 18z`, { kleur: '#F2B632', mat: 'wol', lijn: 3, draai: [d, x, y] })
    kijker(v, 54, 58, 10, { kijk: 0 }); kijker(v, 88, 58, 10, { kijk: 0 }); v.streep('M62 76q9 8 18 0', LIJN, 3.4); blos(v, 42, 76, 10); blos(v, 100, 76, 10)
    v.vorm('M18 94l16-12l16 14l18-14l18 14l18-14l18 12c4 44-22 62-52 62s-56-18-52-62z', { kleur: '#FFE9C2', mat: 'wol', lijn: 4 }); stip(v, 46, 120, 11, '#5C8FC4'); stip(v, 92, 124, 13, '#5C8FC4')
  }],
  schelp: [120, 90, (v) => { v.vorm('M10 84q-4-50 46-64q50 2 56 64z', { kleur: '#C7A2D8', mat: 'wol', lijn: 4 }); v.streep('M60 78q-26-4-20-26q14-20 34-6q12 18-6 24q-14 0-10-14', LIJN, 4.6); v.streep('M60 78q-26-4-20-26q14-20 34-6q12 18-6 24q-14 0-10-14', '#F4E4BE', 1.8) }],
  kristal: [120, 140, (v) => { for (const [x, h, b, d, kl] of [[36, 84, 16, -18, '#F08AC0'], [86, 76, 15, 20, '#7AD3E0'], [60, 122, 19, 2, '#A78BE8']]) { v.vorm(`M${x - b} 134l2 ${-h * 0.7}l${b - 2} ${-h * 0.3}l${b - 2} ${h * 0.3}l2 ${h * 0.7}z`, { kleur: kl, mat: 'glad', lijn: 4, draai: [d, x, 130] }); v.streep(`M${x - b * 0.3 + d * h * 0.002} ${126 - h * 0.1}l${d * h * 0.014} ${-h * 0.55}`, '#FFFFFF', 4, 0.5) } }],
  kegel: [90, 130, (v) => { v.vorm('M6 124q20-30 28-100q10-20 22 0q8 70 28 100q-40 8-78 0z', { kleur: '#8C7BD0', mat: 'wol', lijn: 4 }); v.steek('M44 34q-2 50-12 78', { dik: 2.2, steek: [6, 5] }) }],
  gloeipad: [110, 110, (v) => { gloed(v, 55, 44, 54, '120,240,220'); v.vorm('M44 48h20q2 30 8 54q-18 6-34 0q6-26 6-54z', { kleur: '#F4E4BE', mat: 'wol', lijn: 3.6 }); v.vorm('M10 52q4-40 45-42q42 2 46 42q-44 16-91 0z', { kleur: '#3FC2B4', mat: 'wol', lijn: 4 }); for (const [x, y, r] of [[36, 32, 7], [66, 26, 8], [80, 44, 6]]) v.vorm(cirkel(x, y, r), { kleur: '#D8FFF0', mat: 'glad', lijn: 2, schaduw: 0 }) }],
  vlamplant: [110, 130, (v) => { for (const [d, h, kl] of [[-34, 84, '#D8443A'], [34, 84, '#D8443A'], [-12, 104, '#F2832E'], [14, 100, '#F2832E'], [0, 84, '#F8C33C']]) v.vorm(`M40 122q-14 ${-h * 0.5} 15 ${-h}q30 ${h * 0.5} 15 ${h}z`, { kleur: kl, mat: 'wol', lijn: 3.6, draai: [d, 55, 120] }) }],
  lavasteen: [130, 90, (v) => { v.vorm('M8 84q-4-34 26-44q10-30 40-28q34 4 34 36q20 10 14 36z', { kleur: '#6A4460', mat: 'wol', lijn: 4 }); v.streep('M36 76l12-18l-6-16M76 78l-4-22l16-14l-4-16', LIJN, 7); v.streep('M36 76l12-18l-6-16M76 78l-4-22l16-14l-4-16', '#FF9A3C', 3.4) }],
  eipoort: [330, 330, (v) => { // het einde van een level: een reuzenei met een deur
    for (const [x, y, d] of [[58, 312, -22], [272, 312, 22]]) for (const q of [-24, 0, 22]) varenblad(v, x, y, 62, d + q)
    v.vorm('M165 8c82 0 134 120 134 196c0 76-54 118-134 118s-134-42-134-118c0-76 52-196 134-196z', { kleur: '#FFE9C2', mat: 'wol', lijn: 5.4, diep: 1.1 })
    for (const [x, y, r, kl] of [[104, 92, 24, '#E4637F'], [206, 70, 20, '#45B0A2'], [254, 160, 26, '#F2B632'], [66, 180, 22, '#45B0A2'], [150, 44, 12, '#F2B632'], [62, 250, 15, '#F2B632'], [270, 234, 18, '#E4637F']]) stip(v, x, y, r, kl)
    v.vorm('M165 110c44 0 66 40 66 84v118h-132v-118c0-44 22-84 66-84z', { kleur: '#C98A4B', mat: 'hout', lijn: 5 }); v.vorm('M165 128c34 0 50 32 50 66v116h-100v-116c0-34 16-66 50-66z', { kleur: '#36988F', mat: 'hout', lijn: 4 })
    for (const x of [140, 165, 190]) v.streep(`M${x} ${x === 165 ? 130 : 142}V308`, LIJN, 2.4, 0.6)
    gloed(v, 165, 190, 60); v.vorm(cirkel(165, 188, 24), { kleur: '#FFD765', mat: 'glad', lijn: 4 }); v.streep('M165 165v46M142 188h46', LIJN, 4); v.vorm(cirkel(200, 244, 8), { kleur: '#F2B632', mat: 'glad', lijn: 3 })
    for (const [x, y, d] of [[50, 322, 0], [280, 322, 0]]) for (const q of [-36, 36, 0]) varenblad(v, x, y, 44, d + q)
  }],
  // ---------- de kracht ----------
  slof: [160, 110, (v) => { // een dinosloffen: kijkt naar rechts, zoals het figuurtje
    v.vorm('M12 20q24-16 56-6q8 24 24 32q42 2 50 32q4 24-18 26h-104q-16-2-16-22q0-34 8-62z', { kleur: '#7CC04A', mat: 'wol', lijn: 5 }); v.vorm('M8 10q34-14 66 0q8 14-2 24q-32 10-62 2q-10-14-2-26z', { kleur: '#B9E07A', mat: 'pluche', lijn: 4.4 })
    for (const x of [92, 116, 138]) v.vorm(`M${x - 13} 104q-2-24 11-26q14 2 14 26z`, { kleur: HOORN, mat: 'glad', lijn: 3.6 }); stip(v, 42, 62, 11, '#F2B632'); stip(v, 66, 78, 8, '#F2B632')
  }],
  // ---------- de eindbaas: Zuigorex, een stofzuiger-tyrannosaurus ----------
  baaslijf: [330, 250, (v) => {
    const rood = '#D8443A'
    v.vorm('M70 120q0-84 104-92q112 0 128 88q8 74-40 104h-156q-40-20-36-100z', { kleur: rood, mat: 'glad', lijn: 6, diep: 1.1 })
    v.vorm('M68 142q120 30 236-8q4 60-42 86h-156q-38-20-38-78z', { kleur: '#F2B632', mat: 'wol', lijn: 5 }); v.steek('M78 156q112 24 216-8', { dik: 3, steek: [9, 7] })
    for (const [x, y] of [[126, 186], [156, 190], [186, 190], [216, 184]]) v.streep(`M${x} ${y - 14}v28`, LIJN, 7)
    v.vorm(cirkel(262, 96, 24), { kleur: '#4A3A5E', mat: 'glad', lijn: 4.6 }); v.vorm(cirkel(262, 96, 12), { kleur: '#F6E3B8', mat: 'glad', lijn: 3 })
    for (const [x, y, d] of [[118, 34, -22], [158, 32, -8], [200, 32, 8], [240, 36, 24]]) v.vorm(`M${x - 22} ${y + 16}q6-26 22-42q18 14 22 42q-22 10-44 0z`, { kleur: '#45B0A2', mat: 'wol', lijn: 4.6, draai: [d, x, y + 10] })
  }],
  baaspoot: [110, 130, (v) => { v.vorm('M28 8q30-10 56 4q14 30 4 64q16 6 14 34q-2 12-18 12h-62q-18-2-16-18q2-18 22-24q-10-36 0-72z', { kleur: '#45B0A2', mat: 'wol', lijn: 5 }); for (const x of [20, 42, 64]) v.vorm(`M${x - 11} 121q0-22 11-22q12 0 12 22z`, { kleur: HOORN, mat: 'glad', lijn: 3.4 }) }],
  baasarm: [80, 70, (v) => { v.vorm('M70 10q-10-8-26 2q-22 14-34 38q2 12 14 8q18-10 40-16q16-14 6-32z', { kleur: '#45B0A2', mat: 'wol', lijn: 4.4 }); for (const [x, y] of [[12, 46], [22, 56]]) v.vorm(cirkel(x, y, 6, 7), { kleur: HOORN, mat: 'glad', lijn: 2.6 }) }],
  slangring: [110, 54, (v) => { v.vorm(blok(6, 6, 98, 42, 20), { kleur: '#5B4A78', mat: 'glad', lijn: 5 }); v.streep('M22 18h66', '#C9B8EC', 5, 0.55) }],
  baaskop: [330, 260, (v) => {
    const k = '#45B0A2', w = { mat: 'wol', lijn: 6 }
    for (const [x, y, d] of [[250, 30, 20], [286, 58, 42], [304, 96, 64]]) v.vorm(`M${x - 20} ${y + 14}q6-24 20-38q16 14 20 38q-20 10-40 0z`, { kleur: '#F2B632', mat: 'wol', lijn: 4.6, draai: [d, x, y + 8] })
    v.vorm('M206 20c66 0 108 40 108 98c0 60-44 96-110 96c-70 0-106-34-106-88c0-62 40-106 108-106z', { kleur: k, ...w })
    // de mond is een zuigmond: een brede trechter met borstels
    v.vorm('M150 84q-60 4-112-36q-20 4-26 84q0 86 24 96q60-36 118-28z', { kleur: '#5B4A78', mat: 'glad', lijn: 6 }); for (const y of [0, 1, 2]) v.streep(`M${78 + y * 24} ${78 + y * 6}q-16 58 0 ${116 - y * 12}`, '#C9B8EC', 4, 0.5)
    v.vorm('M34 42c18 0 28 44 28 92s-10 98-28 98s-28-50-28-98s10-92 28-92z', { kleur: '#8E77C0', mat: 'glad', lijn: 6 }); v.vorm('M33 58c12 0 18 38 18 76s-6 80-18 80s-18-42-18-80s6-76 18-76z', { kleur: '#22102C', mat: 'wol', lijn: 3, schaduw: 0 })
    for (const y of [62, 86, 110, 134, 158, 182, 206]) v.vorm(`M44 ${y - 9}l-20 9l20 9z`, { kleur: WIT, mat: 'glad', lijn: 3, schaduw: 0.4 })
    v.vorm('M132 74q40-8 78 6q20 40 0 104q-36 18-80 10q24-60 2-120z', { kleur: k, mat: 'wol', lijn: 5 }); v.steek('M206 88q16 40-2 88', { dik: 3, steek: [9, 7] })
    kijker(v, 196, 84, 32, { boos: true, wenk: '#1F6F68' }); blos(v, 248, 140, 30); for (const [x, y] of [[262, 176], [284, 150], [236, 192]]) stip(v, x, y, 11, '#8FD6B0')
  }],
  stofzak: [270, 230, (v) => {
    v.vorm('M132 26c70 0 124 42 124 104c0 60-46 92-120 92s-124-34-124-92c0-62 52-104 120-104z', { kleur: '#E8C486', mat: 'wol', lijn: 6, diep: 1.2 }); v.vorm('M34 92q34-52 84-58q-6 60-52 96q-32-4-32-38z', { kleur: '#E4637F', mat: 'wol', lijn: 4 }); v.vorm('M176 150q40-10 66-4q-16 46-70 66q-14-30 4-62z', { kleur: '#5C8FC4', mat: 'wol', lijn: 4 })
    v.steek('M40 92q30-46 70-52M184 158q28-6 48-4', { dik: 2.8, steek: [8, 6] }); v.vorm(blok(96, 10, 76, 26, 10), { kleur: '#A9683A', mat: 'hout', lijn: 5 }); v.streep('M134 40v172', LIJN, 9); v.steek('M134 44v164', { kleur: '#F2D46A', dik: 5, steek: [5, 5] }); v.vorm(blok(124, 96, 20, 32, 8), { kleur: '#F2B632', mat: 'glad', lijn: 4 })
  }],
  stekker: [120, 70, (v) => { for (const y of [22, 44]) v.vorm(blok(84, y - 5, 32, 10, 4), { kleur: '#C9CED6', mat: 'glad', lijn: 3.6 }); v.vorm('M10 26q30-20 78-18v52q-50 2-78-16q-6-10 0-18z', { kleur: '#F2B632', mat: 'glad', lijn: 5 }) }],
  stofpluis: [130, 110, (v) => {
    v.vorm('M64 14c30 0 54 16 54 44c0 28-22 42-54 42s-54-14-54-42c0-26 22-44 54-44z', { kleur: '#A99BB0', mat: 'pluche', lijn: 3, haar: 6 }); v.vorm(cirkel(64, 60, 40, 32), { kleur: '#BDB0C4', mat: 'pluche', lijn: 0, haar: 6, schaduw: 0 })
    kijker(v, 42, 56, 13, { boos: true, wenk: '#5B4A62' }); kijker(v, 76, 56, 13, { boos: true, wenk: '#5B4A62' }); v.streep('M46 82q12-8 24 0', LIJN, 3.6)
  }],
}

// ---------- achtergronden, grond en landkaart: elk een los bestand ----------
/** Een vilten heuvel zonder omlijning, in de mist (waas 0 tot 1 naar de kleur van de lucht). */
const verfvlak = (v, d, kleur, { vezel = 1, licht = '#FFF2C8', alfa = 1 } = {}) => {
  const c = v.laag(), p = new Path2D(d), b = v.b, h = v.h; c.fillStyle = kleur; c.fill(p); c.globalCompositeOperation = 'source-atop'
  for (let i = 0; i < 70; i++) { const x = toeval() * b, y = toeval() * h, r = 40 + toeval() * 130, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, (i % 2 ? donker(kleur, 0.3) : meng(kleur, licht, 0.35)) + '38'); g.addColorStop(1, kleur + '00'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r) }
  for (let i = 0; i < 9000 * vezel; i++) { const x = toeval() * b, y = toeval() * h, a = toeval() * 6.283, l = 2 + toeval() * 5; c.globalAlpha = 0.16; c.lineWidth = 0.5 + toeval() * 0.7; c.strokeStyle = toeval() < 0.5 ? donker(kleur, 0.4) : meng(kleur, licht, 0.6); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 1.5, y + Math.sin(a) * l * 0.5 - 1.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke() }
  c.globalAlpha = 1; c.save(); c.filter = `blur(${7 * v.s}px)`; c.strokeStyle = meng(kleur, licht, 0.65); c.lineWidth = 12; c.stroke(p); c.restore()
  v.c.save(); v.c.globalAlpha = alfa; v.plak(c); v.c.restore()
}
const lucht = (v, stops, vegen = []) => {
  const c = v.c, g = c.createLinearGradient(0, 0, 0, v.h); for (const [q, k] of stops) g.addColorStop(q, k); c.fillStyle = g; c.fillRect(0, 0, v.b, v.h)
  // losse penseelstreken
  for (const [kleur, n, y0, y1, a] of vegen) for (let i = 0; i < n; i++) { const x = toeval() * v.b, y = y0 + toeval() * (y1 - y0), l = 40 + toeval() * 170; c.save(); c.filter = `blur(${(1 + toeval() * 5) * v.s}px)`; c.globalAlpha = a * (0.3 + toeval() * 0.7); c.strokeStyle = kleur; c.lineWidth = 3 + toeval() * 13; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * 0.5, y - 14 - toeval() * 22, x + l, y - 6 + toeval() * 10); c.stroke(); c.restore() }
}
const mist = (v, y, h, kleur, a) => { const c = v.c, g = c.createLinearGradient(0, y - h, 0, y + h); g.addColorStop(0, `rgba(${kleur},0)`); g.addColorStop(0.5, `rgba(${kleur},${a})`); g.addColorStop(1, `rgba(${kleur},0)`); c.fillStyle = g; c.fillRect(0, y - h, v.b, 2 * h) }
/** Een stuk van het blad, verkleind en in de verte: gekleurd naar de mist toe. */
const ver = (v, naam, x, y, b, { mist: k, a = 0.45, wazig = 0, spiegel = false } = {}) => { const [w, h, f] = STUK[naam], q = new Verf(w, h, Math.max(1.5, (b / w) * v.s * 1.2), v.stof); f(q); if (k) { q.c.globalCompositeOperation = 'source-atop'; q.c.globalAlpha = a; q.c.fillStyle = k; q.c.fillRect(0, 0, w, h) } const c = v.c; c.save(); c.imageSmoothingQuality = 'high'; c.filter = `saturate(1.2) blur(${wazig * v.s}px)`; c.translate(x, y); if (spiegel) c.scale(-1, 1); c.drawImage(q.doek, -b / 2, (-b * h) / w, b, (b * h) / w); c.restore() }
const heuvel = (y, golven, b = 832, h = 468) => { let d = `M-60 ${h + 60}L-60 ${y}`; for (let x = -60; x <= b + 60; x += 8) d += `L${x} ${(y + golven.reduce((s, [a, l, f]) => s + Math.sin(x / l + f) * a, 0)).toFixed(1)}`; return d + `L${b + 60} ${h + 60}z` }
const wolkje = (v, x, y, s, kleur = '#FFF1E2', touw = true) => { if (touw) for (const k of [-34, 30]) v.streep(`M${x + k * s} ${y - 10 * s}L${x + k * s} 0`, '#9A7A62', 1.2, 0.8); v.vorm(`M${x - 70 * s} ${y + 24 * s}q${-26 * s} ${-6 * s} ${-18 * s} ${-28 * s}q${10 * s} ${-18 * s} ${32 * s} ${-12 * s}q${10 * s} ${-34 * s} ${46 * s} ${-28 * s}q${26 * s} ${4 * s} ${32 * s} ${26 * s}q${30 * s} ${-10 * s} ${40 * s} ${12 * s}q${6 * s} ${22 * s} ${-16 * s} ${30 * s}q${-58 * s} ${8 * s} ${-116 * s} 0z`, { kleur, mat: 'wol', lijn: 0, diep: 0.7, schaduw: 0.4 }); v.steek(`M${x - 62 * s} ${y + 17 * s}q${60 * s} ${9 * s} ${116 * s} 0`, { dik: 1.3, kleur: '#D9A98E', steek: [4, 3.4] }) }
/** Een langnek in de verte: lijf, hals en kop als vilten silhouet. */
const langnekVer = (v, x, y, s, kleur, lijn = 0) => { v.vorm(`M${x} ${y}q${-4 * s} ${-60 * s} ${50 * s} ${-64 * s}q${20 * s} ${-60 * s} ${14 * s} ${-120 * s}q${-2 * s} ${-26 * s} ${22 * s} ${-28 * s}q${34 * s} 0 ${38 * s} ${16 * s}q0 ${14 * s} ${-22 * s} ${14 * s}q${-16 * s} ${50 * s} ${-10 * s} ${120 * s}q${6 * s} ${30 * s} ${-4 * s} ${62 * s}z`, { kleur, mat: 'wol', lijn, diep: 0.6, schaduw: lijn ? 1 : 0 }); v.streep(`M${x + 104 * s} ${y - 204 * s}l.1 .1`, donker(kleur, 0.6), 3.4 * s + 1) }
const vulkaan = (v, x, y, b, h, kleur, rook = '#FFD9CF', lijn = 0) => {
  for (const [a, r, u] of [[0, 30, 0], [-22, 24, 34], [20, 26, 44], [-4, 34, 78], [34, 24, 92], [-30, 22, 98]]) v.vorm(cirkel(x + a * (b / 300), y - h - 18 - u * (b / 300), r * (b / 300) * 1.3, r * (b / 300)), { kleur: rook, mat: 'pluche', lijn: lijn * 0.6, haar: 3, diep: 0.5, schaduw: 0.2 })
  v.vorm(`M${x - b / 2} ${y}q${b * 0.28} ${-h * 0.3} ${b * 0.37} ${-h}q${b * 0.13} ${h * 0.05} ${b * 0.26} 0q${b * 0.09} ${h * 0.7} ${b * 0.37} ${h}z`, { kleur, mat: 'wol', lijn, diep: 0.9, schaduw: 0 })
  v.vorm(`M${x - b * 0.135} ${y - h * 0.985}q${b * 0.13} ${h * 0.05} ${b * 0.27} 0q${b * 0.03} ${h * 0.22} ${b * 0.02} ${h * 0.3}q${-b * 0.04} ${h * 0.06} ${-b * 0.06} ${-h * 0.06}q${-b * 0.02} ${h * 0.34} ${-b * 0.07} ${h * 0.3}q${-b * 0.05} ${-h * 0.02} ${-b * 0.05} ${-h * 0.3}q${-b * 0.04} ${h * 0.12} ${-b * 0.09} ${h * 0.02}q${-b * 0.05} ${-h * 0.1} ${-b * 0.02} ${-h * 0.26}z`, { kleur: '#F6793A', mat: 'wol', lijn: lijn * 0.8, diep: 0.6, schaduw: 0.4 })
  v.steek(`M${x - b * 0.17} ${y - h * 0.8}q${-b * 0.06} ${h * 0.42} ${-b * 0.2} ${h * 0.66}`, { dik: b * 0.007, steek: [b * 0.022, b * 0.017], kleur: meng(kleur, '#FFF2C8', 0.6) })
}
const VLAK = [832, 468, 2]
const DECOR = {
  dal: [...VLAK, (v) => {
    lucht(v, [[0, '#3FB3C4'], [0.35, '#8FD3C0'], [0.6, '#FFE3A0'], [1, '#FFC98A']], [['#FFFFFF', 40, 20, 210, 0.35], ['#FFD08A', 46, 130, 300, 0.5], ['#F7A58C', 26, 170, 290, 0.4], ['#5BC4C6', 30, 0, 120, 0.4]])
    gloed(v, 560, 236, 190, '255,240,180'); vulkaan(v, 590, 330, 300, 168, '#A98BB8')
    for (const [x, y, s] of [[120, 78, 0.9], [330, 48, 0.55], [742, 92, 0.75], [470, 110, 0.4]]) wolkje(v, x, y, s)
    verfvlak(v, heuvel(306, [[16, 90, 0], [7, 37, 1]]), '#9CC9A8'); mist(v, 330, 60, '255,232,180', 0.5)
    langnekVer(v, 196, 352, 0.72, '#7FB7A4'); langnekVer(v, 300, 356, 0.5, '#8CC0AA'); langnekVer(v, 408, 372, 0.34, '#98C8AE')
    verfvlak(v, heuvel(346, [[13, 70, 2], [6, 31, 0]]), '#7FBC8B'); for (const [x, b] of [[60, 74], [470, 60], [520, 46], [690, 70], [762, 88]]) ver(v, 'palmpje', x, 372, b, { mist: '#A8D6B4', a: 0.5, spiegel: x % 4 === 0 }); mist(v, 378, 50, '255,236,190', 0.45)
    verfvlak(v, heuvel(392, [[14, 84, 4], [5, 29, 2]]), '#5FA877'); for (const [n, x, b] of [['varen', 110, 84], ['ei', 250, 30], ['ei', 276, 24], ['varen', 360, 66], ['varen', 590, 80], ['ei', 672, 30], ['varen', 800, 78]]) ver(v, n, x, 418, b, { mist: '#8CCB9C', a: 0.4 })
    v.steek('M0 412q110 26 220 2t220 4t220-2t190 6', { dik: 1.8, steek: [7, 6], kleur: '#DDF2C0' }); verfvlak(v, heuvel(434, [[9, 60, 1]]), '#4C9468'); mist(v, 468, 70, '255,238,200', 0.35)
  }],
  grot: [...VLAK, (v) => {
    lucht(v, [[0, '#1E1A4E'], [0.45, '#3B2E82'], [0.75, '#4B59A8'], [1, '#2D2A66']], [['#7B63D0', 50, 60, 360, 0.3], ['#3FA9C4', 36, 190, 380, 0.3], ['#15123C', 30, 0, 110, 0.5]])
    gloed(v, 420, 262, 260, '110,220,230'); gloed(v, 130, 330, 130, '240,130,200'); gloed(v, 720, 300, 150, '160,130,250')
    verfvlak(v, 'M-70 -50H900V96H832q-40 34-70 6q-20 74-42 6q-50 44-86-4q-26 40-60 0q-22 104-48 2q-60 36-110-6q-34 44-70 2q-16 64-40 0q-50 34-92-2q-28 90-58 4q-40 30-76-6q-20 24-40 6H-70z', '#4A3B92', { licht: '#9F8BEA' })
    for (const [x, s] of [[110, 0.5], [286, 0.4], [520, 0.5], [660, 0.42], [776, 0.5]]) ver(v, 'druipsteen', x, 74 + 190 * s, 110 * s * 1.1, { mist: '#4A3B92', a: 0.35 })
    for (const [x, y] of [[60, 190], [180, 150], [236, 230], [350, 170], [452, 140], [600, 200], [690, 180], [784, 216], [380, 226], [540, 250]]) { gloed(v, x, y, 20, '150,240,240'); v.vorm(cirkel(x, y, 3.4), { kleur: '#D6FFF2', mat: 'glad', lijn: 0, schaduw: 0 }) }
    verfvlak(v, heuvel(330, [[20, 66, 1], [9, 26, 0]]), '#5A54AE', { licht: '#A9D8F0' }); for (const [n, x, b] of [['kristal', 90, 84], ['kegel', 210, 50], ['kristal', 330, 62], ['kegel', 470, 64], ['kristal', 560, 74], ['kegel', 700, 54], ['kristal', 776, 66]]) ver(v, n, x, 352, b, { mist: '#6C6AC4', a: 0.42 })
    mist(v, 360, 60, '110,190,220', 0.35); verfvlak(v, heuvel(386, [[13, 74, 3], [6, 30, 1]]), '#453F94', { licht: '#8FB8F0' }); for (const [n, x, b] of [['gloeipad', 50, 60], ['gloeipad', 100, 40], ['kristal', 260, 76], ['gloeipad', 410, 56], ['schelp', 500, 60], ['kristal', 640, 84], ['gloeipad', 740, 54]]) ver(v, n, x, 410, b, { mist: '#4B459C', a: 0.25 })
    verfvlak(v, heuvel(426, [[10, 58, 0]]), '#332E78', { licht: '#7A8CE0' }); mist(v, 468, 60, '90,80,180', 0.35)
  }],
  vulkaan: [...VLAK, (v) => {
    lucht(v, [[0, '#3A1E55'], [0.35, '#8A2F62'], [0.62, '#E8693F'], [0.82, '#FFB45A'], [1, '#F08A3E']], [['#F2A04E', 50, 170, 330, 0.45], ['#5A2A6E', 40, 0, 150, 0.5], ['#D84A5A', 40, 90, 250, 0.4], ['#FFD98A', 26, 250, 340, 0.5]])
    gloed(v, 410, 300, 280, '255,190,90'); vulkaan(v, 410, 360, 430, 236, '#6A3560', '#C98A9C'); vulkaan(v, 96, 366, 220, 120, '#7C3F68', '#C98A9C'); vulkaan(v, 752, 364, 240, 140, '#7C3F68', '#C98A9C')
    for (const [x, y, s] of [[210, 62, 0.7], [640, 50, 0.8], [780, 130, 0.45], [70, 140, 0.5]]) wolkje(v, x, y, s, '#D58BA0')
    for (let i = 0; i < 44; i++) { const x = toeval() * 832, y = 60 + toeval() * 320, r = 1 + toeval() * 2.2; gloed(v, x, y, r * 5, '255,170,70'); v.vorm(cirkel(x, y, r), { kleur: '#FFE08A', lijn: 0, schaduw: 0, diep: 0 }) }
    verfvlak(v, heuvel(348, [[13, 60, 0], [8, 24, 1]]), '#7A3A5C', { licht: '#FFB070' }); for (const [n, x, b] of [['lavasteen', 60, 70], ['vlamplant', 180, 44], ['lavasteen', 300, 60], ['vlamplant', 540, 40], ['lavasteen', 610, 74], ['vlamplant', 790, 48]]) ver(v, n, x, 366, b, { mist: '#A8506A', a: 0.4 })
    verfvlak(v, heuvel(380, [[4, 90, 0]]), '#F2702E', { licht: '#FFE08A' }); v.steek('M0 390q52 8 104 0t104 0t104 0t104 0t104 0t104 0t104 0t104 0', { kleur: '#FFE9A0', dik: 2, steek: [8, 6] }); v.steek('M0 404q52 8 104 0t104 0t104 0t104 0t104 0t104 0t104 0t104 0', { kleur: '#FFC45A', dik: 1.6, steek: [8, 6] })
    verfvlak(v, heuvel(416, [[14, 64, 2], [6, 27, 1]]), '#4E2448', { licht: '#E0705A' }); mist(v, 468, 60, '255,150,90', 0.25)
  }],
}
/** De rij in het midden: 768 × 384, loopt links en rechts in elkaar over. */
const rij = (stukken) => [768, 384, 2, (v) => { for (const [n, x, b, y = 350, sp] of stukken) for (const d of [-768, 0, 768]) if (x + d > -b && x + d < 768 + b) ver(v, n, x + d, y, b, { spiegel: sp }) }]
Object.assign(DECOR, {
  varens: rij([['palmpje', 70, 200], ['varen', 190, 170], ['palmpje', 300, 150, 350, true], ['eibaby', 236, 78], ['varen', 400, 190], ['palmpje', 520, 226], ['ei', 604, 60], ['ei', 652, 74], ['varen', 704, 170], ['varen', 0, 150, 356], ['varen', 560, 120, 358]]),
  kegels: rij([['kegel', 40, 130], ['kristal', 140, 150], ['gloeipad', 226, 90], ['kegel', 300, 170], ['schelp', 384, 100], ['kristal', 470, 190], ['gloeipad', 566, 120], ['kegel', 640, 140], ['kristal', 720, 110], ['gloeipad', 88, 64, 356]]),
  rotsen: rij([['lavasteen', 60, 190], ['vlamplant', 160, 100], ['lavasteen', 270, 240], ['vlamplant', 390, 130], ['lavasteen', 480, 170], ['vlamplant', 560, 90], ['lavasteen', 660, 230], ['vlamplant', 752, 110]]),
})
/** Grond: 768 × 288, zelfde maten als grond.webp (1536 breed): gras van 292 tot 426, daaronder lagen van 432 tot 576. */
const bodem = (top, rand, lagen, versier) => [768, 288, 2, (v) => {
  const c = v.c, L = 768
  const lus = (f) => { for (const d of [-L, 0, L]) f(d) }      // alles over de rand ook aan de andere kant
  c.fillStyle = lagen[0]; c.fillRect(0, 160, L, 128)
  let n = 0; for (const [y, h] of [[196, 40], [236, 52]]) { const breedtes = n++ ? [118, 92, 140, 104, 126, 84, 104] : [96, 132, 88, 120, 140, 100, 92]; let x = -30; breedtes.forEach((b, i) => { const kleur = lagen[(i * 2 + n) % lagen.length], z = zaad; for (const d of [0, L]) { zaad = z; if (x + d < L) { v.vorm(blok(x + d + 1, y + 1, b - 2, h - 2, 11), { kleur, mat: 'wol', lijn: 2.6, schaduw: 0.6 }); if (n === 2) versier(v, x + d + b / 2, y + h / 2, h, i) } } x += b }) }
  let d = `M-40 148H${L + 40}V200`; for (let x = L + 32; x > -40; x -= 32) d += `q-16 26-32 0`; d += 'z'
  v.vorm(d, { kleur: top, mat: 'wol', lijn: 4, diep: 0.25 }); for (let x = -32; x < L; x += 32) v.steek(`M${x + 4} 196q12 16 24 0`, { kleur: rand, dik: 1.9, steek: [5, 4] })
  c.save(); c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, 146, 0, 166); g.addColorStop(0, 'rgba(255,250,200,.6)'); g.addColorStop(1, 'rgba(255,250,200,0)'); c.fillStyle = g; c.fillRect(0, 146, L, 20); c.restore(); v.streep(`M0 146H${L}`, LIJN, 3.4); void lus
}]
Object.assign(DECOR, {
  mosgrond: bodem('#7DB648', '#E4F4A8', ['#C98B52', '#B5713F', '#D6A468', '#A8643C'], (v, x, y, h, i) => { if (i % 4 === 1) v.vorm(`M${x - 22} ${y - 5}q-6-8 3-9q7 0 8 7h22q1-8 8-7q9 1 3 9q9 2 7 8q-4 6-9 3q-3 7-9 4q-3-2-2-7h-20q1 5-2 7q-6 3-9-4q-5 3-9-3q-2-6 9-8z`, { kleur: '#F4E4BE', mat: 'wol', lijn: 2.2 }); if (i % 4 === 3) { v.streep(`M${x + 2} ${y + 8}q-12-2-9-12q7-9 15-2q5 8-3 11q-6 0-4-6`, LIJN, 4.2); v.streep(`M${x + 2} ${y + 8}q-12-2-9-12q7-9 15-2q5 8-3 11q-6 0-4-6`, '#F4E4BE', 2) } if (i === 2 || i === 6) voetspoor(v, x, y + 3, 11, 20) }),
  kristalgrond: bodem('#6E5CC4', '#CFE8FF', ['#3F3A86', '#4B3F98', '#36407E', '#54489E'], (v, x, y, h, i) => { if (i % 3 === 1) for (const [a, s, k, d] of [[-9, 0.7, '#F08AC0', -20], [8, 0.8, '#7AD3E0', 18], [0, 1, '#A78BE8', 0]]) v.vorm(`M${x + a - 6 * s} ${y + 13}v${-16 * s}l${6 * s} ${-9 * s}l${6 * s} ${9 * s}v${16 * s}z`, { kleur: k, mat: 'glad', lijn: 2, draai: [d, x + a, y + 13] }); if (i % 4 === 2) v.knoop(x, y, 10, '#45B0A2') }),
  lavagrond: bodem('#E8622E', '#FFE08A', ['#5A3050', '#6A3A58', '#4C2A4A', '#74405A'], (v, x, y, h, i) => { if (i % 3 === 1) { const d = `M${x - 24} ${y + 6}l12-10l10 8l14-12l12 8`; v.streep(d, LIJN, 6); v.streep(d, '#FF9A3C', 2.8) } if (i % 4 === 2) voetspoor(v, x, y + 3, 11, -18, '#F2A05A') }),
})

/** De landkaart: een vilten eiland in een zee van jeansstof, met vijf plekjes langs het pad (springlandWerelden in src/data/springland.ts). */
DECOR.kaart2 = [...VLAK, (v) => {
  v.vorm('M-40 -40H880V520H-40z', { kleur: '#2F8C97', mat: 'wol', lijn: 0, schaduw: 0, diep: 0.35 })
  const c = v.c; c.save(); c.globalAlpha = 0.16; c.lineWidth = 0.8; for (let x = -480; x < 832; x += 3.2) { c.strokeStyle = (x / 3.2) % 2 < 1 ? '#0E4A5C' : '#BFF0EC'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 470, 468); c.stroke() } c.restore()
  for (let i = 0; i < 17; i++) { const x = (i * 197) % 790, y = 16 + i * 27; v.steek(`M${x} ${y}q16-10 32 0t32 0t32 0t32 0`, { kleur: '#CFF3EC', dik: 1.7, steek: [7, 6] }) }
  const randOp = (q) => `M40 ${404 + q}q-34-40 2-84q-10-52 60-68q20-50 92-42q26-56 104-40q38-50 104-26q44-44 110-26q26-64 120-62q104-4 150 56q44 46 20 96q34 42-10 78q-10 44-78 44q-24 42-94 26q-40 44-112 20q-52 40-118 14q-58 36-120 10q-60 32-118 8q-70 32-112-4z`, rand = randOp(0)
  v.vorm(randOp(21), { kleur: '#A56C3C', mat: 'wol', lijn: 4, schaduw: 2 })
  for (const q of [15, 8]) v.vorm(randOp(q), { kleur: q > 10 ? '#C98B52' : '#E6B878', mat: 'wol', lijn: 1.4, schaduw: 0 })
  v.vorm(rand, { kleur: '#7DB04C', mat: 'wol', lijn: 4, diep: 0.5, schaduw: 0 }); v.steek(rand, { dik: 2, steek: [7, 6], kleur: '#E4F4A8', draai: [0, 0, 0] })
  // gekleurde stukken land: grot en vulkaan
  v.vorm('M392 196q60-34 124-10q34 40 10 92q-58 40-128 14q-44-44-6-96z', { kleur: '#6E5CC4', mat: 'wol', lijn: 2.4, diep: 0.5 }); v.vorm('M560 130q60-50 150-26q72 40 54 122q-34 66-118 62q-76-4-104-62q-18-56 18-96z', { kleur: '#8A4260', mat: 'wol', lijn: 2.4, diep: 0.5 })
  const plek = [[112, 352], [262, 300], [418, 318], [566, 268], [700, 272]]
  // het achterste eerst
  vulkaan(v, 640, 218, 190, 124, '#6A3560', '#F4C6BC', 4); v.streep('M640 120l.1 .1', LAVA, 1)
  for (const [n, x, y, b, sp] of [['palmpje', 168, 262, 84], ['palmpje', 226, 244, 96, true], ['palmpje', 112, 288, 72], ['kegel', 420, 220, 48], ['kristal', 462, 222, 62], ['kegel', 508, 238, 52], ['lavasteen', 560, 196, 50], ['vlamplant', 738, 180, 38], ['lavasteen', 764, 212, 46]]) ver(v, n, x, y, b, { spiegel: sp })
  langnekVer(v, 268, 256, 0.56, '#4FA7A0', 4)
  // ingang van de grot
  v.vorm('M400 282q-4-70 52-72q58 2 56 72z', { kleur: '#4B3F98', mat: 'wol', lijn: 4 }); v.vorm('M424 282q0-46 30-48q30 2 30 48z', { kleur: '#1C1440', mat: 'wol', lijn: 3, schaduw: 0 }); gloed(v, 454, 264, 24, '120,240,230')
  // pad
  const pad = 'M44 398Q66 358 112 352C170 350 190 300 262 300C330 300 350 334 418 318C480 306 500 272 566 268C620 264 650 288 700 272'
  v.streep(pad, LIJN, 30); v.streep(pad, '#E8CF9A', 25); v.streep(pad, '#F4E2B6', 17, 0.7); v.steek(pad, { kleur: '#C08A4E', dik: 2, steek: [7, 7] })
  // lava tussen de rotsen, nest en planten vooraan
  for (const [n, x, y, b, sp] of [['varen', 62, 320, 62], ['ei', 318, 282, 26], ['eibaby', 346, 288, 42], ['ei', 372, 284, 24], ['varen', 196, 356, 56], ['schelp', 462, 396, 38], ['varen', 122, 412, 66], ['ei', 218, 396, 24], ['palmpje', 290, 396, 62], ['gloeipad', 470, 356, 40], ['gloeipad', 500, 344, 28], ['varen', 400, 392, 58], ['lavasteen', 660, 332, 54], ['vlamplant', 762, 300, 36], ['kristal', 548, 236, 38], ['varen', 560, 364, 54], ['varen', 150, 300, 44], ['ei', 92, 306, 20], ['bolbuik', 196, 282, 62], ['varen', 374, 232, 46], ['palmpje', 388, 190, 54], ['palmpje', 520, 162, 50], ['stekelbol', 624, 330, 56], ['varen', 660, 372, 50], ['vlamplant', 590, 250, 28], ['driehoorn', 336, 352, 50]]) ver(v, n, x, y, b, { spiegel: sp })
  for (const [x, y] of plek) { v.vorm(cirkel(x, y + 5, 27, 17), { kleur: '#8A5426', mat: 'hout', lijn: 3.4 }); v.vorm(cirkel(x, y, 27, 17), { kleur: '#E2A95E', mat: 'hout', lijn: 3.4 }); v.steek(cirkel(x, y, 21, 12), { dik: 1.4, steek: [4.4, 3.4] }) }
  wolkje(v, 80, 70, 0.7); wolkje(v, 420, 60, 0.55); wolkje(v, 236, 110, 0.45)
}]
/** De knop om te stampen, op het scherm en op de kaart met de nieuwe kracht. */
DECOR.stampknop = [200, 200, 1.2, (v) => {
    v.vorm(cirkel(100, 100, 92), { kleur: '#7CC04A', mat: 'wol', lijn: 6 }); v.steek(cirkel(100, 100, 80), { dik: 4, steek: [11, 8] }); voetspoor(v, 100, 112, 56, 0, WIT, 5)
}]
