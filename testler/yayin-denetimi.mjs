// Yayın sürümünü derler ve GitHub Pages gibi bir alt adreste dener.
// node testler/yayin-denetimi.mjs
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { chromium } from 'playwright'
import { build } from 'vite'

const cikti = 'test-results/yayin'
const KOK = 'http://localhost:5198/deneme/'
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

const tur = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }
// Yeni sürüm yayınlanmış gibi davranmak için: sayfa ve hizmet dosyası değişir.
let yeniSurum = false
const sunucu = createServer((q, y) => {
  const yol = new URL(q.url, 'http://x').pathname
  const ad = join(cikti, yol.replace('/deneme/', '') || 'index.html')
  if (!yol.startsWith('/deneme/') || !dosyalar.includes(ad)) return y.writeHead(404).end()
  y.writeHead(200, { 'content-type': tur[extname(ad)] ?? 'text/plain', 'cache-control': 'max-age=600' }).end(yeniSurum && /(index\.html|sw\.js)$/.test(ad) ? readFileSync(ad, 'utf8').replace('<title>', '<meta name="yeni" /><title>').replace(/(ON \+ ')\w+/, '$1yenisurum') : readFileSync(ad))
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

  // Yüklenebilirlik: tarayıcının kendi denetimi ve tanıtım dosyası
  const cdp = await s.context().newCDPSession(s)
  const { errors, data, url } = await cdp.send('Page.getAppManifest')
  assert.deepEqual([errors, url], [[], KOK + 'uygulama.webmanifest'])
  const m = JSON.parse(data)
  assert.deepEqual([m.name, m.display, new URL(m.start_url, url).href, new URL(m.scope, url).href], ['akvaryum hub', 'standalone', KOK, KOK])
  // Gizli pencerede yükleme hiç açılmaz; testin tarayıcısı öyle çalıştığı için o uyarı sayılmaz.
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors')
  assert.deepEqual(installabilityErrors.filter((h) => h.errorId !== 'in-incognito'), [])

  // Yalnızca sitenin dosyaları saklanır, aynı adresteki başka sitelerinkine dokunulmaz
  await s.evaluate(async () => { await caches.open('baska-site'); await caches.open('akvaryum-site-eski'); await navigator.serviceWorker.ready })
  await s.reload()
  const sakli = await s.evaluate(async () => (await Promise.all((await caches.keys()).filter((a) => a.startsWith('akvaryum-site-') && a !== 'akvaryum-site-eski').map(async (a) => (await (await caches.open(a)).keys()).map((q) => q.url)))).flat())
  assert.ok(sakli.length > 8 && sakli.every((u) => u.startsWith(KOK)), sakli.join())

  // İnternet yokken beyaz sayfa yerine "Bağlantı yok"; gelince kendiliğinden devam eder
  const c = s.context()
  for (const [en, boy] of [[1280, 850], [360, 740]]) {
    await s.setViewportSize({ width: en, height: boy })
    await c.setOffline(true)
    await s.reload()
    await s.getByRole('heading', { name: 'Bağlantı yok' }).waitFor({ timeout: 8000 })
    assert.ok(await s.locator('.giris-sahne img').evaluate((i) => i.decode().then(() => i.naturalWidth > 0)))
    assert.ok(await s.evaluate(() => document.fonts.ready.then(() => document.fonts.check('16px "Quicksand Variable"', 'ğşİ'))))
    if (process.env.RESIM) await s.screenshot({ path: `${process.env.RESIM}/cevrimdisi-${en}.png` })
    await c.setOffline(false)
    await s.getByRole('button', { name: 'Google ile giriş yap' }).waitFor({ timeout: 8000 })
  }

  // Yeni sürüm: haber çıkar, sayfa kendiliğinden yenilenmez, yazılan durur; "Yenile" yeni sürüme geçirir
  assert.equal(await s.locator('.surum-seridi').count(), 0)
  await s.getByRole('button', { name: 'E-posta ve şifreyle gir' }).click()
  await s.getByLabel('E-posta').fill('yarim')
  yeniSurum = true
  await s.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update())
  await s.getByText('Yeni sürüm hazır').waitFor({ timeout: 8000 })
  if (process.env.RESIM) await s.screenshot({ path: process.env.RESIM + '/surum-360.png' })
  await s.waitForTimeout(1500)
  assert.equal(await s.getByLabel('E-posta').inputValue(), 'yarim')
  assert.equal(await s.locator('meta[name=yeni]').count(), 0)
  await s.getByRole('button', { name: 'Yenile' }).click()
  await s.locator('meta[name=yeni]').waitFor({ state: 'attached', timeout: 8000 })
  await s.getByRole('button', { name: 'Google ile giriş yap' }).waitFor()
  assert.equal(await s.locator('.surum-seridi').count(), 0)
  await s.waitForFunction(async () => (await caches.keys()).sort().join() === 'akvaryum-site-yenisurum,baska-site', null, { timeout: 5000 })
  console.log('Yayın sürümü temiz:', dosyalar.length, 'dosya')
} finally {
  await tarayici.close()
  sunucu.close()
  rmSync(cikti, { recursive: true, force: true })
}
