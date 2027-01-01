// Siteyi gerçek tarayıcıda uçtan uca dener. Kendi portunda ve geçici profillerde çalışır, senin verine dokunmaz.
// node testler/site-denetimi.mjs [bölüm adı]
import assert from 'node:assert/strict'
import { doldur, ortamKur } from './yardimci.mjs'

const { KOK, foto, ac, hatalar, kapat } = await ortamKur()
const metin = (s, sec) => s.locator(sec).innerText()
const alan = (s, ad) => s.getByRole('group', { name: ad, exact: true })
const GOOGLE = 'Google ile giriş yap'
const profil = async (s, ad) => {
  await sec(s, 'Profil menüsü')
  // Menü açılırken yapılan deneme tıklaması sayfaya ulaşmayabilir; hareketin bitmesi beklenir.
  await s.locator('#profil-menusu').evaluate((m) => Promise.all(m.getAnimations().map((a) => a.finished)))
  await s.locator('#profil-menusu').getByText(ad, { exact: true }).click()
}
const kartAdi = (s) => s.locator('#kart-adi')
const kaydet = (s) => s.getByRole('button', { name: 'Kaydet', exact: true }).click()
const sec = (s, ad) => s.getByRole('button', { name: ad, exact: true }).click()
const kart = (s, ad) => s.locator('article a', { hasText: ad })
const pencere = (s, ad) => s.getByRole('dialog', { name: ad })
const nufusSayisi = async (s) => (await metin(s, 'h1 + p')).split('\n')[0]

async function kartEkle(s, { ad, tur = 'Lepistes', oncesi } = {}) {
  await s.goto(KOK + '/yonetim/ekle/kart')
  await sec(s, tur)
  if (ad) await s.getByLabel('Adı', { exact: true }).fill(ad)
  await oncesi?.()
  await kaydet(s)
  await kartAdi(s).waitFor()
}

