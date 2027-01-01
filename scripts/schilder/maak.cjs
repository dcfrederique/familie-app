// Schildert de zelfgetekende beelden van scripts/schilder/ en bewaart ze als webp: node scripts/schilder/maak.cjs dieren
// Voor 'spelen' mag er het begin van een naam achter: maak.cjs spelen kaart. Nodig: Playwright (NODE_PATH=$(npm root -g)). Bekijk het resultaat altijd zelf voor je het gebruikt.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright')
const hier = __dirname, activa = path.join(hier, '../../src/assets')
const uri = (p) => `data:image/webp;base64,${fs.readFileSync(path.join(activa, p)).toString('base64')}`
const bladen = {
  dieren: { bestand: 'dieren.js', uit: 'kamers/dieren.webp', maat: 200, schaal: 4, cel: 400, kol: 6, kwaliteit: 0.86, maak: `[...Object.keys(DIER).map((s) => (v) => tekenDier(v, s)), ...Object.keys(DIER).map((s) => (v) => tekenEi(v, s)), tekenSjaal, tekenBand, tekenSlurf]` },
  huis: { bestand: 'huis.js', uit: 'huis', maak: '[]' },
  spelen: { bestand: 'dieren.js', ook: ['dingen.js', 'spelen.js'], uit: 'spelen', los: true },
  // Springland, wereld 2: losse stukken samen op een blad, met hun uitsnedes in dinoblad.json
  springland: { bestand: 'dieren.js', ook: ['dingen.js', 'springland.js'], uit: 'springland/dino.webp', stukken: true },
  // de achtergronden, grond en landkaart van die wereld: maak.cjs springlanddecor [begin van een naam]
  springlanddecor: { bestand: 'dieren.js', ook: ['dingen.js', 'springland.js'], uit: 'springland', los: true, lijst: 'DECOR' },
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
    if (b.los) return Object.fromEntries(Object.entries(eval(b.lijst ?? 'SPEL')).filter(([n]) => !alleen || n.startsWith(alleen)).map(([n, [w, h, s, f, k = 0.86, fijn = b.lijst ? 2 : 3]], i) => {
      zaad = 77 + i * 13; const v = new Verf(w, h, fijn, stof); f(v); const u = Object.assign(document.createElement('canvas'), { width: Math.round(w * s), height: Math.round(h * s) }), c = u.getContext('2d')
      c.imageSmoothingQuality = 'high'; c.drawImage(v.doek, 0, 0, u.width, u.height); return [n, u.toDataURL('image/webp', k)]
    }))
    if (b.stukken) { // van hoog naar laag op planken van 1024 breed; maten in het blad zijn de maten van de stukken zelf
      const k = 1, rand = 4, namen = Object.entries(STUK).filter(([n]) => !alleen || n.startsWith(alleen)).sort((a, z) => z[1][1] - a[1][1]), plek = {}; let x = 0, y = 0, rij = 0
      for (const [n, [w, h]] of namen) { if (x + w * k + rand > 1024) { x = 0; y += rij + rand; rij = 0 } plek[n] = [x, y, w * k, h * k]; x += w * k + rand; rij = Math.max(rij, h * k) }
      const u = Object.assign(document.createElement('canvas'), { width: 1024, height: y + rij }), c = u.getContext('2d'); c.imageSmoothingQuality = 'high'
      for (const [n, [w, h, f]] of namen) { zaad = 77 + w * 7 + h; const v = new Verf(w, h, 3, stof); f(v); c.filter = 'saturate(1.28) contrast(1.04)'; c.drawImage(v.doek, ...plek[n]); c.filter = 'none' }
      return { blad: u.toDataURL('image/webp', 0.88), plek }
    }
    const lijst = eval(b.maak), rijen = Math.ceil(lijst.length / b.kol), uit = Object.assign(document.createElement('canvas'), { width: b.kol * b.cel, height: rijen * b.cel }), c = uit.getContext('2d'); c.imageSmoothingQuality = 'high'
    lijst.forEach((f, n) => { zaad = 77 + n * 13; const v = new Verf(b.maat, b.maat, b.schaal, stof); f(v); c.drawImage(v.doek, (n % b.kol) * b.cel, Math.floor(n / b.kol) * b.cel, b.cel, b.cel) })
    return uit.toDataURL('image/webp', b.kwaliteit)
  }, { b, alleen: (b.los || b.stukken) && process.argv[3], tegels: process.argv[2] === 'huis', vilt: uri('kamers/vilt.webp'), plank: uri('kamers/vlak-plank.webp') })
  if (url.plek) {
    const proef = process.argv[3], f = proef ? '/tmp/stukken.webp' : path.join(activa, b.uit); fs.writeFileSync(f, Buffer.from(url.blad.split(',')[1], 'base64')); console.log(f, fs.statSync(f).size)
    if (!proef) fs.writeFileSync(path.join(activa, '../lib/springland/dinoblad.json'), JSON.stringify(url.plek).replace(/\],/g, '],\n  ').replace('{', '{\n  ').replace(/}$/, '\n}\n'))
    return br.close()
  }
  if (typeof url === 'object') {
    fs.mkdirSync(path.join(activa, b.uit), { recursive: true })
    for (const [n, u] of Object.entries(url)) { const f = path.join(activa, b.uit, `${n}.webp`); fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); console.log(f, fs.statSync(f).size) }
    return br.close()
  }
  const naar = process.argv[3] ?? path.join(activa, b.uit); fs.writeFileSync(naar, Buffer.from(url.split(',')[1], 'base64')); console.log(naar, fs.statSync(naar).size); await br.close()
})()
