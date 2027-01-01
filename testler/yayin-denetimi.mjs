// Yayın sürümünü derler ve GitHub Pages gibi bir alt adreste dener.
// node testler/yayin-denetimi.mjs
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { chromium } from 'playwright'
import { build } from 'vite'

const cikti = 'test-results/yayin'
await build({ logLevel: 'error', build: { outDir: cikti, emptyOutDir: true } })
const dosyalar = readdirSync(cikti, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => join(d.parentPath, d.name))
for (const d of dosyalar) {
  const ic = readFileSync(d, 'latin1')
  for (const yasak of ['adminpanel', 'gecici-oturum', 'ornek.test', 'sahte.', 'kaspersky'])
    assert.ok(!ic.includes(yasak), `${d} içinde "${yasak}" var`)
  assert.deepEqual(ic.match(/[\w.+-]+@(gmail|hotmail|outlook|icloud|yahoo)\.\w+/gi), null, `${d} içinde e-posta var`)
  assert.ok(!d.endsWith('.map'), `${d}: kaynak haritası yayınlanmamalı`)
}
assert.match(readFileSync(join(cikti, 'index.html'), 'utf8'), /noindex/)
assert.match(readFileSync(join(cikti, 'robots.txt'), 'utf8'), /Disallow: \//)

const tur = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' }
const sunucu = createServer((q, y) => {
  const yol = new URL(q.url, 'http://x').pathname
  const ad = join(cikti, yol.replace('/deneme/', '') || 'index.html')
  if (!yol.startsWith('/deneme/') || !dosyalar.includes(ad)) return y.writeHead(404).end()
  y.writeHead(200, { 'content-type': tur[extname(ad)] ?? 'text/plain' }).end(readFileSync(ad))
})
await new Promise((r) => sunucu.listen(5198, r))
const tarayici = await chromium.launch({ channel: 'chrome' })
try {
  const s = await tarayici.newPage()
  const sorun = []
  s.on('response', (r) => r.status() >= 400 && sorun.push(`${r.status()} ${r.url()}`))
  // Bilgisayardaki Kaspersky açılan her sayfaya kendi kodunu ekler; siteyle ilgisi yoktur.
  s.on('request', (r) => !/^(http:\/\/localhost:5198\/|data:|blob:|https?:\/\/[\w.-]+\.kaspersky-labs\.com\/)/.test(r.url()) && sorun.push(`dış istek: ${r.url()}`))
  s.on('pageerror', (e) => sorun.push(e.message))
  // Eski ya da sahte bir oturum yayında kimseyi içeri almamalı.
  await s.addInitScript(() => { localStorage.setItem('akvaryum.gecici-oturum', 'admin'); sessionStorage.setItem('sahte.oturum', 'ana@ornek.test') })
  for (const adres of ['', '#/baliklar', '#/yonetim']) {
    await s.goto('http://localhost:5198/deneme/' + adres)
    await s.reload()
    await s.getByRole('button', { name: 'Google ile giriş yap' }).waitFor({ timeout: 8000 })
    assert.equal(await s.locator('nav').count(), 0)
  }
  assert.ok(await s.locator('.giris-sahne img').evaluate((i) => i.decode().then(() => i.naturalWidth > 0)))
  assert.deepEqual(sorun, [])
  console.log('Yayın sürümü temiz:', dosyalar.length, 'dosya')
} finally {
  await tarayici.close()
  sunucu.close()
  rmSync(cikti, { recursive: true, force: true })
}
