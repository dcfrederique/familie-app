// De dieren in de verhalen: pinguïns, de muis, Tijs, Koek, het paard en klein grut. x,y = de voeten.
/* eslint-disable */
const PIN = {
  pip: { kl: '#6E7F9E', wit: '#F6EEDF', haar: 1.5, sn: '#F09A2E', s: 1, oog: 1 },
  pipmama: { kl: '#34363F', wit: '#F8F1E4', haar: 0.7, sn: '#F0A83A', s: 1.5, sjaal: '#A98BC0' },
  piopa: { kl: '#565A66', wit: '#F8F1E4', haar: 0.8, sn: '#E0983A', s: 1.45, bril: 1, baard: 1, vest: '#7A6A3F' },
  pioma: { kl: '#565A66', wit: '#F8F1E4', haar: 0.8, sn: '#E0983A', s: 1.4, bril: 1, doek: '#B5566B' },
}
/** Pinguïn, 78 hoog. Vleugels: L/R = neer, op, uit, voor, kin, wijs of [x, y]; hl/hr = wat eraan vasthangt. */
function pinguin(p, naam, o = {}) {
  const w = PIN[naam], s = (o.s ?? 1.6) * w.s, t = o.t ?? 0, f = t * 5, kl = w.kl, ma = o.mantel, buik = o.trui ?? o.jas, kleed = ma ?? o.jas ?? o.trui ?? w.vest
  if (o.grond !== 0) p.vlek(o.x, o.y, 24 * s, 5 * s, '#2E1430', 0.42)
  p.op(o.x, o.y, s, () => {
    const zit = o.pose === 'zit', lig = o.pose === 'glijdt'
    for (const q of [-1, 1]) { const v = zit ? [q * 13, -3] : [q * 8 + (o.pose === 'loopt' ? q * 3 : 0), -1]; if (o.laars) p.v(vak(v[0] - 5, v[1] - 9, 11, 11, 3), o.laars, { tex: 'glad' }); else p.v(bol([[v[0] - 6, v[1] + 1], [v[0] - 2, v[1] - 4], [v[0] + 3, v[1] - 4], [v[0] + 7, v[1] + 1], [v[0] + 3.4, v[1] + 1.6], [v[0] + 0.4, v[1] + 2.4], [v[0] - 3, v[1] + 1.6]]), w.sn) }
    const vleugel = (q, doel, h) => {
      if (doel === 'geen') return
      const d = Array.isArray(doel) ? doel : { neer: [23, -17], op: [27, -62], uit: [33, -39], voor: [8, -25], kin: [6, -37], wang: [11, -41], mond: [5, -38], wijs: [34, -46], oog: [9, -50], tafel: [20, -24], klap: [3, -31], hart: [5, -29], heup: [17, -20] }[doel ?? 'neer'], a = [q * 15, -38], e = [q * d[0], d[1]], mx = (a[0] + e[0]) / 2 + q * (d[0] < 12 ? 9 : 2.4), my = (a[1] + e[1]) / 2 + (d[1] > -36 ? -1 : 3)
      const kl2 = o.jas ?? kl; if (h?.achterhand) h.f(p, e[0], e[1])
      p.v(buis([a, [mx, my], e], [9.4, 10, 5.6]), kl2, { haar: o.jas ? 0 : w.haar * 0.7 }); if (o.want) p.v(rond(e[0], e[1], 4.4), o.want, { tex: 'wol' }); if (h && !h.achterhand) h(p, e[0], e[1])
    }
    if (ma) p.v(bol([[-12, -42], [12, -42], [24, -20], [27, -2], [0, 2], [-27, -2], [-24, -20]]), ma)
    if (o.armachter) vleugel(o.armachter, o[o.armachter < 0 ? 'L' : 'R'], o[o.armachter < 0 ? 'hl' : 'hr'])
    p.v(bol([[-15, -42], [0, -48], [15, -42], [21, -22], [17, -4], [0, 0], [-17, -4], [-21, -22]]), kl, { haar: w.haar })
    if (!o.achter) p.v(bol([[-10 + f * 0.7, -40], [f * 0.7, -43], [10 + f * 0.7, -40], [15.5 + f * 0.6, -21], [12 + f * 0.5, -5.4], [f * 0.5, -2.6], [-12 + f * 0.5, -5.4], [-15.5 + f * 0.6, -21]]), w.wit, { lijn: 0.3, haar: w.haar * 0.6, tex: 'zacht' })
    if (buik || w.vest) { const k = o.trui ?? o.jas ?? w.vest, on = o.jas ? -4 : -13; if (!o.trui && !o.jas) { for (const q of [-1, 1]) p.v(bol([[q * 9, -42], [q * 16, -40], [q * 21, -20], [q * 19, -12], [q * 6, -12], [q * 5, -30]]), k, { tex: 'wol' }) } else { p.v(bol([[-15, -42], [0, -44], [15, -42], [21.6, -22], [20, on], [0, on + 2.6], [-20, on], [-21.6, -22]]), k, { tex: o.trui ? 'wol' : 'potlood' }); if (o.streep) for (let y = -36; y < on - 2; y += 7) p.l(`M${-17 - (y + 36) * 0.15} ${y}Q0 ${y + 4} ${17 + (y + 36) * 0.15} ${y}`, o.streep, 2.4, { alfa: 0.75 }); if (o.jas) { p.l(`M${f * 0.6} -42V${on + 2}`, donker(k, 0.5), 1); for (const y of [-33, -24, -15]) p.v(rond(f * 0.6 + 3.4, y, 1.6), '#F3DFAE', { lijn: 0.5, tex: 'glad' }) } } }
    if (o.schort) p.v(bol([[-9, -38], [9, -38], [15, -24], [17, -8], [0, -5], [-17, -8], [-15, -24]]), o.schort)
    const voor = (d) => ['kin', 'oog'].includes(d) || (Array.isArray(d) && d[1] < -46 && Math.abs(d[0]) < 16)
    for (const [q, n, h] of [[-1, 'L', 'hl'], [1, 'R', 'hr']]) if (o.armachter !== q && !voor(o[n]) && !ma) vleugel(q, o[n] ?? 'neer', o[h])
    // hoofd
    p.op(t * 1.5, -57, 1, () => {
      p.v(bol([[-18, 1], [-15, -13], [0, -19.5], [15, -13], [18, 1], [14, 13], [0, 17.5], [-14, 13]]), kl, { haar: w.haar })
      if (!o.achter) {
        p.v(bol([[-13 + f, -1], [-9.4 + f, -10], [-3.4 + f, -9], [f, -5], [3.4 + f, -9], [9.4 + f, -10], [13 + f, -1], [11 + f * 0.9, 9], [f * 0.9, 13.4], [-11 + f * 0.9, 9]]), w.wit, { lijn: 0.3, haar: w.haar * 0.5, tex: 'zacht' })
        for (const q of [-1, 1]) { p.vlek(f + q * 9.4, 6, 4.6, 3.4, '#F0836B', 0.55); const ox = f + q * 6.6 * (q * t > 0 ? 0.86 : 1), k = o.kijk ?? [t, 0], so = o.oog ?? 'open'; if (so === 'dicht' || so === 'blij') oog(p, ox, 0, { soort: so, s: 0.9 }); else { const g = so === 'groot' ? 1.25 : so === 'moe' ? 0.85 : 1; if (so === 'groot') p.vul(rond(ox, -0.6, 4.3, 5), '#FFFFFF'); p.vul(rond(ox + k[0] * 0.8, k[1] * 0.9 - 0.4, 2.9 * g, 3.6 * (so === 'moe' ? 0.6 : g)), '#1B1016'); p.vul(rond(ox - 0.9 + k[0] * 0.8, k[1] * 0.9 - 1.8, 1.1), '#FFFFFF'); p.vul(rond(ox + 1 + k[0] * 0.8, k[1] * 0.9 + 1, 0.5), '#FFFFFF', 0.8) } const wy = { sip: [-5.6, -q * 1.6], boos: [-5, q * 1.6], hoog: [-8, 0] }[o.wenk]; if (wy) p.l(`M${ox - 2.6} ${wy[0] + wy[1]}L${ox + 2.6} ${wy[0] - wy[1]}`, '#2E2430', 1.2) }
        const m = o.mond ?? 'glim', by = 4.6; if (m === 'lach' || m === 'zing' || m === 'o') { const g = m === 'o' ? 3.6 : 5.6; p.v(bol([[-4.6 + f * 1.3, by + 0.6], [4.6 + f * 1.3, by + 0.6], [2.2 + f * 1.4, by + g + 1], [-2.2 + f * 1.4, by + g + 1]]), '#8C2A34', { lijn: 0.6, tex: 'geen' }); p.vul(rond(f * 1.35, by + g - 0.8, 1.9, 1.1), '#E0747A') }
        p.v(bol([[-5.2 + f * 1.3, by], [f * 1.3, by - 3], [5.2 + f * 1.3, by], [1 + f * 1.55, by + 4.4], [-1 + f * 1.55, by + 4.4]]), w.sn, { lijn: 0.7 }); if (m === 'sip') p.l(`M${-4 + f * 1.3} ${by + 7.4}q4 -2.4 8 0`, '#8A5A50', 0.8)
        if (w.bril) { for (const q of [-1, 1]) { p.vul(rond(f + q * 6.6, 0, 5.2), '#DFF2FF', 0.18); p.l(rond(f + q * 6.6, 0, 5.2), '#5A4028', 1.1) } p.l(`M${f - 1.4} 0q1.4 -1 2.8 0`, '#5A4028', 1) }
        if (w.baard) p.v(bol([[-6 + f, 11], [f, 9.6], [6 + f, 11], [4 + f, 19], [f, 23], [-4 + f, 19]]), '#FBF7EF', { haar: 1.8 })
        if (o.stip) for (const [x, y, k] of o.stip) p.vul(rond(x + f, y, 2), k)
      }
      if (naam === 'pip' && !o.muts) p.v(lok([-1, -18], [1, -23], [5, -24], 3) + lok([1, -18], [-1, -22], [-4, -24], 3), kl, { lijn: 0.6 })
      if (o.muts) { const k = o.muts; p.v(rond(0, -25, 4.6), licht(k, 0.5), { haar: 1.4 }); p.v(bol([[-17, -7], [-14, -18], [0, -24], [14, -18], [17, -7], [0, -12]]), k, { tex: 'wol' }); p.v(bol([[-18, -9], [0, -14.6], [18, -9], [18, -4], [0, -9], [-18, -4]]), licht(k, 0.2), { tex: 'wol' }) }
      if (o.slaapmuts) p.v(bol([[-17, -6], [-11, -19], [4, -24], [20, -16], [26, -4], [18, -9], [14, -8], [0, -12]]), o.slaapmuts, { tex: 'wol' })
      if (o.klep) { p.v(bol([[-17, -8], [-15, -19], [0, -24], [15, -19], [17, -8], [0, -12]]), o.klep); p.v(bol([[-12 + f * 2, -9], [f * 2, -12], [12 + f * 2, -9], [8 + f * 2.4, -5], [-8 + f * 2.4, -5]]), donker(o.klep, 0.3)) }
    }, o.kop ?? 0)
    const sj = o.sjaal ?? w.sjaal; if (sj) { p.v(buis([[6, -41], [9, -33], [8, -22]], [6, 6.6, 7.2]), sj, { tex: 'wol' }); p.v(bol([[-16, -46], [0, -42.4], [16, -46], [16, -38], [0, -34.6], [-16, -38]]), sj, { tex: 'wol' }) }
    if (w.doek) { p.v(bol([[-16, -45], [0, -40], [16, -45], [24, -24], [14, -20], [0, -12], [-14, -20], [-24, -24]]), w.doek); for (let i = 0; i < 9; i++) { const x = -15 + (i % 5) * 7.5, y = -34 + (i > 4 ? 9 : 0); p.vul(rond(x, y, 1.6), '#F5D9A0'); p.vul(rond(x, y, 0.7), '#7E2E46') } }
    if (ma) { for (const q of [-1, 1]) p.v(bol([[q * 1, -43], [q * 15, -45], [q * 26, -22], [q * 28, -3], [q * 15, -2], [q * 9, -24]]), ma); p.v(rond(0, -41, 3.6), '#F0BE3C', { tex: 'glad' }) ; for (const [q, n, h] of [[-1, 'L', 'hl'], [1, 'R', 'hr']]) if (o[n]) vleugel(q, o[n], o[h]) }
    for (const [q, n, h] of [[-1, 'L', 'hl'], [1, 'R', 'hr']]) if (o.armachter !== q && voor(o[n]) && !ma) vleugel(q, o[n], o[h])
  }, o.hoek ?? 0, o.spiegel ? -1 : 1)
}
/** Mo de muis, 70 hoog zonder oren. */
function muis(p, o = {}) {
  const s = o.s ?? 1.6, t = o.t ?? 0, f = t * 5, kl = '#9C98A0', roze = '#F0A5A6', wit = '#EDE6DF'
  if (o.grond !== 0) p.vlek(o.x, o.y, 20 * s, 4.4 * s, '#2E1430', 0.42)
  p.op(o.x, o.y, s, () => {
    p.v(buis([[8, -8], [22, -4], [29, -14], [24, -22], [30, -28]], [3.4, 3, 2.6, 2.2, 1.2]), roze, { lijn: 0.7 })
    for (const q of [-1, 1]) { const vx = o.pose === 'zit' ? q * 11 : q * 6.5 + (o.pose === 'loopt' ? q * 3 : 0); p.v(bol([[vx - 5, 0], [vx - 2, -4], [vx + 4, -4], [vx + 7, 0], [vx, 1.8]]), roze) }
    p.v(bol([[-9, -36], [0, -39], [9, -36], [14, -16], [11, -3], [0, -1], [-11, -3], [-14, -16]]), kl, { haar: 1 })
    if (o.trui || o.jas) { const k = o.trui ?? o.jas; p.v(bol([[-9.4, -36], [0, -38], [9.4, -36], [14, -20], [13.4, -9], [0, -7], [-13.4, -9], [-14, -20]]), k, { tex: 'wol' }); if (o.streep) for (const y of [-30, -23, -16]) p.l(`M${-12} ${y}Q0 ${y + 3} 12 ${y}`, o.streep, 2.4, { alfa: 0.8 }) } else if (!o.achter) p.v(bol([[-6 + f * 0.6, -33], [6 + f * 0.6, -33], [9.5 + f * 0.5, -15], [5 + f * 0.5, -4], [-5 + f * 0.5, -4], [-9.5 + f * 0.5, -15]]), wit, { lijn: 0.3, haar: 0.7, tex: 'zacht' })
    if (o.schort) p.v(bol([[-6, -32], [6, -32], [11, -20], [12, -6], [0, -4], [-12, -6], [-11, -20]]), o.schort)
    const arm = (q, doel, h) => { if (doel === 'geen') return; const d = Array.isArray(doel) ? doel : { neer: [15, -14], op: [22, -54], uit: [26, -32], voor: [5, -20], kin: [4, -36], wang: [11, -39], wijs: [27, -38], mond: [3, -39], tafel: [14, -20], klap: [2, -26], hart: [3, -25], heup: [11, -15] }[doel ?? 'neer'], a = [q * 8.6, -31], e = [q * d[0], d[1]]; if (h?.achterhand) h.f(p, e[0], e[1]); p.v(buis([a, [(a[0] + e[0]) / 2 + q * (d[0] < 10 ? 7 : 1.6), (a[1] + e[1]) / 2 + 1.6], e], [5.6, 5.2, 4.4]), o.trui ?? o.jas ?? kl, { haar: o.trui || o.jas ? 0 : 0.7, tex: o.trui ? 'wol' : 'potlood' }); p.v(rond(e[0], e[1], 3.2), o.want ?? roze, { lijn: 0.7 }); if (h && !h.achterhand) h(p, e[0], e[1]) }
    const voor = (d) => ['kin', 'mond'].includes(d); for (const [q, n, h] of [[-1, 'L', 'hl'], [1, 'R', 'hr']]) if (!voor(o[n])) arm(q, o[n] ?? 'neer', o[h])
    p.op(t * 1.5, -50, 1, () => {
      for (const q of [-1, 1]) { const x = q * 15 - t * 3; p.v(rond(x, -14, 11, 11.6), kl, { haar: 0.7 }); if (!o.achter) p.v(rond(x + f * 0.3, -13, 7.6, 8.4), roze, { lijn: 0.3, tex: 'zacht' }) }
      p.v(bol([[-16, -1], [-11, -13], [0, -16.5], [11, -13], [16, -1], [13.4, 8], [5 + f, 13.6], [-5 + f, 13.6], [-13.4, 8]]), kl, { haar: 1 })
      if (o.achter) return
      p.v(bol([[-8 + f * 1.1, 5], [f * 1.1, 1.6], [8 + f * 1.1, 5], [6 + f * 1.2, 11.6], [f * 1.2, 14], [-6 + f * 1.2, 11.6]]), wit, { lijn: 0.2, haar: 0.5, tex: 'zacht' })
      for (const q of [-1, 1]) { p.vlek(f + q * 11, 5, 4, 3, '#F0836B', 0.5); const ox = f + q * 6.6, k = o.kijk ?? [t, 0], so = o.oog ?? 'open'; if (so === 'dicht' || so === 'blij') oog(p, ox, -2, { soort: so, s: 0.9 }); else { p.vul(rond(ox, -2.4, 3.9, 4.7), '#FFFFFF'); p.vul(rond(ox + k[0], -2.2 + k[1], 2.7, 3.5), '#1B1016'); p.vul(rond(ox - 0.9 + k[0], -3.8 + k[1], 1.1), '#FFFFFF') } const wy = { sip: [-8, -q * 1.6], boos: [-7.4, q * 1.6], hoog: [-10, 0] }[o.wenk]; if (wy) p.l(`M${ox - 2.6} ${wy[0] + wy[1]}L${ox + 2.6} ${wy[0] - wy[1]}`, '#3E3840', 1.1); for (const d of [-1, 1]) p.l(`M${f * 1.3 + q * 6} ${7 + d}Q${f * 1.3 + q * 13} ${5 + d * 2} ${f * 1.3 + q * 19} ${6 + d * 4}`, '#5A525C', 0.5, { alfa: 0.8 }) }
      const m = o.mond ?? 'glim', mx = f * 1.3; if (m === 'sip') p.l(`M${mx - 3.4} 11.6q3.4 -2.6 6.8 0`, '#5A3038', 0.9); else { kleurMond(p, m === 'scheef' || m === 'recht' || m === 'tong' ? m : m, mx, 8.6, 0.72) } p.v(rond(mx, 5.2, 2.9, 2.3), '#E07F86', { lijn: 0.6, tex: 'glad' })
      if (o.muts) { p.v(rond(0, -25, 4), licht(o.muts, 0.5), { haar: 1.2 }); p.v(bol([[-12, -10], [-9, -20], [0, -24], [9, -20], [12, -10], [0, -14]]), o.muts, { tex: 'wol' }) }
    }, o.kop ?? 0)
    if (o.sjaal) p.v(bol([[-10, -39], [0, -36], [10, -39], [10, -32], [0, -29], [-10, -32]]), o.sjaal, { tex: 'wol' })
    for (const [q, n, h] of [[-1, 'L', 'hl'], [1, 'R', 'hr']]) if (voor(o[n])) arm(q, o[n], o[h])
  }, 0, o.spiegel ? -1 : 1)
}
/** Tijs, 50 hoog; kijkt naar rechts, spiegel voor links. pose: zit, staat, lig. */
function hond(p, o = {}) {
  const s = o.s ?? 1.5, kl = '#D9B98A', dk = '#B98F5E', h = 2.4; if (o.grond !== 0) p.vlek(o.x, o.y, 26 * s, 5 * s, '#2E1430', 0.4)
  p.op(o.x, o.y, s, () => {
    const pose = o.pose ?? 'zit', kx = pose === 'zit' ? 9 : pose === 'lig' ? 20 : 20, ky = pose === 'zit' ? -42 : pose === 'lig' ? -17 : -39
    if (pose === 'zit') { p.v(buis([[-14, -5], [-25, -10], [-28, -21]], [7, 6, 3]), kl, { haar: h }); p.v(bol([[-15, -8], [-13, -24], [-2, -35], [10, -33], [13, -16], [11, -1], [-10, 0]]), kl, { haar: h }); p.v(buis([[7, -20], [9, -9], [9, -1]], [8, 7, 7]), kl, { haar: h * 0.7 }); p.v(buis([[1, -18], [2, -8], [1, 0]], [8, 7, 7]), kl, { haar: h * 0.7 }); p.v(bol([[-15, -6], [-8, -14], [0, -8], [0, 0], [-13, 1]]), dk, { haar: h * 0.8 }) }
    else if (pose === 'lig') { p.v(buis([[-22, -6], [-32, -4], [-36, -9]], [6, 5, 3]), kl, { haar: h }); p.v(bol([[-24, -5], [-16, -18], [4, -20], [18, -12], [16, 0], [-20, 1]]), kl, { haar: h }); p.v(buis([[10, -3], [24, -1]], [7, 6.4]), kl, { haar: h * 0.6 }) }
    else { p.v(buis([[-20, -24], [-29, -32], [-27, -42]], [7, 6, 3]), kl, { haar: h }); for (const [x, d] of [[-13, 0], [11, 0]]) p.v(buis([[x, -18], [x + d + (pose === 'loopt' ? 4 : 0), -1]], [8, 7]), dk, { haar: h * 0.6 }); p.v(bol([[-22, -20], [-17, -30], [4, -33], [17, -30], [19, -18], [6, -12], [-14, -12]]), kl, { haar: h }); for (const x of [-18, 15]) p.v(buis([[x, -19], [x - (pose === 'loopt' ? 5 : 0), -1]], [8.4, 7]), kl, { haar: h * 0.6 }) }
    p.v(bol([[kx - 10, ky + 12], [kx, ky + 14.6], [kx + 9, ky + 11], [kx + 9, ky + 15], [kx, ky + 18.6], [kx - 10, ky + 16]]), '#B8352E', { tex: 'glad' })
    p.op(kx, ky, 1, () => {
      p.v(buis([[-8, -9], [-14, -5], [-14, 5]], [7, 8, 5]), dk, { haar: h }); p.v(bol([[-12, 0], [-8, -12], [3, -14], [12, -8], [13, 3], [8, 12], [-4, 13], [-11, 8]]), kl, { haar: h }); p.v(buis([[7, -12], [13, -11], [14, -2]], [6, 7, 5]), dk, { haar: h })
      p.v(bol([[1, 1], [9, -2], [17, 2], [18, 8], [10, 13], [1, 10]]), licht(kl, 0.35), { haar: h * 0.8 }); const so = o.oog ?? 'open', k = o.kijk ?? [0.5, 0]
      for (const [x, y] of [[-1.5, -3], [8, -4]]) { if (so === 'dicht' || so === 'blij') oog(p, x, y, { soort: so, s: 0.8 }); else { p.vul(rond(x, y, 3, 3.5), '#FFFaf0'); p.vul(rond(x + k[0], y + k[1], 2.4, 2.9), '#1B1016'); p.vul(rond(x - 0.6 + k[0], y - 1 + k[1], 0.9), '#FFFFFF') } }
      if (o.mond !== 'dicht') { p.vul(bol([[6, 8.4], [14, 8], [12, 15], [8, 15]]), '#8C2A34'); p.v(bol([[8, 10], [12.4, 9.6], [12, 17], [9, 17]]), '#E98C90', { lijn: 0.5, tex: 'glad' }) } else p.l('M6 9.4q5 2.6 9 -.6', '#4A2A22', 1)
      p.v(rond(15.4, 2.6, 3.4, 2.8), '#2A1B20', { tex: 'glad', lijn: 0.5 })
    }, o.kop ?? 0)
  }, 0, o.spiegel ? -1 : 1)
}
/** Koek de kat, ros met witte pootjes, 46 hoog. pose: zit, slaap, staat. */
function kat(p, o = {}) {
  const s = o.s ?? 1.4, kl = o.kleur ?? '#E0913F', dk = o.streep ?? '#B5632A', wit = '#F8EFE0'; if (o.grond !== 0) p.vlek(o.x, o.y, 20 * s, 4 * s, '#2E1430', 0.4)
  p.op(o.x, o.y, s, () => {
    const kopje = (x, y, hk = 0) => p.op(x, y, 1, () => { for (const q of [-1, 1]) { p.v(bol([[q * 4, -9], [q * 13, -19], [q * 14, -4]]), kl, { haar: 0.8 }); p.v(bol([[q * 6.6, -9], [q * 11.8, -15], [q * 12, -6]]), '#F0A5A6', { lijn: 0.2, tex: 'zacht' }) } p.v(bol([[-15, 1], [-11, -10], [0, -13], [11, -10], [15, 1], [10, 10], [0, 12.6], [-10, 10]]), kl, { haar: 1 }); for (const x of [-4, 0, 4]) p.l(`M${x} -12q${x * 0.1} 3 0 5.6`, dk, 1.6, { alfa: 0.8 }); for (const q of [-1, 1]) p.l(`M${q * 14} 0l${-q * 4} .6M${q * 13} 4l${-q * 3.6} -.2`, dk, 1.4, { alfa: 0.8 }); p.v(rond(-3, 5.6, 4.4, 3.8) + rond(3, 5.6, 4.4, 3.8), wit, { lijn: 0.2, tex: 'zacht' }); const so = o.oog ?? 'open', k = o.kijk ?? [0, 0]; for (const q of [-1, 1]) { if (so === 'dicht' || so === 'blij') oog(p, q * 6.4, -1, { soort: so, s: 0.9 }); else { p.vul(rond(q * 6.4, -1.4, 3.7, 4.1), '#C9D36A'); p.vul(rond(q * 6.4 + k[0], -1.4 + k[1], 2.3, 3.6), '#1B1016'); p.vul(rond(q * 6.4 - 0.9 + k[0], -2.8 + k[1], 1), '#FFFFFF'); p.l(rond(q * 6.4, -1.4, 3.7, 4.1), '#5A3018', 0.6) } for (const d of [-1, 1]) p.l(`M${q * 6} ${5.4 + d}L${q * 19} ${4 + d * 2.6}`, '#FFF6E6', 0.6, { alfa: 0.9 }) } p.v(veel([-1.8, 2.6], [1.8, 2.6], [0, 4.6]), '#D9696E', { lijn: 0.5, tex: 'glad' }); p.l('M0 4.6q-1.4 3 -3.6 2M0 4.6q1.4 3 3.6 2', '#6B3020', 0.8) }, hk)
    if (o.pose === 'slaap') { p.v(bol([[-22, -5], [-16, -17], [2, -21], [18, -14], [22, -4], [8, 1], [-14, 1]]), kl, { haar: 1.2 }); for (const x of [-6, 1, 8]) p.l(`M${x} -20q3 5 1 10`, dk, 2, { alfa: 0.7 }); p.v(buis([[20, -6], [14, 0], [0, 1], [-8, -1]], [6, 6.4, 5.6, 4]), kl, { haar: 1 }); o.oog = 'dicht'; kopje(-12, -9, -8); return }
    p.v(buis([[11, -4], [24, -5], [27, -18], [21, -27]], [6, 6, 5.4, 3.6]), kl, { haar: 1 }); p.v(bol([[-10, -24], [0, -28], [10, -24], [14, -8], [10, 0], [-10, 0], [-14, -8]]), kl, { haar: 1.1 }); p.v(bol([[-5, -23], [5, -23], [6, -8], [0, -3], [-6, -8]]), wit, { lijn: 0.2, haar: 0.8, tex: 'zacht' }); for (const y of [-16, -10]) for (const q of [-1, 1]) p.l(`M${q * 12.6} ${y}l${-q * 4} 1`, dk, 1.8, { alfa: 0.8 })
    for (const q of [-1, 1]) p.v(buis(q > 0 && o.poot ? [[q * 5, -14], [q * 12, -16], [q * 18, -20]] : [[q * 5, -12], [q * 5, -1.4]], q > 0 && o.poot ? [6, 5.6, 5.8] : [6, 6.2]), wit, { haar: 0.5, lijn: 0.7 }); kopje(0, -34, o.kop ?? 0)
  }, 0, o.spiegel ? -1 : 1)
}
/** Paardenhoofd en hals, kijkt naar links; x,y = onderkant van de hals. */
function paardenhoofd(p, o = {}) {
  const s = o.s ?? 1, kl = o.kleur ?? '#DDD8D2', m = o.manen ?? '#8F8A90', so = o.oog ?? 'open'
  p.op(o.x, o.y, s, () => {
    p.v(buis([[42, 20], [34, -24], [12, -62], [2, -74]], [18, 20, 18, 8]), m, { haar: 4 })
    p.v(bol([[30, 22], [-26, 22], [-21, -8], [-20, -34], [-8, -62], [12, -64], [26, -36], [34, -8]]), kl, { haar: 0.8 })
    p.v(bol([[4, -70], [13, -90], [17, -68]]), kl); p.v(bol([[-10, -69], [-7, -90], [3, -72]]), kl); p.v(bol([[-7.4, -73], [-6, -84], [0, -74]]), '#E5A8A0', { lijn: 0.2 })
    p.v(bol([[-4, -74], [13, -68], [18, -50], [8, -36], [-12, -24], [-30, -10], [-44, -9], [-50, -19], [-44, -32], [-28, -50], [-18, -68]]), kl, { haar: 0.6 }); if (o.bles) p.v(bol([[-16, -66], [-9, -66], [-34, -32], [-44, -26], [-42, -34]]), '#FBF4E8', { lijn: 0.2, haar: 0.8 })
    p.v(bol([[-33, -36], [-25, -18], [-36, -9], [-47, -11], [-51, -20], [-45, -32]]), meng(kl, '#C98F8A', 0.4), { lijn: 0.3, tex: 'zacht' }); p.vul(rond(-44.6, -23.4, 2.2, 1.6), '#5A3A3E'); p.l(o.mond === 'open' ? 'M-48 -14q7 4 13 -2' : 'M-48.6 -15.4q8 3.6 16 -1.6', '#5A3A3E', 1)
    if (o.hap) o.hap(p, -49, -15)
    if (o.teugel !== 0) { p.l('M-30 -44Q-22 -30 -24 -15M-29 -42Q-16 -50 7 -38M-3 -74Q3 -56 7 -38', '#B8352E', 3); p.v(rond(7, -38, 2.6) + rond(-26, -28, 2.6), '#E7B93C', { lijn: 0.6, tex: 'glad' }) }
    if (so === 'blij' || so === 'dicht') oog(p, -12, -52, { soort: so, s: 1.2 }); else { p.vul(rond(-12, -52, 4.6, 5.2), '#1B1016'); p.vul(rond(-13.6, -54.4, 1.7), '#FFFFFF'); p.l('M-18 -53Q-13 -61 -6.6 -54', '#3A2A30', 1.4) }
    p.v(lok([2, -78], [-10, -72], [-16, -56], 9) + lok([4, -78], [-3, -68], [-6, -58], 8), m, { lijn: 0.8 }); for (let i = 0; i < 9; i++) p.v(lok([10 + i * 2.6, -74 + i * 9], [22 + i * 2.6, -66 + i * 9], [25 + i * 2, -50 + i * 9], 9), m, { lijn: 0.6 })
  }, 0, o.spiegel ? -1 : 1)
}
/** Heel paard of pony, 100 hoog, kijkt naar links. */
function paard(p, o = {}) {
  const s = o.s ?? 1.2, kl = o.kleur ?? '#DDD8D2', m = o.manen ?? '#8F8A90', g = o.pose === 'draf' ? 9 : 2; if (o.grond !== 0) p.vlek(o.x, o.y, 48 * s, 7 * s, '#2E1430', 0.4)
  p.op(o.x, o.y, s, () => {
    p.v(buis([[38, -62], [52, -56], [54, -34], [50, -20]], [9, 12, 11, 3]), m, { haar: 3 }); const hf = '#4A3A3A', been = (x, d, k) => { p.v(buis([[x, -42], [x + d * 0.4, -22], [x + d, -5]], [13, 8.6, 7.6]), k, { haar: 0.4 }); p.v(vak(x + d - 5, -6, 10, 7, 2), hf) }
    been(-16, -g * 1.6, donker(kl, 0.14)); been(28, g, donker(kl, 0.14)); p.v(bol([[-34, -58], [-12, -72], [20, -69], [40, -63], [43, -44], [24, -32], [-10, -29], [-33, -36]]), kl, { haar: 0.6 }); been(-20, g, kl); been(33, -g, kl)
    if (o.zadel) { p.v(bol([[-8, -69], [14, -69], [17, -46], [-10, -46]]), '#B8352E'); p.l('M-8 -49H15', '#E7B93C', 2) }
    paardenhoofd(p, { ...o, x: -21, y: -62, s: 0.52, spiegel: 0 })
  }, 0, o.spiegel ? -1 : 1)
}
/** Eekhoorn, 40 hoog, kijkt naar links. */
function eekhoorn(p, o = {}) { const s = o.s ?? 1, kl = '#C2602A'; if (o.grond !== 0) p.vlek(o.x, o.y, 18 * s, 3.6 * s, '#2E1430', 0.4); p.op(o.x, o.y, s, () => { p.v(buis([[7, -3], [20, -8], [22, -26], [13, -38], [22, -46]], [7, 13, 16, 15, 8]), '#A84E22', { haar: 3.2 }); p.v(bol([[-7, -20], [2, -25], [9, -16], [10, -3], [0, 0], [-9, -1]]), kl, { haar: 1.2 }); p.v(bol([[-7, -18], [-1, -18], [1, -6], [-4, -1], [-8, -4]]), '#F6E7CE', { lijn: 0.2, haar: 0.8 }); p.v(bol([[-12, 0], [-8, -4], [2, -3], [2, 1], [-10, 1.6]]), kl, { haar: 0.6 }); for (const x of [-7, 3]) p.v(bol([[x - 3, -36], [x, -46], [x + 4, -36]]), kl, { haar: 1.4 }); p.v(bol([[-17, -27], [-10, -36], [0, -38], [8, -32], [7, -23], [-3, -19], [-13, -21]]), kl, { haar: 1 }); p.v(o.wang ? rond(-8, -24, 7, 5) : bol([[-17, -26], [-9, -28], [-4, -23], [-10, -20.4]]), '#F6E7CE', { lijn: 0.2, haar: 0.6 }); if (o.oog === 'blij') oog(p, -6, -30, { soort: 'blij', s: 0.8 }); else { p.vul(rond(-6, -30, 2.8, 3.3), '#1B1016'); p.vul(rond(-7, -31.6, 1.1), '#FFFFFF') } p.v(rond(-16.6, -27, 1.7), '#3A2026', { lijn: 0.3 }); p.v(buis([[-3, -17], [-9, -14], [-12, -17]], [4.4, 4, 3.6]), kl, { haar: 0.6 }); if (o.noot !== 0) eikel(p, -13.6, -18, 0.8) }, o.hoek ?? 0, o.spiegel ? -1 : 1) }
/** Konijn, 46 hoog met oren; juf = met bril en vest (dan rechtop, 110 hoog). */
function konijn(p, o = {}) { const s = o.s ?? 1, kl = o.kleur ?? '#E9DCC8', juf = o.juf, t = o.t ?? 0, f = t * 4; if (o.grond !== 0) p.vlek(o.x, o.y, 18 * s, 4 * s, '#2E1430', 0.4); p.op(o.x, o.y, s, () => {
  const kopje = (y) => p.op(0, y, 1, () => { for (const q of [-1, 1]) { p.v(buis([[q * 5, -10], [q * 8, -25], [q * 10, -37]], [7, 9.4, 4]), kl, { haar: 0.8 }); p.v(buis([[q * 5.6, -14], [q * 8, -25], [q * 9.6, -33]], [3, 4.6, 1.6]), '#F0A9A6', { lijn: 0.2, tex: 'zacht' }) } p.v(bol([[-14, 1], [-10, -10], [0, -13.6], [10, -10], [14, 1], [9, 10], [0, 12.6], [-9, 10]]), kl, { haar: 1 }); for (const q of [-1, 1]) { const x = f + q * 6; p.vlek(f + q * 9, 5, 4, 3, '#F0836B', 0.5); if (o.oog === 'blij' || o.oog === 'dicht') oog(p, x, -1, { soort: o.oog, s: 0.9 }); else { p.vul(rond(x, -1.4, 3.6, 4.4), '#FFF'); p.vul(rond(x + t, -1.2, 2.6, 3.4), '#1B1016'); p.vul(rond(x - 0.8 + t, -2.8, 1.1), '#FFF') } if (juf) p.l(rond(x, -1, 5.4), '#3E6FB0', 1.3) } if (juf) p.l(`M${f - 0.8} -1h1.6`, '#3E6FB0', 1.3); if (o.mond === 'lach') kleurMond(p, 'lach', f * 1.2, 6, 0.7); else p.l(`M${f * 1.2} 5q-1.4 3 -3.6 2M${f * 1.2} 5q1.4 3 3.6 2`, '#6B3A3A', 0.9); p.v(veel([f * 1.2 - 2, 3], [f * 1.2 + 2, 3], [f * 1.2, 5.4]), '#E07F86', { lijn: 0.5, tex: 'glad' }) })
  if (juf) { for (const q of [-1, 1]) p.v(bol([[q * 6 - 5, 0], [q * 6, -4], [q * 6 + 6, 0], [q * 6, 2]]), kl, { haar: 0.6 }); p.v(bol([[-9, -50], [9, -50], [17, -6], [0, -2], [-17, -6]]), '#5E7FA8'); p.v(bol([[-11, -58], [11, -58], [14, -36], [15, -24], [0, -22], [-15, -24], [-14, -36]]), '#E8B83A', { tex: 'wol' }); p.v(bol([[-4, -58], [4, -58], [0, -44]]), '#FBF3E4'); for (const [q, n] of [[-1, 'L'], [1, 'R']]) { const d = { neer: [17, -30], op: [25, -82], klap: [2, -46], wijs: [30, -60], voor: [6, -40] }[o[n] ?? 'neer']; p.v(buis([[q * 11, -53], [(q * 11 + q * d[0]) / 2 + q * 4, (-53 + d[1]) / 2 + 3], [q * d[0], d[1]]], [7.6, 7, 6.4]), '#E8B83A', { tex: 'wol' }); p.v(rond(q * d[0], d[1], 3.8), kl, { haar: 0.6 }); if (o['h' + n.toLowerCase()]) o['h' + n.toLowerCase()](p, q * d[0], d[1]) } p.op(0, -70, 1.15, () => kopje(0)) }
  else { p.v(rond(11, -6, 4.4), '#FFF8EC', { haar: 1.6 }); p.v(bol([[-9, -18], [0, -22], [10, -15], [12, -3], [0, 0], [-11, -1]]), kl, { haar: 1.2 }); for (const q of [-1, 1]) p.v(bol([[q * 6 - 4, 0], [q * 6 - 2, -4], [q * 6 + 3, -4], [q * 6 + 4, 0]]), licht(kl, 0.5), { haar: 0.6 }); kopje(-27) } }, 0, o.spiegel ? -1 : 1) }
