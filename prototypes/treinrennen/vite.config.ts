import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// Alleen voor de proef: alles in één html-bestand, zodat de tekeningen overal te lezen en om te kleuren zijn.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)), base: './', publicDir: false, plugins: [react(), {
    name: 'alles-in-een', enforce: 'post',
    generateBundle(_, bundel) {
      const html = bundel['index.html']
      if (html?.type !== 'asset') return
      let js = '', css = ''
      for (const [naam, f] of Object.entries(bundel)) {
        if (f.type === 'chunk') js += f.code; else if (naam.endsWith('.css')) css += String(f.source); else continue
        delete bundel[naam]
      }
      css = css.replace(/,\s*url\([^)]*\)\s*format\(["']?woff["']?\)/g, '')
      html.source = String(html.source).replace(/<script type="module"[^>]*><\/script>/, '').replace(/<link rel="stylesheet"[^>]*>/, '')
        .replace('</head>', () => `<style>${css}</style></head>`).replace('</body>', () => `<script type="module">${js.replaceAll('</script', '<\\/script')}</script></body>`)
    },
  }],
  server: { fs: { allow: ['../..'] } },
  build: { outDir: '/tmp/treinproef', emptyOutDir: true, assetsInlineLimit: 1e8 },
})
