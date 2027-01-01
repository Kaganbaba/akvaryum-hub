// Bütün sayfaları dolu ve boş hâlde, dört ekran boyunda denetler.
// node testler/gorunum-denetimi.mjs [ekran görüntüsü klasörü]
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { doldur, ortamKur } from './yardimci.mjs'

const cikti = process.argv[2] ?? 'test-results'
mkdirSync(cikti, { recursive: true })
const { KOK, foto, ac, hatalar, kapat } = await ortamKur(5197)
const b64 = (f) => f.buffer.toString('base64')
const t = new Date()
const BUGUN = { yil: t.getFullYear(), ay: t.getMonth() + 1, gun: t.getDate() }
const VERI = {
  fotolar: { a: b64(foto.kart), b: b64(foto.genis), c: b64(foto.orijinal), acik: b64(foto.acik) },
  kartlar: [
    { id: 'k1', turId: 'lepistes', ad: 'Çok Uzun İsimli Gökkuşağı Balığı', cesit: 'Elektro Blue', cinsiyet: { deger: 'erkek', tahmini: true }, evre: 'yetiskin', gelis: 'alinma', gelisTarihi: { yil: 2026, ay: 5, tahmini: true }, yerId: 'y1', esIds: ['k2', 'k5'], esAdlari: [{ id: 'x9', ad: 'Gökçe' }], yildiz: true, renkDesen: 'Yılan derisi desenli', saglik: [{ tarih: { yil: 2026, ay: 8, gun: 2 }, metin: 'Kuyruğunda küçük bir yırtık vardı, iyileşti.' }], gorsel: { fotoId: 'a', yapayZeka: true }, orijinal: { fotoId: 'c', tarih: { yil: 2026, ay: 5, gun: 12 } }, galeri: [{ fotoId: 'b', tarih: { yil: 2026, ay: 9 } }] },
    { id: 'k2', turId: 'lepistes', ad: 'Ayla', nereden: 'Eski Akvaryumcu', cinsiyet: { deger: 'disi' }, hat: 'ozel', esId: 'k1', gelisTarihi: BUGUN, gorsel: { fotoId: 'b' }, hastaliklar: [{ id: 's1', baslik: 'Beyaz benek', suruyor: true, baslangic: BUGUN, belirtiler: 'Küçük beyaz noktalar', tedaviBilinmiyor: true, fotolar: [{ fotoId: 'c' }] }, { id: 's2', baslik: 'Kuyruk erimesi', baslangic: { yil: 2026, ay: 3 } }], anneAd: { id: 'x1', ad: 'Pamuk', vefat: true, tahmini: true }, yavruAdlari: [{ id: 'x2', ad: 'Cimcime' }] },
    { id: 'k5', turId: 'lepistes', ad: 'Pembe', nereden: 'Eski Akvaryumcu', cinsiyet: { deger: 'disi' }, evre: 'genc', hat: 'ozel', esIds: ['k1'], gelisTarihi: BUGUN, gorsel: { fotoId: 'a' }, gorselAcik: { fotoId: 'acik', yapayZeka: true } },
    { id: 'k3', turId: 'lepistes', evre: 'yavru', gelis: 'dogum', anneId: { deger: 'k2', tahmini: true } },
    { id: 'k4', turId: 'lepistes', ad: 'Işık', yerId: 'y1', gelisTarihi: { yil: 2025, ay: 3, gun: 12 }, gorsel: { fotoId: 'a' }, hastaliklar: [{ id: 's3', baslik: 'Mantar', baslangic: { yil: 2026, ay: 10, gun: 20 } }], vefat: { tarih: { yil: 2026, ay: 11, gun: 4 }, saglikId: 's3', sebep: { deger: 'Mantar', tahmini: true } } },
  ],
  gruplar: [
    { id: 'g1', turId: 'neon', adet: 24, gorsel: { fotoId: 'c' } },
    { id: 'g2', turId: 'neon', ad: 'Neon Kardinal', gorsel: { fotoId: 'a' }, alimlar: [{ id: 'a', yerId: 'y1', adet: 4, tarih: { yil: 2026, ay: 8 } }, { id: 'b', adet: 3 }], kayiplar: [{ id: 'k', adet: 1, tarih: { yil: 2026, ay: 12 }, sebep: { deger: 'Yaşlılık', tahmini: true }, alimId: 'a' }, { id: 'l', adet: 1, tarih: BUGUN }] },
    { id: 'g3', turId: 'karides', ad: 'Kiraz', cesit: 'Kırmızı', hat: 'yari-renkli', alimlar: [{ id: 'a', adet: 5 }], kayiplar: [{ id: 'k', adet: 5 }] },
  ],
  yerler: [{ id: 'y1', ad: 'Çok Uzun Adlı Mahalle Akvaryumcusu', not: 'Köşedeki dükkan.' }, { id: 'y2', ad: 'Çok Uzun Adlı Mahalle Akvaryumcusu' }],
  bitkiler: [{ id: 'b1', ad: 'Java eğreltisi', bilimselAd: 'Microsorum pteropus', konum: 'orta', isik: 'az', gorsel: { fotoId: 'c' } }],
  gunluk: [
    { id: 'sy1', tur: 'sayim', sayimTuru: 'akvaryum', sayimNo: 1, tarih: BUGUN, kartIds: ['g1', 'g2'], metin: 'Işıklar açıkken sayıldı.', sayimlar: [{ turId: 'neon', adet: 28, yaklasik: true }, { turId: 'karides', adet: 20, satirlar: [{ id: 'a', ad: 'Kırmızı', renk: '#e5484d', adet: 12 }, { id: 'b', ad: 'Mavi', renk: '#3b82f6', adet: 5 }, { id: 'c', ad: 'Siyah', renk: '#2b2f36', adet: 3 }] }] },
    { id: 'sy2', tur: 'sayim', sayimTuru: 'neon', sayimNo: 1, tarih: { yil: 2026, ay: 12, gun: 1 }, sayimlar: [{ turId: 'neon', adet: 31 }] },
    { id: 'n1', tur: 'su', tarih: { yil: 2026, ay: 12, gun: 28 }, litre: 20, metin: 'Filtre süngeri de yıkandı.', fotolar: [{ fotoId: 'b' }] },
    { id: 'n2', tur: 'olum', tarih: { yil: 2026, ay: 11, gun: 4 }, metin: 'Işık vefat etti.', kartIds: ['k4', 'k1'] },
    ...['temizlik', 'yeni', 'yavru', 'dekor', 'ekipman', 'bitki', 'saglik', 'not'].map((tur, i) => ({ id: `n${i + 3}`, tur, tarih: { yil: 2026, ay: 10 }, metin: 'Kısa bir not.' })),
  ],
  duyurular: [
    { id: 'd1', baslik: 'Akvaryuma yeni bir üye katıldı: Çok Uzun İsimli Gökkuşağı Balığı', metin: 'Yılan derisi desenli bir erkek lepistes.', kapak: { fotoId: 'a' }, kartId: 'k1' },
    { id: 'd2', baslik: 'Yılbaşı bakımı', sabit: true },
  ],
  olaylar: [{ id: 'o1', tarih: { yil: 2024, ay: 6 }, baslik: 'Kuruluş', metin: 'İlk su dolduruldu.' }, { id: 'o2', tarih: { yil: 2025 }, baslik: 'İlk lepistesler' }],
  ayarlar: [{ id: 'site', hikaye: 'Küçük bir cam kutuyla başladı.', sahip: 'Deneme Sahibi', kurulus: { yil: 2024, ay: 6, gun: 1 } }],
}
const DOLU = ['/', '/baliklar', '/baliklar/lepistes', '/bitkiler', '/gunluk', '/duyurular', '/guncellemeler', '/guncellemeler/1.0.0', '/ayarlar', '/kart/k1', '/kart/k2', '/kart/k4', '/kart/k5', '/kart/g1', '/kart/g2', '/kart/g3', '/kart/b1', '/olmayan',
  '/yonetim', '/yonetim/liste/kartlar', '/yonetim/turler', '/yonetim/yerler', '/yonetim/gunluk-ayarlari', '/yonetim/ana-sayfa', '/yonetim/kullanicilar', '/yonetim/cop', '/yonetim/yedek',
  '/yonetim/duzenle/kart/k2', '/yonetim/duzenle/kart/k4', '/yonetim/duzenle/gunluk/n1', '/yonetim/duzenle/gunluk/sy1', '/yonetim/ekle/grup', '/yonetim/duzenle/grup/g2', '/yonetim/ekle/bitki', '/yonetim/ekle/duyuru']