/** Vogels: mees, roodborst, mus, merel; 16 hoog, kijken naar links. */
function vogel(p, soort, o = {}) { const k = { mees: ['#5F86B5', '#F2CF4A', '#2B3550'], roodborst: ['#8A6B4C', '#D9622E', '#8A6B4C'], mus: ['#8F6A48', '#E2D2B8', '#6B4A32'], merel: ['#2B2A33', '#35343E', '#2B2A33'] }[soort]; p.op(o.x, o.y, o.s ?? 1, () => { p.l('M-1 -2v3M3 -2v3', '#6B4A3A', 1); p.v(buis([[7, -6], [17, -8]], [4.6, 3]), donker(k[0], 0.2)); if (o.vliegt) p.v(bol([[-2, -11], [4, -25], [13, -26], [8, -10]]), k[0], { haar: 0.8 }); p.v(bol([[-8, -8], [-5, -14], [3, -14], [9, -8], [4, -1], [-4, -1.4]]), k[1], { haar: 0.9 }); p.v(bol([[-1, -12], [6, -12], [13, -6], [5, -5]]), k[0], { haar: 0.5 }); p.v(rond(-6, -15, 5.4), soort === 'mees' ? '#FBF6EA' : soort === 'roodborst' ? k[1] : k[0], { haar: 0.5 }); p.v(bol([[-11, -17], [-6, -21.4], [0, -17], [-2, -14.6], [-6, -18], [-10, -15.6]]), k[2], { lijn: 0.4 }); p.vul(rond(-7.4, -15.2, 1.2), '#120C10'); p.vul(rond(-7.8, -15.7, 0.45), '#FFF'); p.v(veel([-11, -15.6], [-15, -14], [-10.8, -13.2]), soort === 'merel' ? '#F0A52E' : '#4A3A34', { lijn: 0.4 }) }, 0, o.spiegel ? -1 : 1) }
/** Eend, 34 hoog, kijkt naar links. */
function eend(p, o = {}) { p.op(o.x, o.y, o.s ?? 1.4, () => { if (o.grond !== 0) p.vlek(0, 0, 20, 4, '#1B2F50', 0.35); for (const x of [-4, 5]) p.v(bol([[x - 6, 1], [x, -4], [x + 3, 1]]), '#F09A2E'); p.v(bol([[-15, -15], [-4, -21], [10, -18], [22, -23], [17, -8], [4, -2], [-10, -4]]), '#9A6E48', { haar: 0.8 }); if (o.wijd) for (const q of [-1, 1]) p.v(bol([[q * 2, -16], [q * 18, -34], [q * 32, -32], [q * 28, -22], [q * 12, -9]]), q < 0 ? '#B58A62' : '#8A6242', { haar: 1 }); else p.v(bol([[-5, -16], [7, -16], [17, -12], [6, -6], [-4, -8]]), '#7E5638', { haar: 0.8 }); p.v(buis([[-10, -13], [-13, -24], [-12, -30]], [9, 7.6, 9]), '#9A6E48', { haar: 0.5 }); p.v(rond(-13, -32, 7.6, 7), '#8A6242', { haar: 0.6 }); p.v(bol([[-18, -33], [-27, -31], [-27, -28], [-18, -28]]), '#F0A52E'); if (o.oog === 'blij') oog(p, -14, -34, { soort: 'blij', s: 0.7 }); else { p.vul(rond(-14.4, -34, 2.7, 3), '#FFF'); p.vul(rond(-14.8, -33.8, 1.7, 2.1), '#1B1016') } }, o.hoek ?? 0, o.spiegel ? -1 : 1) }
function kip(p, o = {}) { p.op(o.x, o.y, o.s ?? 1.2, () => { p.vlek(0, 0, 16, 4, '#2E1430', 0.4); p.l('M-3 -5v5M4 -5v5', '#E0983A', 2); p.v(bol([[-12, -18], [-3, -19], [8, -24], [17, -30], [16, -12], [4, -4], [-8, -6]]), '#F3E6D2', { haar: 1.2 }); p.v(rond(-10, -26, 6.4), '#F3E6D2', { haar: 0.8 }); p.v(rond(-12, -33, 2.4) + rond(-8.4, -34, 2.6), '#D23A32'); p.v(veel([-16, -27], [-21, -25], [-15.6, -23.6]), '#F0A52E', { lijn: 0.5 }); p.v(rond(-14, -20.6, 1.8, 2.6), '#D23A32', { lijn: 0.5 }); p.vul(rond(-11.6, -27, 1.4), '#1B1016') }, 0, o.spiegel ? -1 : 1) }
function schaap(p, o = {}) { p.op(o.x, o.y, o.s ?? 1.3, () => { p.vlek(0, 0, 24, 5, '#2E1430', 0.4); for (const x of [-10, -4, 7, 13]) p.v(vak(x - 2, -10, 4.6, 10, 1.6), '#5A4A48'); p.v([0, 45, 90, 135, 180, 225, 270, 315].map((a) => rond(2 + Math.cos(a * Math.PI / 180) * 14, -20 + Math.sin(a * Math.PI / 180) * 8, 7)).join('') + rond(2, -20, 13, 9), '#F4EBDA', { haar: 1 }); p.v(bol([[-21, -30], [-12, -34], [-7, -26], [-12, -16], [-19, -18]]), '#6B5854'); p.v(rond(-12, -35, 6, 4.6), '#F4EBDA', { haar: 1 }); p.v(bol([[-9, -31], [-2, -30], [-7, -26]]), '#6B5854'); p.vul(rond(-16, -27, 1.8, 2.1), '#FFF'); p.vul(rond(-16.4, -26.8, 1.2), '#1B1016') }, 0, o.spiegel ? -1 : 1) }
