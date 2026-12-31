// Naadloze tegels voor Mijn huis, in grijs geschilderd en daarna omgezet naar enkel licht en schaduw (doorschijnend),
// zodat ze over elke muur- of dakkleur passen. Alles wat over de rand valt, staat ook aan de andere kant.
/* eslint-disable */
const grijs = (g) => { const h = Math.round(g).toString(16).padStart(2, '0'); return `#${h}${h}${h}` }
const TEGEL = {
  baksteen: { b: 176, h: 104, voeg: 96, teken(v) {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) for (const w of [0, -176]) { zaad = 900 + r * 7 + i * 31; const x = i * 44 + (r % 2) * 22 + w, t = 186 + toeval() * 40; if (x > -44 && x < 176) v.vorm(blok(x + 2, r * 26 + 2, 40, 22, 5), { kleur: grijs(t), mat: 'vilt', lijn: 0, schaduw: 0.7, diep: 0.9 }) }
  } },
  hout: { b: 240, h: 112, voeg: 60, teken(v) {
    for (let r = 0; r < 4; r++) for (const [a, l] of [[r * 74 % 240, 130], [(r * 74 + 130) % 240, 110]]) for (const w of [0, -240]) {
      zaad = 300 + r * 17 + l; const x = a + w; if (x <= -l || x >= 240) continue
      v.vorm(blok(x + 1.2, r * 28 + 1.5, l - 2.4, 25, 3), { kleur: grijs(190 + toeval() * 34), mat: 'hout', lijn: 0, schaduw: 0.7, diep: 0.8 })
      for (const n of [8, l - 8]) { v.streep(`M${x + n} ${r * 28 + 14}l.1 .1`, '#2A2A2A', 4, 0.7); v.streep(`M${x + n - 0.7} ${r * 28 + 13}l.1 .1`, '#FFFFFF', 1.4, 0.6) }
    }
  } },
  steen: { b: 200, h: 132, voeg: 90, teken(v) {
    const rijen = [[[0, 62], [62, 44], [106, 52], [158, 42]], [[20, 46], [66, 66], [132, 38], [170, 50]], [[8, 58], [66, 40], [106, 60], [166, 42]]]
    rijen.forEach((rij, r) => rij.forEach(([a, l], i) => { for (const w of [0, -200]) { zaad = 40 + r * 13 + i * 5; const x = a + w; if (x <= -l || x >= 200) continue; v.vorm(blok(x + 2.5, r * 44 + 2.5, l - 5, 39, 12 + toeval() * 5), { kleur: grijs(180 + toeval() * 50), mat: 'vilt', lijn: 0, schaduw: 0.9, diep: 1.2 }) } }))
  } },
  effen: { b: 160, h: 160, voeg: 184, teken(v) {
    const p = v.c.createPattern(v.stof.vilt, 'repeat'); p.setTransform(new DOMMatrix().scale(160 / v.stof.vilt.width)); v.c.fillStyle = p; v.c.globalAlpha = 0.5; v.c.fillRect(0, 0, 160, 160); v.c.globalAlpha = 1
    // hier en daar komt een baksteen door de pleister
    for (const [x, y] of [[22, 34], [44, 48], [104, 108], [82, 122]]) v.vorm(blok(x, y, 24, 12, 4), { kleur: grijs(150), lijn: 0, schaduw: 0, diep: 0.6 })
  } },
  pannen: { b: 144, h: 104, voeg: 80, teken(v) {
    for (let r = 4; r >= -1; r--) for (let i = -1; i < 5; i++) { const rr = (r + 4) % 4, ii = (i + 4) % 4; zaad = 60 + rr * 11 + ii * 3; const x = i * 36 + (rr % 2) * 18, y = r * 26 - 12
      v.vorm(`M${x + 1} ${y}h34v24q0 15-17 15t-17-15z`, { kleur: grijs(182 + toeval() * 40), mat: 'vilt', lijn: 1.1, schaduw: 0.9, diep: 0.9 }) }
  } },
}
/** Van grijs naar doorschijnend: donkerder dan het midden wordt bruine schaduw, lichter wordt crème licht. */
function maakTegel(naam, stof) {
  const t = TEGEL[naam], v = new Verf(t.b, t.h, 1.5, stof); v.c.fillStyle = grijs(t.voeg); v.c.fillRect(0, 0, t.b, t.h); t.teken(v)
  const c = v.doek.getContext('2d'), d = c.getImageData(0, 0, v.doek.width, v.doek.height), p = d.data
  for (let i = 0; i < p.length; i += 4) { const g = (p[i] * 0.4 + p[i + 1] * 0.4 + p[i + 2] * 0.2 - 176) / 176, l = g > 0; p[i] = l ? 255 : 58; p[i + 1] = l ? 246 : 20; p[i + 2] = l ? 216 : 26; p[i + 3] = Math.round(Math.min(0.9, Math.abs(g)) * 21) * 12 }
  c.putImageData(d, 0, 0); return v.doek.toDataURL('image/webp', 0.8)
}