const BOS = ['/', '/baliklar', '/bitkiler', '/gunluk', '/duyurular', '/yonetim/ekle/kart']

async function olc(s) {
  // Bütün görseller çözülene kadar beklenir
  await s.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth) && !document.querySelector('[role=status][aria-label="Yükleniyor"]'), null, { timeout: 8000 })
  return s.evaluate(() => {
    const r = []
    const kok = document.documentElement
    if (kok.scrollWidth > kok.clientWidth) r.push(`taşma ${kok.scrollWidth}>${kok.clientWidth}`)
    const d = document.querySelector('dialog[open]')
    if (d && d.scrollWidth > d.clientWidth) r.push('pencerede taşma')
    const alan = d ?? document
    // Sayfanın sonunda alt bilgi sabit çubukların altında kalmaz, kaydet çubuğu son alanı kapatmaz.
    if (!d && kok.scrollHeight - innerHeight > 4) {
      scrollTo(0, kok.scrollHeight)
      const k = (e) => e?.getBoundingClientRect()
      const ust = (a, b) => a && b && a.width && b.width && a.left < b.right && b.left < a.right && a.top < b.bottom - 1 && b.top < a.bottom - 1
      for (const c of ['.alt-menu', '.ekle-dugmesi', '.form-altlik']) for (const son of document.querySelectorAll('.alt-bilgi p > span, .alt-bilgi a')) if (ust(k(son), k(document.querySelector(c)))) r.push(`alt bilgi ${c} altında`)
      const cubuk = document.querySelector('.form-altlik')
      if (cubuk && k(cubuk).top < k(cubuk.previousElementSibling).bottom) r.push('çubuk son alanı kapatıyor')
      scrollTo(0, 0)
    }
    const sahne = d?.querySelector('.sahne-ic')?.getBoundingClientRect()
    if (sahne && (Math.abs(sahne.width / sahne.height - 4 / 3) > 0.01 || sahne.right > innerWidth)) r.push('görsel 4:3 değil')
    for (const e of alan.querySelectorAll('a,button,select,input:not([type=checkbox],[type=radio],[type=file]),label:has(input)')) {
      const k = e.getBoundingClientRect()
      const ad = (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 40)
      if (k.width && !e.closest('dd') && (k.height < 43.5 || k.width < 43.5) && !(e.type === 'range')) r.push(`küçük ${Math.round(k.width)}x${Math.round(k.height)} ${ad}`)
      if (e.matches('a,button') && !ad) r.push(`adsız düğme ${e.outerHTML.slice(0, 80)}`)
    }
    for (const e of alan.querySelectorAll('a span,a,button,h1,h2,h3')) {
      const m = e.childNodes.length === 1 && e.firstChild.nodeType === 3 && e.textContent.trim()
      if (!m || /\s/.test(m)) continue
      const a = document.createRange()
      a.selectNodeContents(e)
      if (new Set([...a.getClientRects()].map((k) => Math.round(k.top))).size > 1) r.push(`bölünen kelime ${m}`)
    }
    // Kısa bilgi, satırda yer varken bölünmez.
    for (const e of alan.querySelectorAll('.alanlar > :not(.genis) > dd')) {
      const dl = e.closest('.alanlar')
      for (const y of [e, ...e.querySelectorAll('a,button')]) {
        const a = document.createRange()
        a.selectNodeContents(y)
        if (y === e && e.querySelector('a,button,ul')) continue
        // Yalnızca yazıya bakılır; yanındaki küçük simge başka hizadadır.
        const yazi = document.createTreeWalker(y, NodeFilter.SHOW_TEXT)
        const ustler = new Set()
        while (yazi.nextNode()) { const b = document.createRange(); b.selectNodeContents(yazi.currentNode); for (const k of b.getClientRects()) ustler.add(Math.round(k.top)) }
        if (ustler.size < 2) continue
        y.style.whiteSpace = 'nowrap'
        const en = a.getBoundingClientRect().width
        y.style.whiteSpace = ''
        if (en <= dl.clientWidth) r.push(`gereksiz bölünme ${y.textContent.slice(0, 40)}`)
      }
    }
    // Metin kontrastı (WCAG AA). Görsel ve parıltı üstündekiler ayrıca tema renkleriyle ölçülür.
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const renk = (x) => { c.clearRect(0, 0, 1, 1); c.fillStyle = x; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data] }
    const isik = (p) => { const [x, y, z] = p.map((n) => ((n /= 255) <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)); return 0.2126 * x + 0.7152 * y + 0.0722 * z }
    for (const e of alan.querySelectorAll('p,span,a,button,h1,h2,h3,dt,dd,label,li')) {
      if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || !e.checkVisibility() || e.closest(':disabled,[popover]:not(:popover-open),.sahne,.eser,.sr-only,option')) continue
      let zemin = null
      for (let u = e; u && !zemin; u = u.parentElement) { const z = renk(getComputedStyle(u).backgroundColor); if (z[3] > 250) zemin = z }
      zemin ??= renk(getComputedStyle(kok).backgroundColor)
      const [a, b] = [isik(renk(getComputedStyle(e).color)), isik(zemin)].sort((p, q) => q - p)
      const oran = (a + 0.05) / (b + 0.05)
      if (oran < 4.5) r.push(`kontrast ${oran.toFixed(2)} "${e.textContent.trim().slice(0, 30)}"`)
    }
    return r
  })
}

