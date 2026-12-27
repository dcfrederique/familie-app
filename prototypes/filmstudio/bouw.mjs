// Bouwt de proef tot één los html-bestand (alles erin): node prototypes/filmstudio/bouw.mjs [map]
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const hier = dirname(fileURLToPath(import.meta.url)), uit = resolve(process.argv[2] ?? 'dist/filmstudio')
const { output } = await build({ root: hier, configFile: false, logLevel: 'warn', build: { write: false, assetsInlineLimit: 1e9, cssCodeSplit: false, modulePreload: false, target: 'es2022' } })
const js = output.find((o) => o.type === 'chunk').code.replaceAll('</script', '<\\/script'), css = output.find((o) => o.fileName.endsWith('.css')).source
const html = String(output.find((o) => o.fileName.endsWith('.html')).source).replace(/<script[^>]*src=[^>]*><\/script>/, '').replace(/<link[^>]*stylesheet[^>]*>/, () => `<style>${css}</style>`).replace('</body>', () => `<script type="module">${js}</script>\n</body>`)
await mkdir(uit, { recursive: true }); await writeFile(resolve(uit, 'index.html'), html)
console.log(`${uit}/index.html: ${(html.length / 1e6).toFixed(1)} MB`)
