import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import { SITE } from './src/ayarlar/site.ts'

/** Çevrimdışı açılış için sw.js'i yazar: saklanacak dosyalar ve sürüm, derlenen dosyalardan çıkar. */
const hizmetYaz: Plugin = {
  name: 'hizmet-yaz',
  apply: 'build',
  writeBundle({ dir }) {
    const sayfa = readFileSync(join(dir!, 'index.html'), 'utf8')
    const dosyalar = readdirSync(dir!, { recursive: true, withFileTypes: true })
      .filter((d) => d.isFile())
      .map((d) => relative(dir!, join(d.parentPath, d.name)).replaceAll('\\', '/'))
      // Yazı tiplerinin yalnızca Türkçede kullanılan parçaları saklanır.
      .filter((d) => !['index.html', 'robots.txt', 'sw.js'].includes(d) && (!d.endsWith('.woff2') || /-latin-/.test(d)))
      .sort()
    const ozet = createHash('sha256').update(sayfa)
    for (const d of dosyalar) ozet.update(d).update(readFileSync(join(dir!, d)))
    const kod = readFileSync('src/pwa/hizmet.js', 'utf8')
      .replace("['%DOSYALAR%']", JSON.stringify(dosyalar.map((d) => './' + d)))
      .replace('%SURUM%', ozet.digest('hex').slice(0, 12))
      .replace('%ANA_BETIK%', /assets\/index-[\w-]+\.js/.exec(sayfa)![0])
    writeFileSync(join(dir!, 'sw.js'), kod)
  },
}

export default defineConfig({
  // Göreli yollar: site GitHub Pages'te /depo-adi/ altında da çalışır.
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    { name: 'site-adi', transformIndexHtml: (html) => html.replaceAll('%SITE_ADI%', SITE.ad) },
    hizmetYaz,
  ],
  // Tarayıcıdaki kayıtlar adrese bağlıdır. Port kayarsa veriler kaybolmuş görünür, bu yüzden sabit.
  server: { port: 5180, strictPort: true, open: true },
  preview: { port: 5181, strictPort: true },
  build: { assetsInlineLimit: 0 },
})