const bolumler = {
  async telefon() {
    const s = await ac({ en: 360, boy: 740, rol: null, hasTouch: true, isMobile: true })
    await s.goto(KOK + '/baliklar')
    assert.equal(await s.locator('nav').count(), 0, 'girişsiz içerik görünmemeli')
    await sec(s, GOOGLE)
    await s.getByText('Akvaryum henüz boş').waitFor()
    assert.equal(await s.locator('article').count(), 0, 'site boş açılmalı')
    assert.equal(await nufusSayisi(s), '-')

    await s.getByRole('link', { name: 'İlk balığını ekle' }).click()
    await kaydet(s)
    await s.getByText('Tür seçmelisin.').waitFor()
    await sec(s, 'Lepistes')
    await s.getByLabel('Çeşidi / hattı').fill('Elektro Blue')
    // 16:9 fotoğraf kırpma penceresini açar
    await alan(s, 'Kart görseli').locator('input[type=file]').first().setInputFiles(foto.genis)
    await pencere(s, 'Fotoğrafı kırp').getByRole('button', { name: 'Tamamını sığdır' }).click()
    await sec(s, 'Kullan')
    await alan(s, 'Kart görseli').getByRole('img', { name: 'Seçilen fotoğraf' }).waitFor()
    await alan(s, 'Kart görseli').getByLabel('Yapay zekayla düzenlendi').check()
    // EXIF tarihi öneri olarak gelir
    await alan(s, 'Orijinal fotoğraf').locator('input[type=file]').first().setInputFiles(foto.orijinal)
    await alan(s, 'Orijinal fotoğraf').getByLabel('Yıl').waitFor()
    assert.equal(await alan(s, 'Orijinal fotoğraf').getByLabel('Gün').inputValue(), '12')
    await s.getByRole('button', { name: /çekim tarihini kullan/ }).click()

    // Yarım kalan form taslak olarak geri gelir
    await s.getByText('Taslak kaydedildi').waitFor()
    await s.waitForTimeout(350)
    await s.reload()
    await s.getByText('Yarım kalan taslağın açıldı.').waitFor()
    assert.equal(await s.getByLabel('Çeşidi / hattı').inputValue(), 'Elektro Blue')
    await kaydet(s)
    await kartAdi(s).waitFor()
    assert.equal(await kartAdi(s).innerText(), 'Elektro Blue')
    await s.getByText('12 May 2026', { exact: true }).first().waitFor()
    await s.reload()
    await kartAdi(s).waitFor()

    // Saklanan dosyalarda gizli bilgi kalmamalı; oran 4:3 olmalı
    const dosyalar = await s.evaluate(async () => {
      const { YerelDepo } = await import('/testler/sahte/yerelDepo.ts')
      const d = new YerelDepo()
      const v = await d.oku()
      const r = []
      for (const f of v.fotolar) for (const boy of ['buyuk', 'kucuk']) {
        const b = await d.fotoOku(f.id, boy)
        const i = await createImageBitmap(b)
        r.push({ boy, exif: (await b.text()).includes('Exif'), g: i.width, y: i.height })
      }
      return r
    })
    assert.equal(dosyalar.length, 4, 'iki fotoğrafın ikişer boyu')
    for (const d of dosyalar) assert.ok(!d.exif && Math.abs(d.g / d.y - 4 / 3) < 0.01 && Math.max(d.g, d.y) <= (d.boy === 'buyuk' ? 2560 : 800), JSON.stringify(d))

    // Düzenle, sil, çöpten geri al
    await s.locator('dialog').getByRole('link', { name: 'Düzenle' }).click()
    await s.getByLabel('Adı', { exact: true }).fill('Şimşek')
    await kaydet(s)
    await s.locator('#kart-adi', { hasText: 'Şimşek' }).waitFor()
    await s.locator('dialog').getByRole('button', { name: 'Sil', exact: true }).click()
    await pencere(s, 'Kartı sil').getByText('Vefat etti”yi kullan').waitFor()
    await pencere(s, 'Kartı sil').getByRole('button', { name: 'Sil', exact: true }).click()
    await s.locator('dialog').first().waitFor({ state: 'detached' })
    await s.goto(KOK + '/duyurular')
    await s.getByText('Henüz duyuru yok').waitFor()
    await s.goto(KOK + '/gunluk')
    await s.getByText('Günlük henüz boş').waitFor()
    await s.goto(KOK + '/yonetim/cop')
    await s.getByText('30 gün kaldı').waitFor()
    await s.getByRole('main').getByRole('button', { name: 'Geri al' }).click()
    await s.goto(KOK + '/baliklar')
    await kart(s, 'Şimşek').waitFor()
    assert.equal(await nufusSayisi(s), '1')
  },

  async aile() {
    const s = await ac()
    await s.goto(KOK + '/')
    await kartEkle(s, { ad: 'Ayla', oncesi: () => sec(s, 'Dişi') })
    await kartEkle(s, {
      ad: 'Bora',
      oncesi: async () => {
        await sec(s, 'Erkek')
        await s.locator('label', { hasText: /^Eşi/ }).locator('select').selectOption({ label: 'Ayla' })
        await s.getByLabel('Renk ve desen').fill('Yılan derisi desenli')
        await s.getByLabel('Duyuru yayınla').check()
        await s.getByLabel('Günlüğe ekle').check()
        assert.equal(await s.getByLabel('Duyuru metni').inputValue(), 'Yılan derisi desenli bir erkek lepistes.')
      },
    })
    await s.locator('dialog dd a', { hasText: 'Ayla' }).click()
    await s.locator('#kart-adi', { hasText: 'Ayla' }).waitFor()
    await s.locator('dialog dd a', { hasText: 'Bora' }).waitFor() // karşılıklı

    await kartEkle(s, {
      ad: 'Minik',
      oncesi: async () => {
        await sec(s, 'Yavru')
        await sec(s, 'Doğumla')
        await s.getByLabel(/Annesi/).selectOption({ label: 'Ayla' })
        assert.ok(!(await s.getByLabel(/Babası/).innerText()).includes('Ayla'), 'dişi baba listesinde olmamalı')
      },
    })
    await s.getByText('(Tahmini)').first().waitFor()
    await s.locator('dialog dd a', { hasText: 'Ayla' }).click()
    await s.locator('dialog dd a', { hasText: 'Minik' }).waitFor() // yavruları otomatik

    await s.goto(KOK + '/duyurular')
    await s.getByText('Akvaryuma yeni bir üye katıldı: Bora').waitFor()
    await s.waitForTimeout(500)
    assert.equal(await s.locator('article').count(), 1, 'yalnızca işaretlenen duyurulur')
    await s.goto(KOK + '/baliklar')
    assert.equal(await nufusSayisi(s), '3')

    await kart(s, 'Bora').click()
    await s.getByRole('button', { name: 'Vefat etti' }).click()
    await pencere(s, 'Vefat etti').getByRole('button', { name: 'Kaydet' }).click()
    await s.locator('dialog dd', { hasText: 'Bilinmiyor' }).waitFor()
    await s.locator('dialog dd a', { hasText: 'Ayla' }).waitFor() // eş korunur
    await s.keyboard.press('Escape')
    await s.locator('dialog').waitFor({ state: 'detached' })
    assert.equal(await nufusSayisi(s), '2')
    await s.locator('.anisina-bolum article', { hasText: 'Bora' }).waitFor()
    await s.goto(KOK + '/gunluk')
    await s.getByText('Bora vefat etti.').waitFor()
    await sec(s, 'Ölüm')
    assert.equal(await s.locator('main li h3').count(), 1)
    await s.goto(KOK + '/')
    await s.getByText('Yetişkin. Erkek 0, dişi 1, yavru 1').waitFor()

    // Süzme ve Türkçe arama
    await s.goto(KOK + '/baliklar/lepistes')
    await sec(s, 'Yavru')
    await kart(s, 'Ayla').waitFor({ state: 'detached' })
    await sec(s, 'Hepsi')
    await s.getByLabel('Kartlarda ara').fill('AYLA')
    await kart(s, 'Minik').waitFor({ state: 'detached' })
    await kart(s, 'Ayla').waitFor()
  },

  async buyutme() {
    const s = await ac({ acceptDownloads: true })
    await s.goto(KOK + '/')
    await doldur(s, {
      fotolar: { f1: foto.kart.buffer.toString('base64'), f2: foto.orijinal.buffer.toString('base64'), f3: foto.kart.buffer.toString('base64') },
      kartlar: [{ id: 'k1', turId: 'lepistes', ad: 'Işıl', gorsel: { fotoId: 'f1', yapayZeka: true }, orijinal: { fotoId: 'f2', tarih: { yil: 2026, ay: 5, gun: 12 } }, galeri: [{ fotoId: 'f3' }] }, { id: 'k2', turId: 'lepistes', ad: 'Orijinalsiz', gorsel: { fotoId: 'f1' } }],
      duyurular: [{ id: 'd1', baslik: 'Merhaba' }],
    })
    await s.goto(KOK + '/baliklar')
    await s.reload()
    await kart(s, 'Işıl').click()
    await s.getByText('Yapay zekayla düzenlendi').waitFor()
    await sec(s, 'Orijinal fotoğraf')
    await s.getByRole('button', { name: 'Kart görseli' }).waitFor()
    assert.equal(await s.locator('.sahne-ic > div').getAttribute('aria-hidden'), 'false')
    await sec(s, 'Fotoğrafı büyüt')
    const b = s.locator('.buyutme')
    await b.getByText('2 / 3').waitFor()
    const [inen] = await Promise.all([s.waitForEvent('download'), sec(s, 'İndir')])
    assert.equal(inen.suggestedFilename(), 'Isil_12-May-2026_orijinal.jpg')
    const olcek = () => b.locator('.buyutme-kutu').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a)
    await s.mouse.move(640, 420)
    await s.mouse.wheel(0, -400)
    assert.ok((await olcek()) > 2, 'tekerlek yakınlaştırmalı')
    await sec(s, 'Sonraki fotoğraf')
    await b.getByText('3 / 3').waitFor()
    assert.equal(await olcek(), 1)
    await s.mouse.move(500, 400); await s.mouse.down(); await s.mouse.move(700, 405, { steps: 4 }); await s.mouse.up()
    await b.getByText('2 / 3').waitFor()
    await s.mouse.click(20, 120) // boşluk kapatır
    await b.waitFor({ state: 'detached' })
    await sec(s, 'Fotoğrafı büyüt')
    await s.keyboard.press('Escape')
    await b.waitFor({ state: 'detached' })
    await kartAdi(s).waitFor()
    await sec(s, 'Fotoğrafı büyüt')
    await b.waitFor()
    await s.goBack() // geri tuşu önce fotoğrafı, sonra kartı kapatır
    await b.waitFor({ state: 'detached' })
    await kartAdi(s).waitFor()
    await s.goBack()
    await s.locator('dialog').waitFor({ state: 'detached' })
    await kart(s, 'Orijinalsiz').click()
    await kartAdi(s).waitFor()
    assert.equal(await s.getByRole('button', { name: 'Orijinal fotoğraf' }).count(), 0)

    // İndirme kapatılınca ve kullanıcı olarak
    await s.goto(KOK + '/yonetim/ana-sayfa')
    await s.getByLabel('Kullanıcılar fotoğrafları indirebilsin').uncheck()
    await profil(s, 'Çıkış yap')
    await s.evaluate(() => localStorage.setItem('sahte.google', 'uye@ornek.test'))
    await sec(s, GOOGLE)
    await s.getByLabel('1 yeni').first().waitFor()
    for (const yol of ['/', '/baliklar', '/bitkiler', '/gunluk', '/duyurular', '/kart/k1']) {
      await s.goto(KOK + yol)
      await s.waitForTimeout(500)
      const n = await s.getByRole('button', { name: /sil|düzenle|ekle|vefat|öne çıkar/i }).count() + await s.getByRole('link', { name: /düzenle|ekle|yaz|yönetim/i }).count()
      assert.equal(n, 0, `kullanıcı ${yol} sayfasında yönetim düğmesi görüyor`)
      if (yol === '/duyurular') await s.locator('article').getByText('Yeni', { exact: true }).waitFor()
    }
    await sec(s, 'Fotoğrafı büyüt')
    await b.waitFor()
    assert.equal(await s.getByRole('button', { name: 'İndir' }).count(), 0)
    await s.goto(KOK + '/yonetim')
    await s.getByText('Bu sayfa bulunamadı').waitFor()
    assert.equal(await s.getByLabel('1 yeni').count(), 0, 'görülen duyuru sayıdan düşer')
  },

  async onizleme() {
    const s = await ac({ en: 360, boy: 740, rol: 'uye' })
    await s.goto(KOK + '/')
    const kimlikler = Array.from({ length: 24 }, (_, n) => 'f' + n)
    const b64 = foto.orijinal.buffer.toString('base64')
    await doldur(s, { fotolar: Object.fromEntries(kimlikler.map((f) => [f, b64])), kartlar: kimlikler.map((f) => ({ id: 'k' + f, turId: 'lepistes', ad: f, gorsel: { fotoId: f } })) })
    await s.goto(KOK + '/baliklar')
    await s.reload()
    await s.locator('article img').first().waitFor()
    await s.waitForTimeout(600)
    const gelen = await s.locator('article img').count()
    assert.ok(gelen < 12, `ekrana uzak önizlemeler beklemeli: ${gelen}`)
    await s.getByText('f0', { exact: true }).scrollIntoViewIfNeeded()
    await s.locator('article', { hasText: /^f0/ }).locator('img').waitFor()
    for (let n = 0; n < 40; n++) { await s.mouse.wheel(0, 600); await s.waitForTimeout(40) }
    await s.waitForFunction(() => document.querySelectorAll('article img').length === 24)
  },

  async kapak() {
    const s = await ac({ en: 1440, boy: 900 })
    await s.goto(KOK + '/')
    const cizim = s.locator('.kapak > img')
    await cizim.waitFor()
    // Ad bir kez yazılır, biter, yenilenince yeniden oynamaz
    const kalem = s.locator('.kapak [data-yaziliyor]')
    await kalem.waitFor()
    await kalem.waitFor({ state: 'detached', timeout: 4000 })
    await s.reload()
    await cizim.waitFor()
    assert.equal(await kalem.count(), 0, 'oturumda bir kez oynar')
    const durgun = await ac({ reducedMotion: 'reduce' })
    await durgun.goto(KOK + '/')
    await durgun.locator('.kapak h1 svg').waitFor()
    assert.equal(await durgun.locator('[data-yaziliyor]').count(), 0, 'hareket azaltmada oynamaz')
    assert.equal(await s.getByRole('heading', { level: 1 }).getByRole('img', { name: 'akvaryum hub', exact: true }).count(), 1)
    assert.equal(await s.title(), 'akvaryum hub')
    const BOYLAR = [[1440, 900], [1024, 768], [1920, 1080], [1280, 640], [768, 1024], [360, 740]]
    const olc = (sec) => s.evaluate((sec) => {
      const r = (e) => { const k = document.querySelector(e).getBoundingClientRect(); return { l: k.left, t: k.top, r: k.right, b: k.bottom, w: k.width, h: k.height } }
      return { f: r(sec), k: r('.kapak'), h: r('.kapak h1 svg'), p: r('.kapak p'), tasma: document.documentElement.scrollWidth > innerWidth }
    }, sec)
    // Çizimin solundaki sekizde bir boştur; yazı oraya uzanabilir
    for (const [en, boy] of BOYLAR)
      for (const tema of ['koyu', 'acik']) {
        await s.setViewportSize({ width: en, height: boy })
        await s.evaluate((t) => (document.documentElement.dataset.tema = t), tema)
        const o = await olc('.kapak > img')
        const ad = `${en}x${boy} ${tema} ${JSON.stringify(o)}`
        assert.ok(!o.tasma && o.h.l >= 0 && o.h.r <= en, `yazı taşıyor ${ad}`)
        assert.ok(en >= 1024 ? Math.max(o.h.r, o.p.r) <= o.f.l + o.f.w * 0.125 : o.f.b <= o.h.t, `balıkla çakışıyor ${ad}`)
        if (process.env.GORUNTU && [1440, 1024, 768, 360].includes(en)) await s.screenshot({ path: `${process.env.GORUNTU}/cizim-${en}-${tema}.png` })
      }
    await s.setViewportSize({ width: 1440, height: 900 })
    await s.goto(KOK + '/yonetim/ana-sayfa')
    await sec(s, 'Kendi fotoğrafım')
    await s.goto(KOK + '/')
    await cizim.waitFor() // fotoğraf seçilmeden çizim kalır
    await s.goto(KOK + '/yonetim/ana-sayfa')
    await alan(s, 'Fotoğrafım').locator('input[type=file]').first().setInputFiles(foto.kart)
    await alan(s, 'Fotoğrafım').getByRole('img').waitFor()
    await s.goto(KOK + '/')
    await s.locator('.kapak-foto img').waitFor()
    for (const [en, boy] of BOYLAR)
      for (const tema of ['koyu', 'acik']) {
        await s.setViewportSize({ width: en, height: boy })
        await s.evaluate((t) => (document.documentElement.dataset.tema = t), tema)
        const o = await olc('.kapak-foto img')
        const ad = `${en}x${boy} ${tema} ${JSON.stringify(o)}`
        assert.ok(Math.abs(o.f.w / o.f.h - 4 / 3) < 0.02, `oran ${ad}`)
        assert.ok(o.f.l >= o.k.l - 1 && o.f.r <= o.k.r + 1 && o.f.t >= o.k.t - 1 && o.f.b <= o.k.b + 1, `kesiliyor ${ad}`)
        assert.ok(en >= 1024 ? Math.max(o.h.r, o.p.r) <= o.f.l : o.f.b <= o.h.t + 1, `yazıyla çakışıyor ${ad}`)
        if (process.env.GORUNTU && [1440, 360].includes(en)) await s.screenshot({ path: `${process.env.GORUNTU}/kapak-${en}-${tema}.png` })
      }
    await s.setViewportSize({ width: 1440, height: 900 })
    await s.goto(KOK + '/yonetim/ana-sayfa')
    await sec(s, 'Çizim')
    await s.goto(KOK + '/')
    await cizim.waitFor()
    await s.goto(KOK + '/yonetim/ana-sayfa')
    await sec(s, 'Kendi fotoğrafım')
    await alan(s, 'Fotoğrafım').getByRole('img').waitFor() // fotoğraf saklı kalır
  },

  async yonetim() {
    const s = await ac({ acceptDownloads: true })
    await s.goto(KOK + '/yonetim/turler')
    await sec(s, 'Tür ekle')
    await s.getByLabel('Adı').fill('Tetra')
    await pencere(s, 'Tür ekle').getByRole('button', { name: 'Kaydet' }).click()
    await s.goto(KOK + '/yonetim/ekle/grup')
    await sec(s, 'Tetra')
    await s.getByLabel('Adet').fill('12')
    await kaydet(s)
    await kartAdi(s).waitFor()
    await s.goto(KOK + '/baliklar')
    await s.getByRole('link', { name: 'Tetralar 12' }).waitFor()
    await s.goto(KOK + '/yonetim/turler')
    await s.locator('li', { hasText: 'Tetra' }).getByRole('button', { name: 'Sil' }).click()
    await s.getByText('Önce onları kaldır').waitFor()

    await s.goto(KOK + '/yonetim/ekle/gunluk')
    await s.getByLabel('Değişen su').fill('20')
    await s.locator('input[type=file][multiple]').setInputFiles([foto.kart, foto.orijinal])
    await s.getByRole('button', { name: 'Kırp' }).nth(1).waitFor()
    await kaydet(s)
    await s.getByText('Su değişimi, 20 litre').waitFor()
    await s.goto(KOK + '/yonetim/ekle/bitki')
    await s.getByLabel('Adı (zorunlu)').fill('Java eğreltisi')
    await kaydet(s)
    await kartAdi(s).waitFor()
    await s.goto(KOK + '/yonetim/ekle/duyuru')
    await s.getByLabel('Başlık (zorunlu)').fill('Sabit duyuru')
    await s.getByLabel('En üste sabitle').check()
    await kaydet(s)
    await s.getByText('Sabit', { exact: true }).waitFor()
    await s.goto(KOK + '/yonetim/ana-sayfa')
    // Alt bilgi: boşken ad ve tarih görünmez, kaydedilince her sayfada görünür
    assert.equal(await s.locator('footer p').count(), 0)
    assert.equal(await s.getByLabel('Ad soyad').inputValue(), 'Deneme Yönetici', 'kişinin kendi adı hazır gelir')
    await s.getByLabel('Ad soyad').fill('Deniz Kaya')
    await alan(s, 'Kuruluş').getByLabel('Yıl').selectOption('2024')
    await alan(s, 'Kuruluş').getByLabel('Ay').selectOption('12')
    await alan(s, 'Kuruluş').getByLabel('Gün').selectOption('31')
    await sec(s, 'Alt bilgiyi kaydet')
    await s.locator('footer').getByText('Kuruluş: 31 Ara 2024').waitFor()
    await s.locator('footer').getByText(`© 2024-${new Date().getFullYear()} Deniz Kaya. Tüm hakları saklıdır.`).waitFor()
    await s.getByLabel('Metin', { exact: true }).fill('Bir cam kutuyla başladı.')
    await sec(s, 'Hikâyeyi kaydet')
    await sec(s, 'Tarih ekle')
    await s.getByLabel('Başlık').fill('Kuruluş')
    await pencere(s, 'Önemli tarih').getByRole('button', { name: 'Kaydet' }).click()
    await pencere(s, 'Önemli tarih').waitFor({ state: 'detached' })
    await s.goto(KOK + '/')
    for (const t of ['Bugün', 'Bir cam kutuyla başladı.', 'Kuruluş', 'Sabit duyuru']) await s.getByText(t, { exact: true }).first().waitFor()

    // Yedek al, bozuk dosyayı reddet, tertemiz bir tarayıcıya geri yükle
    await s.goto(KOK + '/yonetim/yedek')
    const [yedek] = await Promise.all([s.waitForEvent('download'), sec(s, 'Yedeği indir')])
    assert.match(yedek.suggestedFilename(), /^akvaryum-yedek-\d{4}-\d\d-\d\d\.zip$/)
    const yol = await yedek.path()
    const t = await ac()
    await t.goto(KOK + '/yonetim/yedek')
    await t.locator('input[type=file]').setInputFiles({ name: 'x.zip', mimeType: 'application/zip', buffer: Buffer.from('bozuk') })
    await t.getByText('Bu dosya okunamadı').waitFor()
    await t.locator('input[type=file]').setInputFiles(yol)
    await t.getByText('1 grup, 1 bitki, 1 günlük kaydı, 1 duyuru ve 2 fotoğraf').waitFor()
    await sec(t, 'Değiştir ve yükle')
    await t.getByText('Yedek geri yüklendi.').waitFor()
    await t.goto(KOK + '/gunluk')
    await t.reload()
    await t.locator('.kucuk-foto img').nth(1).waitFor()
  },

  async giris() {
    const s = await ac({ rol: null, tema: 'acik' })
    await s.goto(KOK + '/')
    await s.getByRole('button', { name: GOOGLE }).waitFor()
    await s.locator('.giris-sahne > img').evaluate((i) => i.decode())
    for (const adim of ['acilis', 'izinsiz', 'sifre', 'unuttum']) {
      if (adim === 'sifre') await sec(s, 'E-posta ve şifreyle gir')
      if (adim === 'unuttum') await sec(s, 'Şifremi unuttum')
      if (adim === 'izinsiz') {
        await s.evaluate(() => localStorage.setItem('sahte.google', 'yabanci@ornek.test'))
        await sec(s, GOOGLE)
        await s.getByText('Bu siteye giriş iznin yok.').waitFor()
        assert.equal(await s.evaluate(() => sessionStorage.getItem('sahte.oturum')), null, 'hemen çıkış yapılmalı')
        assert.equal(await s.locator('nav').count(), 0)
      }
      for (const [width, height] of [[360, 740], [768, 1024], [1024, 768], [1200, 750], [1440, 900], [1920, 1080]]) {
        await s.setViewportSize({ width, height })
        const o = await s.evaluate(() => {
          const r = document.querySelector('.giris-sahne > img').getBoundingClientRect()
          const yazi = [...document.querySelectorAll('.giris-ic h1, .giris-ic button, .giris-ic input, .giris-ic p:not(:empty)')].map((e) => {
            const a = document.createRange(); a.selectNodeContents(e)
            return (e.matches('p') ? a : e.matches('h1') ? e.querySelector('svg') : e).getBoundingClientRect()
          })
          // Çizimde balık soldan %22'de başlar; alttan son %15 boştur
          return { cakisma: yazi.some((y) => y.right > r.left + r.width * 0.22 && y.top < r.bottom - r.height * 0.15), kuyruk: r.left + r.width * 0.9 <= innerWidth, en: document.documentElement.clientWidth, tasma: document.documentElement.scrollWidth > innerWidth }
        })
        assert.deepEqual(o, { cakisma: false, kuyruk: true, en: width, tasma: false }, `${adim} ${width}x${height}`)
        if (process.env.RESIM) await s.screenshot({ path: `${process.env.RESIM}/giris-${adim}-${width}.png` })
      }
    }
  },

  async profil() {
    for (const en of [360, 1280]) {
      const s = await ac({ en, boy: 800 })
      await s.goto(KOK + '/yonetim')
      const menu = s.locator('#profil-menusu')
      const satirlar = async () => { await sec(s, 'Profil menüsü'); await menu.waitFor(); return (await menu.innerText()).split('\n').map((x) => x.trim()).filter(Boolean) }
      assert.deepEqual(await satirlar(), ['DY', 'Deneme Yönetici', 'Ayarlar', 'Kullanıcılar', 'Yönetim', 'Üye görünümü', 'Çıkış yap'])
      const k = await menu.boundingBox()
      const d = await s.getByRole('button', { name: 'Profil menüsü' }).boundingBox()
      assert.ok(k.x >= 0 && k.x + k.width <= en && k.y >= d.y + d.height - 2, `menü yeri ${JSON.stringify([k, d])}`)
      if (process.env.RESIM) await s.screenshot({ path: `${process.env.RESIM}/profil-${en}.png` })
      await s.keyboard.press('Escape')
      await menu.waitFor({ state: 'hidden' })
      await sec(s, 'Profil menüsü')
      await s.mouse.click(20, 400)
      await menu.waitFor({ state: 'hidden' })
      for (const ad of ['Ana menü', 'Alt menü']) assert.equal(await s.getByLabel(ad).getByText('Ayarlar').count(), 0)

      // Üye görünümü: yönetim tamamen gizlenir, yenilenince sürer, kapatınca döner
      await profil(s, 'Üye görünümü')
      const cubuk = s.getByRole('button', { name: 'Üye görünümündesin · Kapat' })
      await cubuk.waitFor()
      assert.deepEqual(await satirlar(), ['DY', 'Deneme Yönetici', 'Ayarlar', 'Çıkış yap'])
      await s.keyboard.press('Escape')
      for (const yol of ['/', '/baliklar', '/gunluk', '/duyurular']) {
        await s.goto(KOK + yol)
        assert.equal(await s.getByRole('link', { name: /düzenle|ekle|yaz|yönetim/i }).count() + await s.getByRole('button', { name: /sil|düzenle|ekle/i }).count(), 0, yol)
      }
      await s.goto(KOK + '/yonetim/kullanicilar')
      await s.reload()
      await s.getByText('Bu sayfa bulunamadı').waitFor()
      await cubuk.waitFor()
      if (process.env.RESIM) await s.screenshot({ path: `${process.env.RESIM}/uye-gorunumu-${en}.png` })
      const c = await cubuk.boundingBox()
      const alt = await s.getByLabel('Alt menü').boundingBox()
      assert.ok(!alt || c.y + c.height <= alt.y, 'çubuk alt menüyü kapatmamalı')
      await cubuk.click()
      await s.getByRole('heading', { name: 'Kullanıcılar' }).waitFor()
      // Çıkışta kapanır
      await profil(s, 'Üye görünümü')
      await profil(s, 'Çıkış yap')
      await sec(s, GOOGLE)
      await s.getByRole('button', { name: 'Yeni ekle' }).waitFor()
      assert.equal(await cubuk.count(), 0)
      await s.context().close()
    }
  },

  async sifre() {
    const s = await ac({ en: 360, boy: 800, rol: 'uye' })
    await s.goto(KOK + '/ayarlar')
    const doldurSifre = async (alanlar) => { for (const [a, d] of Object.entries(alanlar)) await s.locator(`dialog input[name=${a}]`).fill(d) }
    await s.getByText('Google ile giriyorsun.').waitFor()
    await sec(s, 'Şifre ekle')
    assert.equal(await s.locator('dialog input[name=eski]').count(), 0, 'şifresi olmayana eski şifre sorulmaz')
    await doldurSifre({ yeni: 'ilk-sifre-1', tekrar: 'baska-sifre' })
    await kaydet(s)
    await s.getByText('Yeni şifreler birbirini tutmuyor.').waitFor()
    await doldurSifre({ tekrar: 'ilk-sifre-1' })
    await kaydet(s)
    await s.getByText('Şifren eklendi.').waitFor()
    await sec(s, 'Şifreyi değiştir')
    if (process.env.RESIM) await s.screenshot({ path: `${process.env.RESIM}/sifre.png` })
    await doldurSifre({ eski: 'yanlis', yeni: 'ikinci-sifre', tekrar: 'ikinci-sifre' })
    await kaydet(s)
    await s.getByText('Eski şifren yanlış.').waitFor()
    await doldurSifre({ eski: 'ilk-sifre-1' })
    await kaydet(s)
    await s.getByText('Şifren değişti.').waitFor()
    await profil(s, 'Çıkış yap')
    await sec(s, 'E-posta ve şifreyle gir')
    await s.getByLabel('E-posta').fill('uye@ornek.test')
    await s.getByLabel('Şifre', { exact: true }).fill('ilk-sifre-1')
    await sec(s, 'Giriş yap')
    await s.getByText('E-posta ya da şifre yanlış.').waitFor()
    await sec(s, 'Şifremi unuttum')
    assert.equal(await s.getByLabel('E-posta').inputValue(), 'uye@ornek.test')
    await sec(s, 'Bağlantı gönder')
    await s.getByText('adresine gönderildi').waitFor()
    assert.equal(await s.evaluate(() => localStorage.getItem('sahte.posta')), 'uye@ornek.test')
    await sec(s, 'Girişe dön')
    await s.getByLabel('Şifre', { exact: true }).fill('ikinci-sifre')
    await sec(s, 'Giriş yap')
    await s.getByRole('button', { name: 'Profil menüsü' }).waitFor()
  },

  async menuKisileri() {
    for (const [en, boy, tema] of [[360, 640, 'koyu'], [1280, 800, 'acik'], [360, 740, 'acik'], [1280, 800, 'koyu']]) {
      const s = await ac({ en, boy, tema })
      await s.addInitScript(() => {
        if (localStorage.getItem('sahte.kisiler')) return
        const k = (n, ek) => ({ eposta: `kisi${n}@ornek.test`, rol: 'uye', ad: `Kişi ${n}`, uyelik: '2026-06-01T10:00:00Z', renk: n % 12, ...ek })
        localStorage.setItem('sahte.kisiler', JSON.stringify([
          { eposta: 'ana@ornek.test', rol: 'admin', ana: true, ad: 'Deneme Yönetici', uyelik: '2026-05-01T10:00:00Z', sonGiris: '2027-01-01T13:22:00Z' },
          k(1, { ad: 'ismail Çok Uzun Adlı Bir Kişi Soyadıdauzun', rol: 'admin', sonGiris: '2026-12-31T13:22:00Z' }), ...Array.from({ length: 14 }, (_, n) => k(n + 2, n ? {} : { ad: undefined })),
        ]))
      })
      await s.goto(KOK + '/')
      const menu = s.locator('#profil-menusu')
      await sec(s, 'Profil menüsü')
      const ac_ = menu.getByRole('button', { name: 'Kullanıcılar' })
      assert.equal(await ac_.getAttribute('aria-expanded'), 'false')
      await ac_.click()
      const satir = (ad) => menu.locator('li', { hasText: ad })
      await satir('Deneme Yönetici').getByTitle('1 Oca 2027, Saat 16:22').waitFor()
      await satir('Deneme Yönetici').getByText('Ana admin').waitFor()
      assert.equal(await satir('Deneme Yönetici').locator('select').count(), 0, 'ana adminin rolü değişmez')
      await satir('ismail').locator('.kisi-resmi', { hasText: 'İS' }).waitFor()
      await satir('Kişi 5').getByText('Henüz girmedi').waitFor()
      await s.waitForTimeout(400)
      const o = await s.evaluate(() => {
        const m = document.querySelector('#profil-menusu'), l = document.querySelector('.menu-kisileri'), r = m.getBoundingClientRect()
        const isik = (p) => { const [x, y, z] = p.map((n) => ((n /= 255) <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)); return 0.2126 * x + 0.7152 * y + 0.0722 * z }
        const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
        const renk = (x) => { c.fillStyle = x; c.fillRect(0, 0, 1, 1); return isik([...c.getImageData(0, 0, 1, 1).data].slice(0, 3)) }
        const resimler = [...l.querySelectorAll('.kisi-resmi')].map((e) => getComputedStyle(e))
        return {
          sigar: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, yatay: m.scrollWidth <= m.clientWidth && l.scrollWidth <= l.clientWidth && document.documentElement.scrollWidth <= innerWidth,
          tekSatir: [...l.querySelectorAll('.son-giris')].every((e) => e.getBoundingClientRect().height < 24),
          kayar: l.scrollHeight > l.clientHeight, renk: new Set(resimler.map((x) => x.backgroundColor)).size,
          kontrast: Math.min(...resimler.map((x) => { const [a, b] = [renk(x.color), renk(x.backgroundColor)].sort((p, q) => q - p); return (a + 0.05) / (b + 0.05) })),
        }
      })
      if (process.env.RESIM) await s.screenshot({ path: `${process.env.RESIM}/menu-${en}-${tema}.png` })
      assert.ok(o.sigar && o.yatay && o.tekSatir && o.kayar && o.renk === 12 && o.kontrast >= 4.5, `${en} ${tema} ${JSON.stringify(o)}`)

      // Rol: önce sorar, vazgeçince değişmez, menü açık kalır
      const rol = satir('Kişi 5').locator('select')
      await rol.selectOption('admin')
      await pencere(s, 'Admin yap').getByRole('button', { name: 'Vazgeç' }).click()
      assert.equal(await rol.inputValue(), 'uye')
      await rol.selectOption('admin')
      await pencere(s, 'Admin yap').getByRole('button', { name: 'Admin yap' }).click()
      await s.getByText('Rol değiştirildi.').waitFor()
      assert.equal(await rol.inputValue(), 'admin')
      await menu.getByRole('link', { name: 'Kişi ekle ve yönet' }).click()
      await s.getByRole('heading', { name: 'Kullanıcılar' }).waitFor()
      await menu.waitFor({ state: 'hidden' })
      await sec(s, 'Profil menüsü')
      assert.equal(await ac_.getAttribute('aria-expanded'), 'false', 'menü yeniden kapalı listeyle açılır')
      await s.context().close()
    }
  },

  async kullanicilar() {
    const s = await ac({ en: 360, boy: 800 })
    await s.goto(KOK + '/yonetim/kullanicilar')
    const satir = (ad) => s.locator('main li', { hasText: ad })
    await satir('Deneme Yönetici').waitFor()
    assert.equal(await satir('Deneme Yönetici').getByRole('button', { name: /yap|çıkar/i }).count(), 0, 'ana admine dokunulamaz')
    const sonGiris = satir('Deneme Yönetici').getByTitle('16 Haz 2026, Saat 23:39')
    await sonGiris.filter({ hasText: / önce$/ }).click()
    await satir('Deneme Yönetici').getByText('16 Haz 2026, Saat 23:39', { exact: true }).waitFor()
    await s.getByLabel('E-posta').fill('Yeni.Kisi@Ornek.test')
    await sec(s, 'Ekle')
    await satir('yeni.kisi@ornek.test').getByText('Davet edildi · Henüz girmedi', { exact: true }).waitFor()
    await satir('yeni.kisi@ornek.test').getByText('Üye', { exact: true }).waitFor() // üyelik tarihi görünmez
    const adlar = () => s.locator('main li p.font-semibold').allInnerTexts()
    assert.deepEqual(await adlar(), ['Deneme Yönetici (sen)', 'Ikinci Üye', 'Deneme Üye', 'yeni.kisi@ornek.test'])
    await sec(s, 'Ad')
    assert.deepEqual(await adlar(), ['Deneme Üye', 'Deneme Yönetici (sen)', 'Ikinci Üye', 'yeni.kisi@ornek.test'])
    await s.getByLabel('E-posta').fill('uye@ornek.test')
    await sec(s, 'Ekle')
    await s.getByText('Bu kişi zaten listede.').waitFor()

    // Davet edilen ilk kez girince üyeliği başlar
    const y = await s.context().newPage()
    await y.addInitScript(() => sessionStorage.removeItem('sahte.oturum'))
    await s.evaluate(() => localStorage.setItem('sahte.google', 'yeni.kisi@ornek.test'))
    await y.goto(KOK + '/ayarlar')
    await sec(y, GOOGLE)
    await y.getByText(/^\d+ \S{3} \d{4}'\S+ beri üye$/).waitFor()
    await satir('yeni.kisi@ornek.test').getByText(/^Üye, \d+ \S{3} \d{4}'\S+ beri$/).waitFor()
    await satir('yeni.kisi@ornek.test').getByText(/^Son giriş: /).waitFor()

    // Üyenin açık sayfası rol ve izin değişikliğini hemen görür
    const u = await s.context().newPage()
    await u.addInitScript(() => sessionStorage.setItem('sahte.oturum', 'uye@ornek.test'))
    await u.goto(KOK + '/baliklar')
    await u.getByRole('button', { name: 'Profil menüsü' }).waitFor()
    assert.equal(await u.getByRole('button', { name: 'Yeni ekle' }).count(), 0)
    await sec(s, 'Ikinci Üye: admin yap')
    await pencere(s, 'Admin yap').getByRole('button', { name: 'Vazgeç' }).click()
    await satir('Ikinci Üye').getByText(/^Üye, /).waitFor()
    await sec(s, 'Ikinci Üye: admin yap')
    await pencere(s, 'Admin yap').getByRole('button', { name: 'Admin yap' }).click()
    await satir('Ikinci Üye').getByText(/^Admin, /).waitFor()
    await u.getByRole('button', { name: 'Yeni ekle' }).waitFor()
    await sec(s, 'Ikinci Üye: üye yap')
    await pencere(s, 'Üye yap').getByRole('button', { name: 'Üye yap' }).click()
    await satir('Ikinci Üye').getByText(/^Üye, /).waitFor()
    await u.getByRole('button', { name: 'Yeni ekle' }).waitFor({ state: 'detached' })
    await sec(s, 'Ikinci Üye: çıkar')
    await pencere(s, 'Kişiyi çıkar').getByRole('button', { name: 'Çıkar' }).click()
    await satir('Ikinci Üye').waitFor({ state: 'detached' })
    await u.getByText('Bu siteye giriş iznin yok.').waitFor()
  },

  async baliklar() {
    const gun = (n) => { const t = new Date(Date.now() - n * 864e5); return { yil: t.getFullYear(), ay: t.getMonth() + 1, gun: t.getDate() } }
    const b64 = (f) => f.buffer.toString('base64')
    const s = await ac({ tema: 'acik', en: 1280, boy: 900 })
    await s.goto(KOK + '/')
    const ortak = { turId: 'lepistes' }
    await doldur(s, {
      fotolar: { a: b64(foto.kart), b: b64(foto.orijinal) },
      kartlar: [
        { id: 'eski', ...ortak, ad: 'Eski', cinsiyet: { deger: 'erkek' }, gelisTarihi: gun(40), gorsel: { fotoId: 'a' }, orijinal: { fotoId: 'b', tarih: gun(12), aciklama: 'İlk gün' }, saglik: [{ tarih: gun(20), metin: 'Eski not' }], ayirtEdici: 'Gizli bilgi', not: 'Gizli not' },
        { id: 'yeni', ...ortak, ad: 'Taze', cinsiyet: { deger: 'disi' }, hat: 'ozel', gelisTarihi: gun(3), anneAd: { id: 'x', ad: 'Pamuk', vefat: true, not: 'Kırmızıydı' }, yildiz: true },
        { id: 'genc', ...ortak, ad: 'Civan', evre: 'genc', gelisTarihi: { yil: new Date().getFullYear() - 1 } },
        { id: 'dogan', turId: 'neon', ad: 'Parla', gelis: 'dogum' },
      ],
      gruplar: [{ id: 'g', turId: 'karides', ad: 'Sürü', adet: 5 }],
    })
    await s.goto(KOK + '/nufus/lepistes')
    await s.reload()
    await s.waitForURL(/#\/baliklar\/lepistes$/)
    await s.getByRole('heading', { level: 3, name: 'Yetişkinler' }).waitFor()
    await s.goto(KOK + '/baliklar')
    await s.getByRole('heading', { level: 2, name: 'Neonlar' }).waitFor()
    assert.deepEqual(await s.locator('main h2, main h3').allInnerTexts(), ['Lepistesler', 'Yetişkinler', 'Gençler', 'Karidesler', 'Neonlar', 'Anısına'])
    assert.deepEqual(await s.locator('article .font-baslik.text-xl').allInnerTexts(), ['Taze', 'Eski', 'Civan', 'Sürü', 'Parla'], 'en son gelen en üstte')
    const yazi = async (ad) => (await kart(s, ad).locator('.kart-yazi').innerText()).split('\n')
    assert.deepEqual(await yazi('Taze'), ['Taze', 'Dişi, Lepistes', '3 gün önce geldi'])
    assert.deepEqual(await yazi('Parla'), ['Parla', 'Neon', 'Akvaryumda doğdu'])
    assert.match((await yazi('Civan'))[2], /^1 yıl.* önce geldi \(Tahmini\)$/)
    assert.deepEqual(await s.locator('article:has(.yeni-etiketi) .font-baslik.text-xl').allInnerTexts(), ['Taze', 'Parla'])
    assert.equal(await s.locator('.ozel-tur').count(), 1)
    // Açık temada kutu yok: yalnızca yuvarlak köşeli fotoğraf, yazılar sayfanın üstünde
    assert.deepEqual(await s.locator('article').first().evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e).boxShadow, getComputedStyle(e.querySelector('.eser-ic')).borderTopWidth, getComputedStyle(e.querySelector('.eser-ic')).borderTopLeftRadius]), ['rgba(0, 0, 0, 0)', 'none', '0px', '16px'])

    // Menü çizgisi tektir ve seçili sayfanın altına kayar
    const cizgi = () => s.evaluate(() => { const c = document.querySelector('.menu-cizgisi').getBoundingClientRect(), a = document.querySelector('[aria-label="Ana menü"] [aria-current]').getBoundingClientRect(); return Math.abs(c.left - a.left - 14) < 1 && Math.abs(c.right - a.right + 14) < 1 })
    assert.ok(await cizgi())
    await s.getByLabel('Ana menü').getByRole('link', { name: 'Bitkiler' }).click()
    await s.getByRole('heading', { level: 1, name: 'Bitkiler' }).waitFor()
    await s.waitForTimeout(700)
    assert.ok(await cizgi(), 'çizgi yeni sayfanın altında')
    await s.goBack()

    // Adı yazılı akrabadan kart açma
    await kart(s, 'Taze').click()
    const dd = (ad) => s.locator('dialog dt', { hasText: ad }).first().locator('+ dd')
    await s.getByRole('button', { name: /^Pamuk/ }).click()
    await pencere(s, 'Pamuk').getByText('Kırmızıydı').waitFor()
    await sec(s, 'Kart oluştur')
    await dd('Annesi').getByRole('link', { name: /Pamuk/ }).waitFor()
    await dd('Annesi').getByLabel('vefat etti').waitFor()
    assert.match(await dd('Akvaryum yaşı').innerText(), /^3 gün$/)
    assert.equal(await dd('Hat türü').innerText(), 'Özel tür')

    // Sağlık: ekle, iyileştir
    assert.equal(await dd('Durumu').innerText(), 'Yaşıyor')
    await sec(s, 'Sağlık kaydı ekle')
    await pencere(s, 'Sağlık kaydı ekle').getByLabel('Hastalığın adı').fill('Beyaz benek')
    await alan(pencere(s, 'Sağlık kaydı ekle'), 'Belirtiler').getByLabel('Bilinmiyor').check()
    await pencere(s, 'Sağlık kaydı ekle').getByRole('button', { name: 'Kaydet' }).click()
    await s.getByRole('button', { name: 'Hasta', exact: true }).click()
    const sp = pencere(s, 'Beyaz benek')
    await sp.getByText('Hastalık sürüyor').waitFor()
    await sp.getByText('Bilinmiyor', { exact: true }).waitFor()
    await sp.getByRole('button', { name: 'Düzenle' }).click()
    await alan(s, 'İyileşme tarihi').getByRole('button', { name: 'Bugün' }).click()
    await kaydet(s)
    await sp.getByRole('button', { name: 'Kapat' }).click()
    await s.locator('dialog dd', { hasText: /^Sağlıklı$/ }).waitFor()

    // Ölüm sebebini sağlık kaydına bağlama
    await sec(s, 'Vefat etti')
    const vp = pencere(s, 'Vefat etti')
    await vp.getByRole('button', { name: 'Sağlık sorununa bağla' }).click()
    await vp.getByLabel('Sağlık kaydı').selectOption({ label: 'Beyaz benek' }).catch(async () => vp.getByLabel('Sağlık kaydı').selectOption({ index: 1 }))
    await vp.getByLabel('Tahmini', { exact: true }).last().check()
    await vp.getByRole('button', { name: 'Kaydet' }).click()
    await dd('Ölüm sebebi').getByText('(Tahmini)').waitFor()
    await dd('Ölüm sebebi').getByRole('button', { name: 'Beyaz benek' }).click()
    await sp.getByText(/^Vefatla sonuçlandı, /).waitFor()
    await sp.getByRole('button', { name: 'Kapat' }).click()
    await sec(s, 'Vefatı geri al')
    await s.locator('dialog dd', { hasText: /^Sağlıklı$/ }).waitFor()
    await s.locator('dialog li', { hasText: 'Beyaz benek' }).waitFor()
    // Yeni kayıt açarak bağlama
    await sec(s, 'Vefat etti')
    await vp.getByRole('button', { name: 'Sağlık sorununa bağla' }).click()
    await vp.getByRole('button', { name: 'Yeni sağlık kaydı ekle' }).click()
    await vp.getByLabel('Hastalığın adı').fill('Mantar')
    await vp.getByRole('button', { name: 'Kaydet' }).click()
    await dd('Ölüm sebebi').getByRole('button', { name: 'Mantar' }).waitFor()
    await s.goto(KOK + '/gunluk')
    await s.getByText('Taze vefat etti. Sebep: Mantar.').waitFor()

    // Eski kart: gizlenen alanlar görünmez ama durur; eski not sağlık geçmişindedir; fotoğraf geçmişi
    await s.goto(KOK + '/kart/eski')
    await s.locator('dialog li', { hasText: 'Eski not' }).waitFor()
    assert.equal(await s.getByText(/Gizli/).count(), 0)
    await sec(s, '1 fotoğrafı göster')
    const fp = pencere(s, 'Fotoğraf geçmişi')
    await fp.getByText('12 gün önce').waitFor()
    await sec(s, 'Açıklama ve tam tarih')
    await fp.getByText('İlk gün').waitFor()
    await fp.locator('input[type=file]').first().setInputFiles(foto.genis)
    await fp.getByLabel('Açıklama', { exact: true }).fill('İkinci')
    await kaydet(s)
    await fp.getByText('İkinci', { exact: true }).waitFor()
    assert.equal(await fp.locator('li').count(), 2)
    await sec(s, 'Fotoğrafı büyüt').catch(() => fp.getByRole('button', { name: 'Fotoğrafı büyüt' }).first().click())
    await s.locator('.buyutme').getByText('1 / 2').waitFor()
    await s.keyboard.press('Escape')
    await s.locator('.buyutme').waitFor({ state: 'detached' })
    await fp.locator('li').first().getByRole('button', { name: 'Sil', exact: true }).click()
    await sec(s, 'Evet, sil')
    await fp.locator('li').nth(1).waitFor({ state: 'detached' })

    // Form: açık tema görseli, yalnızca ad, kartlı yavru
    await s.goto(KOK + '/yonetim/duzenle/kart/eski')
    await alan(s, 'Açık tema görseli (isteğe bağlı)').locator('input[type=file]').first().setInputFiles(foto.acik)
    await alan(s, 'Açık tema görseli (isteğe bağlı)').getByRole('img', { name: 'Seçilen fotoğraf' }).waitFor()
    await s.locator('label', { hasText: /^Babası/ }).locator('select').selectOption({ label: 'Kartı yok, yalnızca adını yazacağım' })
    await s.getByLabel('Balığın adı').fill('Duman')
    await s.getByLabel('Yavru ekle').selectOption({ label: 'Civan' })
    await kaydet(s)
    await dd('Babası').getByRole('button', { name: 'Duman' }).waitFor()
    await dd('Yavruları').getByRole('link', { name: 'Civan' }).waitFor()
    await s.locator('.sahne.acik-zemin img').first().waitFor()
    const kose = await s.locator('.sahne img').first().evaluate((i) => { const c = document.createElement('canvas').getContext('2d'); c.drawImage(i, 0, 0); return [...c.getImageData(3, 3, 1, 1).data] })
    assert.ok(kose.every((x) => x > 250), `saydam zemin beyaz saklanmalı ${kose}`)
    const saklanan = await s.evaluate(async () => { const { YerelDepo } = await import('/testler/sahte/yerelDepo.ts'); return (await new YerelDepo().oku()).kartlar.find((k) => k.id === 'eski') })
    assert.deepEqual([saklanan.ayirtEdici, saklanan.not, saklanan.hastaliklar.length], ['Gizli bilgi', 'Gizli not', 1])
  },

  async klavye() {
    const s = await ac()
    await s.goto(KOK + '/baliklar')
    await doldur(s, { kartlar: [{ id: 'a', turId: 'lepistes', ad: 'Ayla' }] })
    await s.reload()
    await kart(s, 'Ayla').waitFor()
    const odak = () => s.evaluate(() => {
      const e = document.activeElement, c = getComputedStyle(e)
      return { kart: !!e.closest('article') && e.tagName === 'A', pencerede: !!e.closest('[role=dialog],dialog'), belli: e.matches(':focus-visible') && (c.outlineStyle !== 'none' || c.boxShadow !== 'none'), ad: e.outerHTML.slice(0, 120) }
    })
    let o
    for (let i = 0; i < 40 && !o?.kart; i++) {
      await s.keyboard.press('Tab')
      o = await odak()
      assert.ok(o.belli, `odak görünmüyor: ${o.ad}`)
    }
    assert.ok(o.kart, 'karta Tab ile ulaşılmalı')
    await s.keyboard.press('Enter')
    await kartAdi(s).waitFor()
    for (let i = 0; i < 12; i++) {
      await s.keyboard.press('Tab')
      o = await odak()
      assert.ok(o.pencerede || o.ad.startsWith('<body'), `odak kartın dışına çıktı: ${o.ad}`)
    }
    await s.keyboard.press('Escape')
    await kartAdi(s).waitFor({ state: 'detached' })
    await s.waitForFunction(() => document.activeElement?.closest('article'), null, { timeout: 2000 })
  },
}

const istenen = process.argv.slice(2)
const adlar = Object.keys(bolumler).filter((a) => !istenen.length || istenen.includes(a))
const sonuc = await Promise.all(adlar.map(async (ad) => {
  const bas = Date.now()
  try {
    await bolumler[ad]()
    console.log(`geçti  ${ad} (${((Date.now() - bas) / 1000).toFixed(1)} sn)`)
    return true
  } catch (h) {
    const satir = h.stack?.split('\n').find((x) => x.includes('site-denetimi.mjs'))?.trim()
    console.log(`KALDI  ${ad}: ${h.message.slice(0, 700)}\n       ${satir}`)
    return false
  }
}))
await kapat()
const tekil = [...new Set(hatalar)]
if (tekil.length) console.log('Tarayıcı hataları:\n' + tekil.join('\n'))
process.exit(sonuc.every(Boolean) && !tekil.length ? 0 : 1)
