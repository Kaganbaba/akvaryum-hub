import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const SAHTE = fileURLToPath(new URL('./sahte/baglanti.ts', import.meta.url)).replaceAll('\\', '/')

/** Konumu ve çekim tarihi olan gerçek bir EXIF bölümü ekler. */
export function exifEkle(jpeg, tarih = '2026:05:12 10:30:00') {
  const b = Buffer.alloc(200)
  const giris = (o, etiket, tip, adet, deger) => { b.writeUInt16LE(etiket, o); b.writeUInt16LE(tip, o + 2); b.writeUInt32LE(adet, o + 4); b.writeUInt32LE(deger, o + 8) }
  b.write('II'); b.writeUInt16LE(42, 2); b.writeUInt32LE(8, 4)
  b.writeUInt16LE(2, 8); giris(10, 0x8769, 4, 1, 40); giris(22, 0x8825, 4, 1, 80)
  b.writeUInt16LE(1, 40); giris(42, 0x9003, 2, 20, 110)
  b.writeUInt16LE(1, 80); giris(82, 0x001d, 2, 11, 140)
  b.write(tarih + '\0', 110); b.write('2026:05:12\0', 140)
  const govde = Buffer.concat([Buffer.from('Exif\0\0'), b])
  const bas = Buffer.from([0xff, 0xe1, 0, 0]); bas.writeUInt16BE(govde.length + 2, 2)
  return Buffer.concat([jpeg.subarray(0, 2), bas, govde, jpeg.subarray(2)])
}

/** Sitenin Firebase bağlantısı yerine sahte giriş ve veriyi koyar. Canlı projeye hiç ulaşılmaz. */
const sahteBaglanti = {
  name: 'sahte-baglanti',
  enforce: 'pre',
  resolveId: (ad) => (/(^|\/)baglanti$/.test(ad) ? SAHTE : undefined),
}

export async function ortamKur(port = 5199) {
  const sunucu = await createServer({ plugins: [sahteBaglanti], server: { port, strictPort: true, open: false, hmr: false }, logLevel: 'silent', cacheDir: `node_modules/.vite-test-${port}` })
  await sunucu.listen()
  const KOK = `http://localhost:${port}/#`
  const tarayici = await chromium.launch({ channel: 'chrome' })
  const hatalar = []

  // Sayfa modülleri bir kez ısıtılır ki testler ilk derlemeyi beklemesin.
  const isit = await tarayici.newPage()
  await isit.goto(KOK + '/')
  await isit.getByRole('button', { name: 'Google ile giriş yap' }).waitFor({ timeout: 40000 })
  const resim = async (g, y, renk) =>
    Buffer.from(await isit.evaluate(([g, y, renk]) => {
      const t = Object.assign(document.createElement('canvas'), { width: g, height: y })
      const c = t.getContext('2d')
      c.fillStyle = '#000'; c.fillRect(0, 0, g, y)
      c.fillStyle = renk; c.beginPath(); c.ellipse(g / 2, y / 2, g * 0.36, y * 0.2, 0, 0, 7); c.fill()
      c.fillStyle = '#fff'; c.fillRect(g * 0.14, y * 0.46, g * 0.02, y * 0.08); c.fillRect(g * 0.84, y * 0.46, g * 0.02, y * 0.08)
      return t.toDataURL('image/jpeg', 0.9).split(',')[1]
    }, [g, y, renk]), 'base64')
  // Açık tema görseli gibi: saydam zeminli PNG
  const saydam = Buffer.from(await isit.evaluate(() => {
    const t = Object.assign(document.createElement('canvas'), { width: 1600, height: 1200 })
    const c = t.getContext('2d')
    c.fillStyle = '#e0447c'; c.beginPath(); c.ellipse(800, 600, 560, 240, 0, 0, 7); c.fill()
    return t.toDataURL('image/png').split(',')[1]
  }), 'base64')
  const dosya = (name, buffer) => ({ name, mimeType: 'image/jpeg', buffer })
  const foto = {
    kart: dosya('kart.jpg', await resim(1600, 1200, '#2aa8ff')),
    genis: dosya('genis.jpg', await resim(3200, 1800, '#ff9a3c')),
    acik: { name: 'acik.png', mimeType: 'image/png', buffer: saydam },
    orijinal: dosya('orijinal.jpg', exifEkle(await resim(1200, 900, '#58c07a'))),
  }
  await isit.close()

  async function ac({ en = 1280, boy = 850, tema = 'koyu', rol = 'admin', ...ek } = {}) {
    const b = await tarayici.newContext({ viewport: { width: en, height: boy }, ...ek })
    b.setDefaultTimeout(8000)
    b.setDefaultNavigationTimeout(30000) // Birçok sayfa aynı anda açılırken ilk yükleme yavaş olabilir.
    await b.addInitScript(([t, r]) => {
      if (!localStorage.getItem('akvaryum.tema')) localStorage.setItem('akvaryum.tema', t)
      if (r && !sessionStorage.getItem('girildi')) { sessionStorage.setItem('sahte.oturum', r === 'admin' ? 'ana@ornek.test' : 'uye@ornek.test'); sessionStorage.setItem('girildi', '1') }
    }, [tema, rol])
    const s = await b.newPage()
    s.on('console', (m) => m.type() === 'error' && hatalar.push(`konsol: ${m.text().slice(0, 300)}`))
    // Kaspersky açılan her sayfaya kendi kodunu ekler; siteyle ilgisi yoktur.
    s.on('request', (q) => !/^(https?:\/\/localhost:|ws:\/\/localhost:|data:|blob:|https?:\/\/[\w.-]+\.kaspersky-labs\.com\/)/.test(q.url()) && hatalar.push(`dış istek: ${q.url()}`))
    s.on('pageerror', (e) => hatalar.push(`sayfa hatası: ${e.message}`))
    return s
  }
  return { KOK, tarayici, foto, ac, hatalar, kapat: async () => { await tarayici.close(); await sunucu.close() } }
}

/** Testin kendi geçici veritabanını doğrudan doldurur. */
export const doldur = (s, veri) =>
  s.evaluate(async (veri) => {
    const { YerelDepo } = await import('/testler/sahte/yerelDepo.ts')
    const { fotoIsle } = await import('/src/veri/fotoIsle.ts')
    const d = new YerelDepo()
    const an = (n) => new Date(Date.now() - n * 6e4).toISOString()
    for (const [id, b64] of Object.entries(veri.fotolar ?? {})) {
      const f = await fotoIsle(await (await fetch(`data:image/jpeg;base64,${b64}`)).blob(), undefined, id === 'acik' ? '#fff' : undefined)
      await d.fotoKoy({ id, olusturma: an(0), guncelleme: an(0), genislik: f.genislik, yukseklik: f.yukseklik }, f.buyuk, f.kucuk)
    }
    let n = 1
    for (const [tablo, l] of Object.entries(veri)) if (tablo !== 'fotolar') await d.uygula(l.map((k) => ({ tablo, koy: { olusturma: an(n), guncelleme: an(n++), ...k } })))
    await d.kapat()
  }, veri)