async function gez(en, boy, dolu) {
  const s = await ac({ en, boy, reducedMotion: 'reduce' })
  const yollar = dolu ? DOLU : BOS
  await s.goto(KOK + '/')
  await s.locator('main').waitFor()
  if (dolu) { await doldur(s, VERI); await s.reload(); await s.locator('main').waitFor() }
  for (const yol of yollar) {
    await s.goto(KOK + yol)
    await s.waitForTimeout(120)
    const ad = `${en}-${dolu ? 'dolu' : 'bos'}${yol.replaceAll('/', '_')}`
    try { (await olc(s)).forEach((x) => hatalar.push(`${ad}: ${x}`)) } catch (h) { hatalar.push(`${ad}: ${h.message.slice(0, 120)}`) }
    await s.screenshot({ path: join(cikti, `${ad}.png`), fullPage: !yol.startsWith('/kart') })
  }
  await s.context().close()
}

/** Metin renkleri, sayfa parıltısının en güçlü noktasında da okunmalı. */
async function renkKontrasti() {
  const s = await ac()
  await s.goto(KOK + '/')
  await s.locator('main').waitFor()
  const l = await s.evaluate(() => {
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const st = getComputedStyle(document.documentElement)
    const v = (a) => { c.fillStyle = st.getPropertyValue(a).trim(); c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3) }
    const isik = (p) => { const [x, y, z] = p.map((n) => ((n /= 255) <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)); return 0.2126 * x + 0.7152 * y + 0.0722 * z }
    const g = parseFloat(st.getPropertyValue('--ton-guc')) / 100
    return ['--yazi', '--yazi-2', '--vurgu', '--tehlike'].flatMap((y) => ['buz', 'turkuaz', 'yesil', 'amber', 'mercan', 'gumus', 'notr'].map((t) => {
      const [a, b] = [isik(v(y)), isik(v(`--t-${t}`).map((x, i) => x * g + v('--zemin')[i] * (1 - g)))].sort((p, q) => q - p)
      return [`${y} / ${t}`, (a + 0.05) / (b + 0.05)]
    }))
  })
  l.filter((x) => x[1] < 4.5).forEach((x) => hatalar.push(`parıltı üstünde kontrast ${x[0]} ${x[1].toFixed(2)}`))
  await s.context().close()
}

const isler = [renkKontrasti(), gez(360, 740, false), gez(1440, 900, false)]
for (const [g, y] of [[360, 740], [768, 1024], [1024, 768], [1440, 900]]) isler.push(gez(g, y, true))
for (const x of await Promise.allSettled(isler)) if (x.status === 'rejected') hatalar.push(String(x.reason).slice(0, 300))
await kapat()
const tekil = [...new Set(hatalar)]
console.log(tekil.length ? tekil.join('\n') : 'Görünümde sorun yok')
process.exit(tekil.length ? 1 : 0)
