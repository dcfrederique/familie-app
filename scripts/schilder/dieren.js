// De twaalf huisdieren als zittende knuffels (200 × 200) en hun eieren. De ogen en de mond tekent de app zelf (huisdierTekening.ts):
// ogen op (80, 94) en (120, 94), mond rond (100, 121).
/* eslint-disable */
const DIER = {
  hond: { k: '#F3E3C4', b: '#FFF4DC', d: '#A8622E' }, kat: { k: '#F0954A', b: '#FFE6C6', d: '#B4551C' }, konijn: { k: '#C3AEEA', b: '#F6EDFF', d: '#8A6BC4' }, dino: { k: '#7DBE5C', b: '#EAF2B8', d: '#E08A2E' },
  leeuw: { k: '#F0B646', b: '#FFE9B4', d: '#B5601F' }, uil: { k: '#A9744C', b: '#F2DDB8', d: '#6E4327' }, olifant: { k: '#93ABC4', b: '#DCE7EF', d: '#64809C' }, aap: { k: '#A46A38', b: '#F4D2A2', d: '#6C4020' },
  beer: { k: '#96613A', b: '#E3BE90', d: '#5F3A20' }, pinguin: { k: '#34507A', b: '#FFF8EA', d: '#F09A32' }, vos: { k: '#E67232', b: '#FFF0DA', d: '#6A2E18' }, eenhoorn: { k: '#FBF1F4', b: '#FFFFFF', d: '#E87FB4' },
}
const OUD = { kleur: '#2B1713' }
function tekenDier(v, soort) {
  const { k, b, d } = DIER[soort], P = (pad, kleur, o = {}) => v.vorm(pad, { kleur, mat: 'pluche', ...o })
  const spiegel = (f) => { f(1); f(-1) }, X = (s, x) => 100 + s * x
  const zacht = { lijn: 0, haar: 1.2, schaduw: 0, diep: 0.6 }
  // staart
  if (soort === 'hond') P('M136 168q40 2 40-34q0-12-11-10q-9 2-7 12q0 16-24 16z', d)
  if (soort === 'kat') { P('M136 172q48 4 44-42q-1-18-13-17q-11 2-9 16q3 24-26 26z', k); P('M178 124q-1-12-11-11q-10 2-9 14q10 6 20-3z', b, { ...zacht, haar: 2 }) }
  if (soort === 'konijn') P(cirkel(148, 160, 14), b)
  if (soort === 'dino') { P('M132 176q52 8 60-34q-16 14-32 10q-14-4-28 2z', k, { haar: 1 }); for (const [x, y, r] of [[153, 151, -10], [168, 152, 8], [181, 146, 30]]) v.vorm(`M${x - 7} ${y + 3}l7-14l7 14z`, { kleur: d, draai: [r, x, y], lijn: 2 }) }
  if (soort === 'leeuw') { P('M138 170q36 0 32-36q-1-8-7-7q-6 1-5 9q1 20-24 20z', k, { haar: 1 }); P(cirkel(166, 122, 13, 15), d, { haar: 4 }) }
  if (soort === 'olifant') { P('M138 168q22-2 22-22l-6-1q-2 13-18 13z', k, { haar: 0.8 }); P(cirkel(158, 142, 6, 8), d, { haar: 3 }) }
  if (soort === 'aap') P('M136 176q52 4 46-40q-3-20-20-18q-14 3-11 17q3 8 10 5q-3-9 4-10q7 0 7 10q1 24-32 22z', k, { haar: 1 })
  if (soort === 'beer') P(cirkel(146, 164, 11), k)
  if (soort === 'pinguin') P('M134 172l26 10l-10-24z', k, { haar: 1 })
  if (soort === 'vos') { P('M132 176q58 10 58-44q0-22-8-32q-4 20-20 28q-20 10-24 28z', k, { haar: 3 }); P('M190 130q0-20-8-30q-3 14-12 22q8 12 20 8z', b, { ...zacht, haar: 2.4 }) }
  if (soort === 'eenhoorn') { P('M134 172q30 8 48-10q-10 0-12-8q10-2 12-20q-12 12-26 8q-14 4-20 14z', '#F2A3CB', { haar: 1.4 }); P('M140 170q22 2 34-10q-12-2-14-10q-12 2-20 12z', '#A9C7F2', { ...zacht, haar: 1 }) }
  // achter het hoofd: oren, manen
  const manen = () => { for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283, x = 100 + Math.cos(a) * 52, y = 90 + Math.sin(a) * 50; P(cirkel(x, y, 15, 13), i % 2 ? d : meng(d, '#F0A040', 0.3), { haar: 4, schaduw: 0.4 }) } P(cirkel(100, 90, 52, 49), d, { lijn: 0, haar: 3, schaduw: 0 }) }
  if (soort === 'leeuw') manen()
  // lijf
  P('M100 104c34 0 48 30 48 52c0 22-20 28-48 28s-48-6-48-28c0-22 14-52 48-52z', k)
  if (soort === 'hond') P('M100 104c-34 0-48 30-48 52c0 14 6 20 16 24q-2-48 32-76z', d, { ...zacht, schaduw: 0 })
  P(soort === 'pinguin' ? 'M100 112c26 0 36 24 36 44c0 16-14 24-36 24s-36-8-36-24c0-20 10-44 36-44z' : cirkel(100, 154, 28, 27), b, { ...zacht, haar: 1.6 })
  if (soort === 'dino') for (const y of [140, 150, 160]) v.streep(`M80 ${y}q20 5 40 0`, donker(b, 0.3), 1.2, 0.7)
  if (soort === 'uil') for (const [y, n] of [[140, 3], [149, 4], [158, 3]]) for (let i = 0; i < n; i++) v.streep(`M${100 + (i - (n - 1) / 2) * 13 - 4} ${y}q4 6 8 0`, d, 1.8, 0.8)
  // armen
  if (soort === 'uil' || soort === 'pinguin') spiegel((s) => P(`M${X(s, 40)} 122q${s * 22} 14 ${s * 12} 46q-${s * 0} 0 ${s * -6} -2q${s * -14} -14 ${s * -6} -44z`, soort === 'uil' ? d : k, { haar: 1.4 }))
  else spiegel((s) => { P(cirkel(X(s, 40), 148, 10.5, 19), soort === 'aap' || soort === 'beer' ? k : k, { draai: [s * 14, X(s, 40), 148], haar: 1.6 }); P(cirkel(X(s, 35), 161, 8.5, 8), soort === 'vos' ? d : soort === 'eenhoorn' ? '#F2C04C' : b, { ...zacht, haar: 1 }) })
  // voeten met zooltjes
  if (soort === 'uil' || soort === 'pinguin') spiegel((s) => v.vorm(`M${X(s, 24) - 16} 186q-2-14 16-14t16 14q-8 4-16 1q-8 3-16-1z`, { kleur: '#F09A32', lijn: 2.6 }))
  else spiegel((s) => {
    const x = X(s, 32); P(cirkel(x, 174, 19, 16), k, { draai: [s * -8, x, 174] })
    if (soort === 'eenhoorn') return v.vorm(cirkel(x, 176, 12, 10), { kleur: '#F2C04C', lijn: 0, schaduw: 0 })
    const z = soort === 'konijn' ? '#F6A9C4' : soort === 'hond' || soort === 'dino' ? (soort === 'hond' ? d : d) : soort === 'kat' || soort === 'olifant' ? '#F2A3B0' : d, q = { kleur: z, lijn: 0.8, schaduw: 0 }
    v.vorm(cirkel(x, 178, 7.5, 5.6), q); for (const [a, c] of [[-8, 170], [0, 167], [8, 170]]) v.vorm(cirkel(x + a, c, 2.9, 3.2), q)
  })
  // oren achter de kop
  const oor = (pad, binnen, o = {}) => { P(pad, o.kleur ?? k, o); if (binnen) v.vorm(binnen, { kleur: o.roze ?? '#F29DB0', lijn: 0, haar: 1, schaduw: 0, mat: 'pluche', diep: 0.7 }) }
  if (soort === 'kat' || soort === 'vos') spiegel((s) => oor(`M${X(s, 46)} 78q${s * 6}-34 ${s * 0}-52q-${s * 0} -4 ${s * -7} 0q${s * -18} 12 ${s * -28} 26z`, `M${X(s, 40)} 68q${s * 3}-20 ${s * -1}-32q${s * -10} 8 ${s * -16} 18z`, { roze: soort === 'vos' ? d : undefined }))
  if (soort === 'konijn') spiegel((s) => oor(`M${X(s, 14)} 62q${s * -10}-30 ${s * 2}-46q${s * 12}-12 ${s * 20} 4q${s * 8} 26 ${s * -2} 50z`, `M${X(s, 20)} 56q${s * -5}-22 ${s * 2}-34q${s * 6}-6 ${s * 10} 2q${s * 4} 18 ${s * -3} 34z`))
  if (soort === 'olifant') spiegel((s) => oor(`M${X(s, 40)} 62q${s * 40}-16 ${s * 46} 22q${s * 2} 38 ${s * -24} 42q${s * -18} 0 ${s * -26}-20z`, `M${X(s, 48)} 72q${s * 24}-8 ${s * 28} 16q${s * 0} 24 ${s * -14} 26q${s * -12}-2 ${s * -16}-16z`, { haar: 1.2 }))
  if (soort === 'aap') spiegel((s) => oor(cirkel(X(s, 50), 92, 18, 19), cirkel(X(s, 51), 93, 11, 12), { roze: b }))
  if (soort === 'beer') spiegel((s) => oor(cirkel(X(s, 36), 58, 17), cirkel(X(s, 36), 59, 9.5), { roze: b }))
  if (soort === 'leeuw') spiegel((s) => oor(cirkel(X(s, 38), 56, 13), cirkel(X(s, 38), 57, 7), { roze: b }))
  if (soort === 'uil') spiegel((s) => P(`M${X(s, 44)} 80q${s * 10}-30 ${s * 8}-48q${s * -18} 2 ${s * -34} 20z`, d))
  if (soort === 'eenhoorn') spiegel((s) => oor(`M${X(s, 44)} 72q${s * 8}-26 ${s * 2}-40q${s * -16} 6 ${s * -22} 22z`, `M${X(s, 40)} 64q${s * 4}-16 ${s * 1}-24q${s * -9} 6 ${s * -12} 14z`))
  if (soort === 'dino') for (const [x, y, h] of [[66, 58, 18], [82, 50, 24], [100, 47, 28], [118, 50, 24], [134, 58, 18]]) v.vorm(`M${x - 10} ${y + 6}q8-${h * 0.8} 10-${h}q2 ${h * 0.2} 10 ${h}z`, { kleur: d, draai: [(x - 100) * 0.7, x, y + 4], lijn: 2.6 })
  if (soort === 'eenhoorn') P('M66 60q-28 14-24 62q10-4 12-14q4 10 10 8q-4-30 14-50z', '#F2A3CB', { haar: 1.6 })
  // hoofd
  P('M100 48c32 0 50 18 50 44c0 24-20 40-50 40s-50-16-50-40c0-26 18-44 50-44z', k)
  if (soort === 'hond') { P('M96 49c-28 2-45 20-45 43c0 12 5 22 13 28q30-4 32-32q-6-16 0-39z', d, { ...zacht, haar: 1.4 }); v.steek('M100 52q-3 14-1 30', { kleur: '#D8B98C', dik: 1.1, steek: [3, 2.4] }) }
  if (soort === 'hond') spiegel((s) => P(`M${X(s, 30)} 52q${s * 20}-6 ${s * 34} 24q${s * 8} 26 ${s * -4} 42q${s * -14} 8 ${s * -20}-12q${s * -2}-30 ${s * -10}-54z`, d, { haar: 2.4 }))
  if (soort === 'kat') for (const p of ['M100 50v18', 'M86 52l4 14', 'M114 52l-4 14', 'M52 92l12 2', 'M148 92l-12 2']) v.streep(p, d, 5, 0.85)
  if (soort === 'uil') spiegel((s) => P(cirkel(X(s, 20), 94, 21), b, { haar: 3, lijn: 0, diep: 0.6, schaduw: 0.6 }))
  if (soort === 'pinguin') P('M100 74q12-18 30-10q14 8 12 26q-4 32-42 34q-38-2-42-34q-2-18 12-26q18-8 30 10z', b, { ...zacht, haar: 1.6 })
  if (soort === 'aap') P('M100 82q14-14 28-6q12 8 8 22q8 10 0 20q-10 12-36 12t-36-12q-8-10 0-20q-4-14 8-22q14-8 28 6z', b, { ...zacht, haar: 1.4 })
  if (soort === 'vos') spiegel((s) => P(`M100 130q${s * 42}-4 ${s * 49}-36q${s * -22}-2 ${s * -30} 8q${s * -8} 8 ${s * -19} 4z`, b, { ...zacht, haar: 1.8 }))
  if (!['uil', 'pinguin', 'aap', 'vos', 'olifant'].includes(soort)) P(cirkel(100, soort === 'dino' ? 113 : 114, soort === 'dino' ? 30 : 24, 16), b, { ...zacht, haar: 1.4 })
  if (soort === 'eenhoorn') { P('M100 44q-26 2-34 24q12 2 18-6q4 10 16 8q10-4 8-14q10 4 14-4q-8-8-22-8z', '#F2A3CB', { haar: 1.4 }); v.vorm('M91 52q4-30 9-46q5 16 9 46q-9 5-18 0z', { kleur: '#F2BE45', mat: 'glad', lijn: 2.6 }); for (const y of [20, 30, 40]) v.streep(`M${100 - (y - 4) * 0.2} ${y + 2}l${(y - 4) * 0.4}-5`, '#B87918', 1.6, 0.8) }
  spiegel((s) => { const c = v.c; c.save(); c.filter = `blur(${2.4 * v.s}px)`; c.fillStyle = 'rgba(238,110,96,.5)'; c.beginPath(); c.ellipse(X(s, 37), 112, 8, 6, 0, 0, 7); c.fill(); c.restore() })
  // neus
  const neus = (kleur) => v.vorm('M91 104q9-6 18 0q1 6-9 10q-10-4-9-10z', { kleur, mat: 'glad', lijn: 1.4, schaduw: 0.6 })
  if (['hond', 'leeuw', 'beer', 'vos'].includes(soort)) neus('#4A2A22'); if (['kat', 'konijn'].includes(soort)) neus('#E8809A')
  if (soort === 'aap') for (const s of [-1, 1]) v.streep(`M${100 + s * 5} 107l${s * 0.1} .1`, '#6C4020', 3.6)
  if (soort === 'dino' || soort === 'eenhoorn') for (const s of [-1, 1]) v.streep(`M${100 + s * 8} 107l.1 .1`, donker(soort === 'dino' ? k : d, 0.4), 3.6)
  if (soort === 'uil') v.vorm('M92 103q8-5 16 0q-2 14-8 19q-6-5-8-19z', { kleur: '#F09A32', mat: 'glad', lijn: 2 })
  if (soort === 'pinguin') v.vorm('M88 106q12-8 24 0q-4 10-12 14q-8-4-12-14z', { kleur: '#F09A32', mat: 'glad', lijn: 2 })
  if (soort === 'olifant') tekenSlurf(v)
  if (soort === 'kat') for (const p of ['M66 110l-24-5', 'M66 116l-24 4', 'M134 110l24-5', 'M134 116l24 4']) v.streep(p, LIJN, 1.5)
  if (soort === 'konijn') v.vorm(blok(94, 122, 12, 9, 2), { kleur: '#FFFDF2', mat: 'glad', lijn: 1.4 })
}
// De slurf staat ook apart op het blad: hij hangt over de sjaal en de halsband.
function tekenSlurf(v) {
  const { k, d } = DIER.olifant
  for (const s of [-1, 1]) v.vorm(`M${100 + s * 16} 116q${s * 12} 2 ${s * 12} 16q${s * -6} 4 ${s * -14}-4z`, { kleur: '#FFF6E2', mat: 'glad', lijn: 2 })
  v.vorm('M84 104q16-10 32 0q2 26-2 38q-2 14-14 14q-14 0-13-12q8 4 10-4q2-14-13-36z', { kleur: k, mat: 'pluche', haar: 0.8 }); for (const y of [118, 126, 134]) v.streep(`M92 ${y}q10 4 20-1`, d, 1.3, 0.7)
}
function tekenSjaal(v) {
  const strepen = (x, y, n) => { for (let i = 0; i < n; i++) v.streep(`M${x + i * 4} ${y}l-1 7`, '#FFE9C2', 1.8, 0.9) }
  v.vorm('M121 140q12 14 10 38q-10 4-18 0q2-20-4-34z', { kleur: '#C93A34', lijn: 2.8, mat: 'breisel' }); strepen(115, 176, 4)
  v.vorm('M58 124q42 20 84 0q6 8 2 18q-44 22-88 0q-4-10 2-18z', { kleur: '#D8443A', lijn: 2.8, mat: 'breisel' })
  for (const y of [131, 138]) v.steek(`M60 ${y}q40 19 80 0`, { kleur: '#F6C9A0', dik: 1.4, steek: [3.4, 3] })
  v.vorm('M108 134q12-4 18 2q2 8-4 13q-10 2-15-3q-2-7 1-12z', { kleur: '#D8443A', lijn: 2.4, mat: 'breisel' })
}
function tekenBand(v) {
  v.vorm('M60 124q40 19 80 0q3 5 1 10q-41 20-82 0q-2-5 1-10z', { kleur: '#C8382F', lijn: 2.6 }); v.steek('M63 129q37 17 74 0', { dik: 1.2, steek: [3.2, 2.6] })
  v.vorm(cirkel(100, 149, 9), { kleur: '#F2B632', mat: 'glad', lijn: 2.4 })
}
function tekenEi(v, soort) {
  let { k, b, d } = DIER[soort]; if (['hond', 'eenhoorn'].includes(soort)) k = d
  const pad = 'M100 18c36 0 54 54 54 94c0 40-24 70-54 70s-54-30-54-70c0-40 18-94 54-94z'
  v.vorm(pad, { kleur: b, lijn: 3.2, schaduw: 0 })
  for (const [x, y, r] of [[78, 66, 12], [122, 92, 15], [80, 126, 14], [122, 146, 10], [108, 42, 7]]) { v.vorm(cirkel(x, y, r), { kleur: k, lijn: 0, schaduw: 0.5, diep: 0.6 }); v.steek(cirkel(x, y, r - 2.6), { dik: 1, steek: [2.6, 2] }) }
  v.steek('M58 100q14 10 28 0t28 0t28 0', { kleur: donker(k, 0.15), dik: 1.8 })
}
