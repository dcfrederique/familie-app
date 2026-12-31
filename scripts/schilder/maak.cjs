// Schildert de zelfgetekende beelden van scripts/schilder/ en bewaart ze als webp: node scripts/schilder/maak.cjs dieren
// Voor 'spelen' mag er het begin van een naam achter: maak.cjs spelen kaart. Nodig: Playwright (NODE_PATH=$(npm root -g)). Bekijk het resultaat altijd zelf voor je het gebruikt.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright')
const hier = __dirname, activa = path.join(hier, '../../src/assets')
const uri = (p) => `data:image/webp;base64,${fs.readFileSync(path.join(activa, p)).toString('base64')}`
const bladen = {
  dieren: { bestand: 'dieren.js', uit: 'kamers/dieren.webp', maat: 200, schaal: 4, cel: 400, kol: 6, kwaliteit: 0.86, maak: `[...Object.keys(DIER).map((s) => (v) => tekenDier(v, s)), ...Object.keys(DIER).map((s) => (v) => tekenEi(v, s)), tekenSjaal, tekenBand, tekenSlurf]` },
  huis: { bestand: 'huis.js', uit: 'huis', maak: '[]' },
  spelen: { bestand: 'dieren.js', ook: ['dingen.js', 'spelen.js'], uit: 'spelen', los: true },
  dingen: { bestand: 'dieren.js', ook: ['dingen.js'], uit: 'kamers/zelf.webp', maat: 200, schaal: 3, cel: 240, kol: 8, kwaliteit: 0.86, maak: `Object.values(DING)` },
}
;(async () => {
  const b = bladen[process.argv[2]]; if (!b) throw new Error(`Kies: ${Object.keys(bladen).join(', ')}`)
  const br = await chromium.launch(), p = await br.newPage(); p.on('pageerror', (e) => console.log('FOUT', e.message))
  await p.setContent(`<script>${fs.readFileSync(path.join(hier, 'verf.js'))}\n${fs.readFileSync(path.join(hier, b.bestand))}\n${(b.ook ?? []).map((f) => fs.readFileSync(path.join(hier, f))).join('\n')}</script>`)
  const url = await p.evaluate(async ({ b, vilt, plank, tegels, alleen }) => {
    // Grijze stof uit de geschilderde bladen: per beeld het fijne reliëf, rond wit.
    const stofVan = async (src, [x, y, w, h], sterk) => {
      const i = new Image(); i.src = src; await i.decode(); const d = Object.assign(document.createElement('canvas'), { width: w * 2, height: h * 2 }), c = d.getContext('2d')
      for (const [a, e] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { c.save(); c.translate(a ? 2 * w : 0, e ? 2 * h : 0); c.scale(a ? -1 : 1, e ? -1 : 1); c.drawImage(i, x, y, w, h, 0, 0, w, h); c.restore() }
      const q = c.getImageData(0, 0, w * 2, h * 2); let s = 0; for (let k = 0; k < q.data.length; k += 4) s += (q.data[k] + q.data[k + 1] + q.data[k + 2]) / 3; s /= q.data.length / 4
      for (let k = 0; k < q.data.length; k += 4) { const g = 222 + ((q.data[k] + q.data[k + 1] + q.data[k + 2]) / 3 - s) * sterk; q.data[k] = q.data[k + 1] = q.data[k + 2] = g; q.data[k + 3] = 255 } c.putImageData(q, 0, 0); return d
    }
    const stof = { vilt: await stofVan(vilt, [60, 60, 130, 130], 1.3), hout: await stofVan(plank, [190, 150, 300, 110], 1.5) }
    if (tegels) return Object.fromEntries(Object.keys(TEGEL).map((n) => [n, maakTegel(n, stof)]))
    if (b.los) return Object.fromEntries(Object.entries(SPEL).filter(([n]) => !alleen || n.startsWith(alleen)).map(([n, [w, h, s, f, k = 0.86, fijn = 3]], i) => {
      zaad = 77 + i * 13; const v = new Verf(w, h, fijn, stof); f(v); const u = Object.assign(document.createElement('canvas'), { width: Math.round(w * s), height: Math.round(h * s) }), c = u.getContext('2d')
      c.imageSmoothingQuality = 'high'; c.drawImage(v.doek, 0, 0, u.width, u.height); return [n, u.toDataURL('image/webp', k)]
    }))
    const lijst = eval(b.maak), rijen = Math.ceil(lijst.length / b.kol), uit = Object.assign(document.createElement('canvas'), { width: b.kol * b.cel, height: rijen * b.cel }), c = uit.getContext('2d'); c.imageSmoothingQuality = 'high'
    lijst.forEach((f, n) => { zaad = 77 + n * 13; const v = new Verf(b.maat, b.maat, b.schaal, stof); f(v); c.drawImage(v.doek, (n % b.kol) * b.cel, Math.floor(n / b.kol) * b.cel, b.cel, b.cel) })
    return uit.toDataURL('image/webp', b.kwaliteit)
  }, { b, alleen: b.los && process.argv[3], tegels: process.argv[2] === 'huis', vilt: uri('kamers/vilt.webp'), plank: uri('kamers/vlak-plank.webp') })
  if (typeof url === 'object') {
    fs.mkdirSync(path.join(activa, b.uit), { recursive: true })
    for (const [n, u] of Object.entries(url)) { const f = path.join(activa, b.uit, `${n}.webp`); fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); console.log(f, fs.statSync(f).size) }
    return br.close()
  }
  const naar = process.argv[3] ?? path.join(activa, b.uit); fs.writeFileSync(naar, Buffer.from(url.split(',')[1], 'base64')); console.log(naar, fs.statSync(naar).size); await br.close()
})()
