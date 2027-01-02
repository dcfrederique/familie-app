// Schildert de prenten bij de verhalen zonder betaalde beelden: node scripts/schilder/prenten/maak.cjs [nr of nr-blz ...] [--proef map] [--blad]
// Nodig: Playwright (NODE_PATH=$(npm root -g)). --proef: naar een andere map, --blad: alles samen op een overzicht. Bekijk elke prent zelf.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright')
const arg = process.argv.slice(2), proef = arg.includes('--proef') ? arg.splice(arg.indexOf('--proef'), 2)[1] : null, blad = arg.includes('--blad') && arg.splice(arg.indexOf('--blad'), 1)
const uitmap = proef ?? path.join(__dirname, '../../../public/prenten'); fs.mkdirSync(uitmap, { recursive: true })
const verhalen = path.join(__dirname, '../../../src/data/verhalen'), stam = Object.fromEntries(fs.readdirSync(verhalen).map((f) => [f.slice(0, 2), f.slice(3, -5)]))
;(async () => {
  const bron = ['penseel.js', 'mensen.js', 'dieren.js', 'spullen.js', 'decors.js', ...fs.readdirSync(__dirname).filter((f) => /^scenes.*\.js$/.test(f)).sort()].filter((f) => fs.existsSync(path.join(__dirname, f))).map((f) => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n')
  const browsers = [], open = async () => { const br = await chromium.launch(); browsers.push(br); const p = await br.newPage(); p.on('pageerror', (e) => console.log('FOUT', e.message)); await p.setContent('<body></body>'); await p.addScriptTag({ content: bron }); return p }
  const eerste = await open(), alle = await eerste.evaluate(() => Object.keys(SCENE)), lijst = alle.filter((k) => !arg.length || arg.some((a) => k === a || k.startsWith(a + '-'))), klaar = []
  const werk = async (p) => { for (let k; (k = lijst.shift());) { const t0 = Date.now(), u = await p.evaluate((k) => { try { return schilder(k) } catch (e) { return 'FOUT ' + e.stack } }, k); if (u.startsWith('FOUT')) { console.log(k, u.slice(0, 400)); continue } const [nr, b] = k.split('-'), f = path.join(uitmap, `${stam[nr] ?? nr}-${b}.webp`); fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); klaar.push([k, u]); if (process.env.TIJD) console.log(k, Date.now() - t0) } }
  await Promise.all([eerste, ...(await Promise.all(Array.from({ length: Math.min(lijst.length, require('os').cpus().length) - 1 }, open)))].map(werk)); console.log(klaar.length, 'prenten')
  if (blad) { klaar.sort((a, b) => a[0].localeCompare(b[0], 'nl', { numeric: true })); const p = await browsers[0].newPage({ viewport: { width: 1550, height: 400 } }); await p.setContent(`<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;font:14px sans-serif;color:#fff">${klaar.map(([k, u]) => `<div style="position:relative"><img src="${u}" style="width:100%;display:block"><b style="position:absolute;left:4px;top:2px;background:#000a;padding:1px 5px">${k}</b></div>`).join('')}</body>`); await p.screenshot({ path: (process.env.BLAD ?? '/tmp/blad.png'), fullPage: true }) }
  await Promise.all(browsers.map((b) => b.close()))
})()
