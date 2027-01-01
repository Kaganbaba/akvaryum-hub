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
/** Tür sekmelerindeki sayıların toplamı; hiçbirinde sayı yoksa '-'. */
const nufusSayisi = async (s) => {
  const l = (await s.getByLabel('Türler').locator('a span').allInnerTexts()).filter((x) => x !== '-')
  return l.length ? String(l.reduce((a, b) => a + Number(b), 0)) : '-'
}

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

    await s.getByRole('link', { name: 'İlk balığını ekle' }).waitFor()
    await s.goto(KOK + '/yonetim/ekle/kart')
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
        await s.getByLabel('Eş ekle').selectOption({ label: 'Ayla' })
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
      {
        await s.setViewportSize({ width: en, height: boy })
        const o = await olc('.kapak > img')
        const ad = `${en}x${boy} ${JSON.stringify(o)}`
        assert.ok(!o.tasma && o.h.l >= 0 && o.h.r <= en, `yazı taşıyor ${ad}`)
        assert.ok(en >= 1024 ? Math.max(o.h.r, o.p.r) <= o.f.l + o.f.w * 0.125 : o.f.b <= o.h.t, `balıkla çakışıyor ${ad}`)
        if (process.env.GORUNTU && [1440, 1024, 768, 360].includes(en)) await s.screenshot({ path: `${process.env.GORUNTU}/cizim-${en}.png` })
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
      {
        await s.setViewportSize({ width: en, height: boy })
        const o = await olc('.kapak-foto img')
        const ad = `${en}x${boy} ${JSON.stringify(o)}`
        assert.ok(Math.abs(o.f.w / o.f.h - 4 / 3) < 0.02, `oran ${ad}`)
        assert.ok(o.f.l >= o.k.l - 1 && o.f.r <= o.k.r + 1 && o.f.t >= o.k.t - 1 && o.f.b <= o.k.b + 1, `kesiliyor ${ad}`)
        assert.ok(en >= 1024 ? Math.max(o.h.r, o.p.r) <= o.f.l : o.f.b <= o.h.t + 1, `yazıyla çakışıyor ${ad}`)
        if (process.env.GORUNTU && [1440, 360].includes(en)) await s.screenshot({ path: `${process.env.GORUNTU}/kapak-${en}.png` })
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
    await s.getByLabel('Adı', { exact: true }).fill('Tetra')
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
    await s.locator('footer').getByText('31 Aralık 2024', { exact: true }).waitFor()
    assert.doesNotMatch(await metin(s, 'footer'), /Kuruluş/)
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
    const s = await ac({ rol: null })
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
      assert.deepEqual(await satirlar(), ['DY', 'Deneme Yönetici', 'Ayarlar', 'Güncellemeler', 'Kullanıcılar', 'Yönetim', 'Üye görünümü', 'Çıkış yap'])
      const k = await menu.boundingBox()
      const d = await s.getByRole('button', { name: 'Profil menüsü' }).boundingBox()
      assert.ok(k.x >= 0 && k.x + k.width <= en && k.y >= d.y + d.height - 2, `menü yeri ${JSON.stringify([k, d])}`)
      if (process.env.RESIM) await s.screenshot({ path: `${process.env.RESIM}/profil-${en}.png` })
      await s.keyboard.press('Escape')
      await menu.waitFor({ state: 'hidden' })
      await sec(s, 'Profil menüsü')
      await s.mouse.click(8, 600)
      await menu.waitFor({ state: 'hidden' })
      for (const ad of ['Ana menü', 'Alt menü']) assert.equal(await s.getByLabel(ad).getByText('Ayarlar').count(), 0)

      // Üye görünümü: yönetim tamamen gizlenir, yenilenince sürer, kapatınca döner
      await profil(s, 'Üye görünümü')
      const cubuk = s.getByRole('button', { name: 'Üye görünümündesin · Kapat' })
      await cubuk.waitFor()
      assert.deepEqual(await satirlar(), ['DY', 'Deneme Yönetici', 'Ayarlar', 'Güncellemeler', 'Çıkış yap'])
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
    for (const [en, boy] of [[360, 640], [1280, 800]]) {
      const s = await ac({ en, boy })
      await s.addInitScript(() => {
        if (localStorage.getItem('sahte.kisiler')) return
        const k = (n, ek) => ({ eposta: `kisi${n}@ornek.test`, rol: 'uye', ad: `Kişi ${n}`, uyelik: '2026-06-01T10:00:00Z', renk: n % 12, ...ek })
        localStorage.setItem('sahte.kisiler', JSON.stringify([
          { eposta: 'ana@ornek.test', rol: 'admin', ana: true, ad: 'Deneme Yönetici', uyelik: '2026-05-01T10:00:00Z', sonGiris: '2027-01-01T13:22:00Z', gorulenSurum: '99.0.0' },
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
      if (process.env.RESIM) await s.screenshot({ path: `${process.env.RESIM}/menu-${en}.png` })
      assert.ok(o.sigar && o.yatay && o.tekSatir && o.kayar && o.renk === 12 && o.kontrast >= 4.5, `${en} ${JSON.stringify(o)}`)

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
    const s = await ac({ en: 1280, boy: 900 })
    await s.goto(KOK + '/')
    const ortak = { turId: 'lepistes' }
    await doldur(s, {
      fotolar: { a: b64(foto.kart), b: b64(foto.orijinal), acik: b64(foto.acik) },
      kartlar: [
        { id: 'eski', ...ortak, gorselAcik: { fotoId: 'acik' }, ad: 'Eski', cinsiyet: { deger: 'erkek' }, gelisTarihi: gun(40), gorsel: { fotoId: 'a' }, orijinal: { fotoId: 'b', tarih: gun(12), aciklama: 'İlk gün' }, saglik: [{ tarih: gun(20), metin: 'Eski not' }], ayirtEdici: 'Gizli bilgi', not: 'Gizli not' },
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
    // Sayfa lepisteslerle açılır, arama bütün türlere bakar, sekme aramayı kapatır
    await s.getByRole('heading', { level: 2, name: 'Lepistesler' }).waitFor()
    assert.deepEqual(await s.locator('main h2, main h3').allInnerTexts(), ['Lepistesler', 'Yetişkinler', 'Gençler', 'Anısına'])
    assert.deepEqual(await s.locator('article .font-baslik.text-xl').allInnerTexts(), ['Taze', 'Eski', 'Civan'], 'en son gelen en üstte')
    assert.equal(await s.getByRole('main').getByText(/^Tümü$|toplam canlı/).count(), 0)
    const secili = s.getByLabel('Türler').locator('[aria-current]')
    assert.match(await secili.innerText(), /^Lepistesler/)
    await s.getByLabel('Kartlarda ara').fill('r')
    await kart(s, 'Parla').waitFor()
    await kart(s, 'Sürü').waitFor()
    assert.equal(await secili.count(), 0)
    await s.getByLabel('Türler').getByRole('link', { name: /^Neonlar/ }).click()
    await kart(s, 'Sürü').waitFor({ state: 'detached' })
    assert.equal(await s.getByLabel('Kartlarda ara').inputValue(), '')
    const yazi = async (ad) => (await kart(s, ad).locator('.kart-yazi').innerText()).split('\n')
    assert.deepEqual(await yazi('Parla'), ['Parla', 'Neon', 'Akvaryumda doğdu'])
    assert.equal(await s.locator('article:has(.yeni-etiketi)').count(), 1)
    await s.goto(KOK + '/baliklar')
    await kart(s, 'Taze').waitFor()
    assert.deepEqual(await yazi('Taze'), ['Taze', 'Dişi, Lepistes', '3 gün önce geldi'])
    assert.match((await yazi('Civan'))[2], /^1 yıl.* önce geldi \(Tahmini\)$/)
    assert.deepEqual(await s.locator('article:has(.yeni-etiketi) .font-baslik.text-xl').allInnerTexts(), ['Taze'])
    assert.equal(await s.locator('.ozel-tur').count(), 1)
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

    // Form: yalnızca ad, kartlı yavru. Açık tema görseli alanı yoktur, yüklenmiş görsel durur ama gösterilmez.
    await s.goto(KOK + '/yonetim/duzenle/kart/eski')
    assert.equal(await s.getByText(/açık tema/i).count(), 0)
    await s.locator('label', { hasText: /^Babası/ }).locator('select').selectOption({ label: 'Kartı yok, yalnızca adını yazacağım' })
    await s.getByLabel('Balığın adı').fill('Duman')
    await s.getByLabel('Yavru ekle').selectOption({ label: 'Civan' })
    await kaydet(s)
    await dd('Babası').getByRole('button', { name: 'Duman' }).waitFor()
    await dd('Yavruları').getByRole('link', { name: 'Civan' }).waitFor()
    const saklanan = await s.evaluate(async () => { const { YerelDepo } = await import('/testler/sahte/yerelDepo.ts'); return (await new YerelDepo().oku()).kartlar.find((k) => k.id === 'eski') })
    assert.deepEqual([saklanan.ayirtEdici, saklanan.not, saklanan.hastaliklar.length, saklanan.gorselAcik?.fotoId], ['Gizli bilgi', 'Gizli not', 1, 'acik'])
    assert.ok(await s.evaluate(async () => { const { YerelDepo } = await import('/testler/sahte/yerelDepo.ts'); return !!(await new YerelDepo().fotoOku('acik', 'buyuk')) }), 'açık tema görseli silinmez')
  },

  async esler() {
    const s = await ac({ en: 360, boy: 740 })
    await s.goto(KOK + '/')
    // Eski biçim: tek eş, iki tarafta
    await doldur(s, { kartlar: [
      { id: 'a', turId: 'lepistes', ad: 'Ayla', cinsiyet: { deger: 'disi' }, esId: 'b' }, { id: 'b', turId: 'lepistes', ad: 'Bora', cinsiyet: { deger: 'erkek' }, esId: 'a' },
      { id: 'c', turId: 'lepistes', ad: 'Can', cinsiyet: { deger: 'erkek' } }, { id: 'd', turId: 'lepistes', ad: 'Yalnız' },
    ] })
    const basliklar = () => s.locator('dialog dt').allInnerTexts().then((l) => l.filter((x) => /^(Annesi|Babası|Eş|Yavru)/.test(x)))
    const git = async (id) => { await s.goto(KOK + '/kart/' + id); await s.reload(); await kartAdi(s).waitFor() }
    const es = () => s.locator('dialog dt', { hasText: /^Eş/ }).locator('+ dd')
    await git('d')
    assert.deepEqual([await basliklar(), await es().innerText()], [['Eşi'], '-'], 'boş akrabalar gizli, eş "-"')
    await git('a')
    assert.equal(await es().innerText(), 'Bora')

    // İkinci eş kartla, üçüncüsü adla; kendisi ve eklenmiş eş seçenekte yok
    await s.goto(KOK + '/yonetim/duzenle/kart/a')
    const secenek = async () => (await s.getByLabel('Eş ekle').innerText()).split('\n').map((x) => x.trim())
    assert.ok(!(await secenek()).some((x) => /Ayla|Bora/.test(x)), 'kendisi ve ekli eş seçilemez')
    for (const ad of ['Annesi', 'Babası', 'Yavruları']) await s.getByText(ad, { exact: true }).first().waitFor()
    await s.getByLabel('Eş ekle').selectOption({ label: 'Can' })
    await s.getByLabel('Eş ekle').selectOption({ label: 'Kartı yok, yalnızca adını yazacağım' })
    await s.getByLabel('Balığın adı').fill('bora ')
    await kaydet(s)
    await s.getByText('bora zaten eşleri arasında.').waitFor()
    await s.getByLabel('Balığın adı').fill('Duman')
    await kaydet(s)
    await kartAdi(s).waitFor()
    assert.deepEqual([(await es().innerText()).split('\n').map((x) => x.trim()).filter(Boolean), await basliklar()], [['Bora', 'Can', 'Duman'], ['Eşleri']])
    const ustler = await es().locator('a,button').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().top))
    assert.ok(ustler[0] < ustler[1] && ustler[1] < ustler[2], 'eşler alt alta')
    if (process.env.RESIM) await s.locator('dialog dt', { hasText: 'Eşleri' }).scrollIntoViewIfNeeded().then(() => s.screenshot({ path: `${process.env.RESIM}/esler-360.png` }))
    await es().getByRole('link', { name: 'Can' }).click()
    await s.locator('#kart-adi', { hasText: 'Can' }).waitFor()
    await es().getByRole('link', { name: 'Ayla' }).waitFor()

    // Yalnızca çıkarılan bağlantı kalkar
    await s.goto(KOK + '/yonetim/duzenle/kart/a')
    await sec(s, 'Bora: eşlerden çıkar')
    await kaydet(s)
    await kartAdi(s).waitFor()
    await git('b')
    assert.equal(await es().innerText(), '-')
    await git('c')
    assert.equal(await es().innerText(), 'Ayla')
  },

  async okunma() {
    const s = await ac({ en: 1280, boy: 850, rol: 'uye' })
    await s.addInitScript(() => localStorage.setItem('sahte.yenilik', '1'))
    await s.goto(KOK + '/')
    const kisiKoy = (ek) => s.evaluate((ek) => localStorage.setItem('sahte.kisiler', JSON.stringify([
      { eposta: 'ana@ornek.test', rol: 'admin', ana: true, ad: 'Deneme Yönetici', uyelik: '2026-05-01T10:00:00Z', sonGiris: '2026-06-01T10:00:00Z', gorulenSurum: '99.0.0' },
      { eposta: 'uye@ornek.test', rol: 'uye', ad: 'Ikinci Üye', uyelik: '2026-06-06T10:00:00Z', sonGiris: '2026-06-07T10:00:00Z', ...ek }])), ek)
    await kisiKoy({})
    const gunOnce = (n) => new Date(Date.now() - n * 864e5).toISOString()
    await doldur(s, {
      fotolar: { f: foto.kart.buffer.toString('base64') },
      kartlar: [{ id: 'k', turId: 'lepistes', ad: 'Işıl', gorsel: { fotoId: 'f' } }],
      duyurular: [
        { id: 'd1', baslik: 'Yeni üye: Işıl', metin: 'Mavi kuyruklu bir erkek.', kapak: { fotoId: 'f' }, kartId: 'k', giristeGoster: true },
        { id: 'd2', baslik: 'Filtre değişti', metin: 'Su birkaç gün bulanık olabilir.', giristeGoster: true, olusturma: gunOnce(1) },
        { id: 'd3', baslik: 'Sessiz duyuru', olusturma: '2026-11-22T10:00:00Z' },
        { id: 'd0', baslik: 'Üyelikten önceki', giristeGoster: true, olusturma: '2026-05-05T10:00:00Z' },
      ],
    })
    const resim = async (ad) => { if (process.env.RESIM) { await s.waitForTimeout(350); await s.screenshot({ path: `${process.env.RESIM}/${ad}.png` }) } }
    const p = s.locator('dialog.karsilama')
    const baslik = (ad) => p.getByRole('heading', { name: ad, exact: true })
    for (const [en, boy] of [[1280, 850], [360, 740]]) {
      await s.setViewportSize({ width: en, height: boy })
      await kisiKoy({})
      await s.reload()
      await baslik('Yeni üye: Işıl').waitFor()
      assert.equal(await s.locator('dialog').count(), 1, 'üst üste pencere açılmaz')
      await p.locator('.karsilama-kapak img').waitFor()
      const o = await p.locator('.karsilama-kapak').evaluate((e) => { const k = e.getBoundingClientRect(), i = e.querySelector('img'); return { oran: k.width / k.height - i.naturalWidth / i.naturalHeight, sol: k.left, sag: innerWidth - k.right, tasma: e.closest('dialog').scrollWidth > e.closest('dialog').clientWidth } })
      assert.ok(Math.abs(o.oran) < 0.02 && o.sol >= 0 && o.sag >= 0 && !o.tasma, `kapak kesilmez ${JSON.stringify(o)}`)
      await resim(`karsilama-kapakli-${en}`)
      await p.getByText('1 / 3').waitFor()
      // Duyurular'ın yanında kırmızı sayı, telefonda da
      const sayi = s.getByLabel(en < 1024 ? 'Alt menü' : 'Ana menü').getByLabel('3 yeni')
      await sayi.waitFor()
      await sec(s, 'İleri')
      await baslik('Filtre değişti').waitFor()
      await resim(`karsilama-sade-${en}`)
      await sec(s, 'İleri')
      await baslik('Yenilikler').waitFor()
      assert.deepEqual(await p.getByRole('heading', { level: 3 }).allInnerTexts(), ['Küçük düzeltmeler', 'Birden fazla eş'], 'kaçırılanlar yeniden eskiye, açılış hariç')
      await resim(`karsilama-yenilik-${en}`)
      await sec(s, 'Bitir')
      await p.waitFor({ state: 'detached' })
      await s.reload()
      await s.getByLabel('1 yeni').filter({ visible: true }).waitFor() // girişte gösterilmeyen duyuru
      await s.waitForTimeout(300)
      assert.equal(await p.count(), 0, 'kapatılan bir daha çıkmaz')
    }
    // Duyurular: sayı kalkar, "Yeni" yazar, gün başlıkları yeniden eskiye
    await s.goto(KOK + '/duyurular')
    await s.locator('article', { hasText: 'Sessiz duyuru' }).getByText('Yeni', { exact: true }).waitFor()
    await s.waitForFunction(() => !document.querySelector('[aria-label$=" yeni"]'))
    assert.deepEqual(await s.locator('main h2').allInnerTexts(), ['Bugün', 'Dün', '22 Kasım 2026', '5 Mayıs 2026'])
    assert.equal(await s.locator('article').getByText('Yeni', { exact: true }).count(), 1)
    await resim('duyurular-360')
    await s.setViewportSize({ width: 1280, height: 850 })
    await resim('duyurular-1280')

    // Tümünü geç hepsini kapatır; Kartı gör yalnızca görüleni
    await kisiKoy({})
    await s.goto(KOK + '/')
    await s.reload()
    await p.getByRole('button', { name: 'Kartı gör' }).click()
    await s.locator('#kart-adi', { hasText: 'Işıl' }).waitFor()
    await s.waitForTimeout(300)
    await s.goto(KOK + '/')
    await s.reload()
    await baslik('Filtre değişti').waitFor()
    await sec(s, 'Tümünü geç')
    await p.waitFor({ state: 'detached' })
    await s.reload()
    await s.getByLabel('1 yeni').first().waitFor()
    assert.equal(await p.count(), 0)

    // Yeni üyeye eskiler gösterilmez
    await kisiKoy({ uyelik: new Date().toISOString() })
    await s.reload()
    await s.locator('.kapak').waitFor()
    await s.waitForTimeout(300)
    assert.deepEqual([await p.count(), await s.getByLabel(/ yeni$/).count()], [0, 0])

    // Güncellemeler: ana sayfadan açılır, maddeler görünür, kapanır
    await s.getByRole('link', { name: /Küçük düzeltmeler/ }).scrollIntoViewIfNeeded()
    await resim('son-guncelleme-1280')
    await s.getByRole('link', { name: /Küçük düzeltmeler/ }).click()
    await s.getByText('Süreler artık doğru ilerliyor.').waitFor()
    assert.deepEqual(await s.locator('main h2').allInnerTexts(), [new Date(Date.now() - 36e5).toDateString() === new Date().toDateString() ? 'Bugün' : 'Dün', '22 Kasım 2026', '5 Haziran 2026'])
    const dugme = s.getByRole('button', { name: /Birden fazla eş/ })
    assert.equal(await dugme.getAttribute('aria-expanded'), 'false')
    await dugme.click()
    await s.locator('#surum-98-1-0').getByText('İyileştirme', { exact: true }).waitFor()
    await resim('guncellemeler-1280')
    await s.setViewportSize({ width: 360, height: 740 })
    await resim('guncellemeler-360')
    await s.locator('footer').getByRole('link', { name: 'Sürüm 98.1.1' }).waitFor()
    await profil(s, 'Güncellemeler')

    // Yazarken: Girişte göster, önizleme; yayınlayanın kendisine okunmamış görünmez
    const y = await ac({ en: 360, boy: 740 })
    await y.goto(KOK + '/yonetim/ekle/duyuru')
    await y.getByLabel('Başlık (zorunlu)').fill('Deneme')
    await y.getByText('Taslak kaydedildi').waitFor()
    await y.waitForTimeout(1200)
    await y.getByLabel('Girişte göster').check()
    await sec(y, 'Önizle')
    await y.locator('dialog.karsilama').getByRole('heading', { name: 'Deneme' }).waitFor()
    await y.keyboard.press('Escape')
    await y.locator('dialog.karsilama').waitFor({ state: 'detached' })
    await kaydet(y)
    await y.getByText('Az önce').waitFor()
    await y.goto(KOK + '/')
    await y.reload()
    await y.getByText('Deneme', { exact: true }).waitFor()
    await y.waitForTimeout(300)
    assert.deepEqual([await y.locator('dialog').count(), await y.getByLabel(/ yeni$/).count()], [0, 0])
  },

  async saat() {
    // Cihazın saati üç saat ileri ya da geri: süreler yine doğru, düzenleyince sıfırlanmaz
    for (const kayma of [3, -3]) {
      const s = await ac()
      await s.clock.install({ time: Date.now() + kayma * 36e5 })
      await s.goto(KOK + '/yonetim/ekle/duyuru')
      await s.getByLabel('Başlık (zorunlu)').fill('Saatli')
      await s.clock.runFor(1000)
      await kaydet(s)
      await s.getByText('Az önce').waitFor()
      const olusturma = () => s.evaluate(async () => { const { YerelDepo } = await import('/testler/sahte/yerelDepo.ts'); return (await new YerelDepo().oku()).duyurular[0].olusturma })
      const ilk = await olusturma()
      assert.ok(Math.abs(Date.parse(ilk) - Date.now()) < 15000, `sunucu saatiyle yazılmalı ${ilk}`)
      await s.clock.runFor(5 * 60_000)
      await s.getByText('5 dakika önce').waitFor()
      await sec(s, 'Saatli: düzenle').catch(() => s.getByRole('link', { name: 'Saatli: düzenle' }).click())
      await s.getByLabel('Başlık (zorunlu)').fill('Saatli 2')
      await kaydet(s)
      await s.getByRole('heading', { name: 'Saatli 2' }).waitFor()
      assert.equal(await olusturma(), ilk, 'düzenleyince süre sıfırlanmaz')
      await s.goto(KOK + '/')
      await s.locator('main a', { hasText: 'Saatli 2' }).getByText(/dakika önce/).waitFor()
      await s.context().close()
    }
  },

  async kayitBilgisi() {
    const kartlar = [
      { id: 'a', turId: 'lepistes', ad: 'Ayla', olusturma: '2027-01-01T15:12:00Z', guncelleme: '2027-01-01T17:50:00Z' },
      { id: 'b', turId: 'lepistes', ad: 'Bora', olusturma: '2026-12-01T10:00:00Z', guncelleme: '2026-12-01T10:00:00Z', vefat: {} },
      { id: 'c', turId: 'lepistes', ad: 'Cem', olusturma: null, guncelleme: null },
      { id: 'd', turId: 'lepistes', ad: 'Doğan', evre: 'genc', gelis: 'dogum', gelisTarihi: { yil: new Date().getFullYear() - 1 } },
    ]
    const ayni = { olusturma: '2026-11-22T10:00:00Z', guncelleme: '2026-11-22T10:00:00Z' }
    const s = await ac()
    await s.goto(KOK + '/')
    await doldur(s, { kartlar, gruplar: [{ id: 'g', turId: 'neon', adet: 5, ...ayni }], bitkiler: [{ id: 'e', ad: 'Java', ...ayni }] })
    await s.reload()
    const satir = s.locator('.kayit-bilgisi')
    for (const [id, beklenen] of [['a', 'Karta eklendi: 1 Oca 2027, Saat 18:12 · Son düzenleme: 1 Oca 2027, Saat 20:50'], ['b', 'Karta eklendi: 1 Ara 2026, Saat 13:00'], ['c', 'Karta eklendi: -'], ['g', 'Karta eklendi: 22 Kas 2026, Saat 13:00'], ['e', 'Karta eklendi: 22 Kas 2026, Saat 13:00']]) {
      await s.goto(KOK + '/kart/' + id)
      await satir.waitFor()
      assert.equal(await satir.innerText(), beklenen)
    }
    if (process.env.RESIM) { await s.goto(KOK + '/kart/a'); await satir.scrollIntoViewIfNeeded(); await s.screenshot({ path: process.env.RESIM + '/kayit-1280.png' }) }
    // Yönetim listesi: eklenme yazısı ve sıralama
    await s.goto(KOK + '/yonetim/liste/kartlar')
    await s.getByText('Eklendi: 1 Oca 2027, Saat 18:12').waitFor()
    const adlar = async () => (await s.locator('main li .font-semibold.line-clamp-2').allInnerTexts()).filter((x) => x !== 'Doğan')
    assert.deepEqual(await adlar(), ['Ayla', 'Bora', 'Cem'])
    await s.getByLabel('Sıralama').selectOption('eski')
    assert.deepEqual(await adlar(), ['Cem', 'Bora', 'Ayla'])
    await s.getByLabel('Sıralama').selectOption('yeni')
    assert.deepEqual(await adlar(), ['Ayla', 'Bora', 'Cem'])
    if (process.env.RESIM) await s.screenshot({ path: process.env.RESIM + '/liste-1280.png' })

    // Etiket seçeneği: Göster hemen görünür, Gizle kaldırır
    await s.goto(KOK + '/baliklar')
    await kart(s, 'Doğan').getByText(/^Akvaryumda doğdu · .*\(Tahmini\)$/).waitFor()
    assert.equal(await s.locator('.yeni-etiketi').count(), 0, 'yaşı belli balıkta eklenme gününe bakılmaz')
    for (const [secim, sayi] of [['Göster', 1], ['Gizle', 0], ['Otomatik', 0]]) {
      await s.goto(KOK + '/yonetim/duzenle/kart/d')
      await alan(s, 'Yeni etiketi').getByRole('button', { name: secim }).click()
      if (process.env.RESIM && sayi) { await alan(s, 'Yeni etiketi').scrollIntoViewIfNeeded(); await s.screenshot({ path: process.env.RESIM + '/etiket-formu.png' }) }
      await kaydet(s)
      await kartAdi(s).waitFor()
      await s.goto(KOK + '/baliklar')
      await kart(s, 'Doğan').waitFor()
      assert.equal(await s.locator('.yeni-etiketi').count(), sayi, secim)
    }

    // Üye görünümü, başka admin ve üye bunları görmez
    const gormez = async () => {
      await s.goto(KOK + '/kart/a')
      await kartAdi(s).waitFor()
      assert.equal(await satir.count(), 0)
    }
    await s.evaluate(() => localStorage.setItem('akvaryum.uye-gorunumu', '1'))
    await s.reload()
    await gormez()
    for (const rol of ['admin', 'uye']) {
      await s.evaluate((rol) => {
        localStorage.removeItem('akvaryum.uye-gorunumu')
        sessionStorage.setItem('sahte.oturum', 'uye@ornek.test')
        localStorage.setItem('sahte.kisiler', JSON.stringify([{ eposta: 'uye@ornek.test', rol, ad: 'Ikinci Üye', uyelik: '2026-06-06T10:00:00Z', sonGiris: '2026-06-07T10:00:00Z', gorulenSurum: '99.0.0' }]))
      }, rol)
      await s.reload()
      await gormez()
      if (rol === 'admin') {
        await s.goto(KOK + '/yonetim/liste/kartlar')
        await s.getByRole('heading', { name: 'Kartlar' }).waitFor()
        assert.deepEqual([await s.getByText('Eklendi:').count(), await s.getByLabel('Sıralama').count()], [0, 0])
      }
    }
  },

  async yukleme() {
    const resim = async (s, ad) => { if (process.env.RESIM) { await s.waitForTimeout(300); await s.screenshot({ path: `${process.env.RESIM}/${ad}.png` }) } }
    const oneri = (s) => s.getByRole('complementary', { name: 'Uygulama önerisi' })
    const telefon = { en: 360, boy: 740, hasTouch: true, isMobile: true }
    const olay = (s) => s.evaluate(() => dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => { window.soruldu = (window.soruldu ?? 0) + 1; return { outcome: 'accepted' } } })))

    // Android: öneri, tarayıcının yükleme penceresi
    const a = await ac(telefon)
    await a.goto(KOK + '/')
    await a.locator('main').waitFor()
    assert.equal(await oneri(a).count(), 0, 'yüklenemeyen tarayıcıda öneri çıkmaz')
    await olay(a)
    await oneri(a).waitFor()
    await resim(a, 'oneri-360')
    const k = async (x) => x.boundingBox()
    const [o, menu, ekle] = [await k(oneri(a)), await k(a.locator('.alt-menu')), await k(a.locator('.ekle-dugmesi'))]
    assert.ok(o.y + o.height <= menu.y && ekle.y + ekle.height <= o.y, 'öneri hiçbir düğmenin üstüne gelmez')
    await a.goto(KOK + '/yonetim/ekle/kart')
    await a.getByRole('heading', { name: 'Kart ekle' }).waitFor()
    assert.equal(await oneri(a).count(), 0, 'formda öneri çıkmaz')
    await a.goto(KOK + '/')
    await a.getByRole('button', { name: 'Uygulama olarak yükle' }).click()
    assert.equal(await a.evaluate(() => window.soruldu), 1)
    await olay(a)
    await sec(a, 'Öneriyi kapat')
    await a.reload()
    await a.locator('main').waitFor()
    await olay(a)
    await a.waitForTimeout(200)
    assert.equal(await oneri(a).count(), 0, 'kapatan bir daha görmez')
    await profil(a, 'Uygulamayı yükle')
    assert.equal(await a.evaluate(() => window.soruldu), 1)
    await olay(a)
    await a.evaluate(() => dispatchEvent(new Event('appinstalled')))
    await sec(a, 'Profil menüsü')
    await a.locator('#profil-menusu').getByText('Çıkış yap').waitFor()
    await resim(a, 'menu-yuklu-360')
    assert.equal(await a.getByText('Uygulamayı yükle').count(), 0, 'yüklüyse seçenek görünmez')

    // iPhone: adımlar; karşılama penceresi açıkken öneri beklemede
    const userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
    const i = await ac({ ...telefon, userAgent, rol: 'uye' })
    await i.addInitScript(() => localStorage.setItem('sahte.yenilik', '1'))
    await i.goto(KOK + '/')
    await i.evaluate(() => localStorage.setItem('sahte.kisiler', JSON.stringify([{ eposta: 'uye@ornek.test', rol: 'uye', ad: 'Ikinci Üye', uyelik: '2026-06-06T10:00:00Z', sonGiris: '2026-06-07T10:00:00Z' }])))
    await i.reload()
    await i.locator('dialog.karsilama').waitFor()
    assert.equal(await oneri(i).isVisible(), false, 'karşılama penceresiyle üst üste gelmez')
    await i.locator('dialog.karsilama').getByRole('button', { name: 'Kapat' }).click()
    await oneri(i).waitFor()
    await i.getByRole('button', { name: 'Uygulama olarak yükle' }).click()
    await pencere(i, 'iPhone’a yükle').getByText('Listeyi aşağı kaydır').waitFor()
    await resim(i, 'iphone-360')
    assert.ok(await pencere(i, 'iPhone’a yükle').evaluate((e) => e.scrollWidth <= e.clientWidth))
    await sec(i, 'Kapat')
    await sec(i, 'Öneriyi kapat')
    await profil(i, 'Uygulamayı yükle')
    await pencere(i, 'iPhone’a yükle').waitFor()

    // Yüklü uygulamanın içinde ne öneri ne de menü satırı olur
    const y = await ac({ ...telefon, userAgent })
    await y.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
    await y.goto(KOK + '/')
    await sec(y, 'Profil menüsü')
    await y.locator('#profil-menusu').getByText('Çıkış yap').waitFor()
    assert.deepEqual([await oneri(y).count(), await y.getByText('Uygulamayı yükle').count()], [0, 0])
  },

  async turler() {
    const s = await ac()
    await s.goto(KOK + '/')
    await doldur(s, { kartlar: [{ id: 'n', turId: 'neon', ad: 'Parla', cinsiyet: { deger: 'erkek' }, evre: 'genc', hat: 'ozel', esAdlari: [{ id: 'x', ad: 'Gizlieş' }] }, { id: 'k', turId: 'karides', ad: 'Kiraz', cesit: 'Kırmızı', hat: 'seffaf' }] })
    await s.reload()
    const basliklar = () => s.locator('dialog dt').allInnerTexts()
    await s.goto(KOK + '/kart/n')
    await kartAdi(s).waitFor()
    const neon = await basliklar()
    assert.deepEqual(neon.filter((x) => /Cinsiyet|Evre|Hat|Eş|Anne|Baba/.test(x)), [])
    assert.ok(neon.includes('Çeşidi'))
    assert.equal(await s.locator('dialog').getByText(/Aile|Gizlieş|Özel tür/).count(), 0)
    await s.goto(KOK + '/kart/k')
    await s.locator('#kart-adi', { hasText: 'Kiraz' }).waitFor()
    const dd = (ad) => s.locator('dialog dt', { hasText: ad }).first().locator('+ dd')
    assert.deepEqual([await dd(/^Renk$/).innerText(), await dd('Hat türü').innerText()], ['Kırmızı', 'Şeffaf'])

    // Form türe göre değişir, gizli bilgi kayıtta kalır
    await s.goto(KOK + '/yonetim/duzenle/kart/n')
    await s.getByLabel('Çeşidi', { exact: true }).fill('Kardinal')
    assert.deepEqual([await alan(s, 'Cinsiyeti').count(), await alan(s, 'Evresi').count(), await alan(s, 'Hat türü').count(), await s.getByRole('heading', { name: 'Aile' }).count()], [0, 0, 0, 0])
    await kaydet(s)
    await dd('Çeşidi').getByText('Kardinal').waitFor()
    const n = await s.evaluate(async () => { const { YerelDepo } = await import('/testler/sahte/yerelDepo.ts'); return (await new YerelDepo().oku()).kartlar.find((k) => k.id === 'n') })
    assert.deepEqual([n.cinsiyet.deger, n.evre, n.hat, n.esAdlari[0].ad], ['erkek', 'genc', 'ozel', 'Gizlieş'])
    await s.goto(KOK + '/yonetim/ekle/kart')
    await sec(s, 'Karides')
    await s.getByLabel('Renk', { exact: true }).waitFor()
    assert.deepEqual(await alan(s, 'Hat türü').getByRole('button').allInnerTexts(), ['Renkli', 'Yarı renkli', 'Farklı renkli', 'Şeffaf', 'Siyah'])

    // Yönetim: seçili hat silinemez, alan açılıp kapanır, yeni türde de sorulur
    await s.goto(KOK + '/yonetim/turler')
    await s.locator('main li', { hasText: 'Karides' }).getByRole('button', { name: 'Düzenle' }).click()
    const p = pencere(s, 'Türü düzenle')
    await p.getByRole('button', { name: 'Şeffaf: kaldır' }).click()
    await s.getByText(/“Şeffaf” 1 kartta seçili/).waitFor()
    await p.getByRole('button', { name: 'Siyah: kaldır' }).click()
    await p.getByLabel('1. seçenek', { exact: true }).fill('Tam renkli')
    await p.getByLabel('Evresi').uncheck()
    if (process.env.RESIM) await s.screenshot({ path: process.env.RESIM + '/tur-penceresi.png' })
    await kaydet(s)
    await p.waitFor({ state: 'detached' })
    await sec(s, 'Tür ekle')
    await pencere(s, 'Tür ekle').getByLabel('Adı', { exact: true }).fill('Ahtapot')
    await pencere(s, 'Tür ekle').getByLabel('Hat türü').check()
    await kaydet(s)
    await s.getByText('en az bir seçenek').waitFor()
    await sec(s, 'Seçenek ekle')
    await pencere(s, 'Tür ekle').getByLabel('1. seçenek', { exact: true }).fill('Benekli')
    await kaydet(s)
    await pencere(s, 'Tür ekle').waitFor({ state: 'detached' })
    await s.goto(KOK + '/yonetim/ekle/kart?tur=karides')
    await s.reload()
    await sec(s, 'Karides')
    assert.deepEqual([await alan(s, 'Hat türü').getByRole('button').allInnerTexts(), await alan(s, 'Evresi').count()], [['Tam renkli', 'Yarı renkli', 'Farklı renkli', 'Şeffaf'], 0])
    await sec(s, 'Ahtapot')
    assert.deepEqual(await alan(s, 'Hat türü').getByRole('button').allInnerTexts(), ['Benekli'])
  },

  async gruplar() {
    const s = await ac({ en: 360, boy: 740, hasTouch: true, isMobile: true })
    await s.goto(KOK + '/yonetim/ekle/grup')
    await sec(s, 'Neon')
    await s.getByLabel('Adı', { exact: true }).fill('Neon Kardinal')
    const alim = (n) => s.getByRole('group', { name: `${n}. alım` })
    await alim(1).getByLabel('Nereden alındı').fill('Mavi Köşe')
    await alim(1).getByRole('button', { name: 'Yeni yer olarak ekle' }).click()
    await alim(1).getByLabel('Adet').fill('4')
    await alim(1).getByLabel('Yıl').selectOption('2026')
    await alim(1).getByLabel('Ay', { exact: true }).selectOption('8')
    await sec(s, 'Alım ekle')
    await alim(2).getByLabel('Adet').fill('2')
    await s.getByText('Toplam: 6').waitFor()
    if (process.env.RESIM) await s.screenshot({ path: process.env.RESIM + '/grup-formu.png', fullPage: true })
    await kaydet(s)
    await kartAdi(s).waitFor()
    await s.locator('dialog li', { hasText: 'Mavi Köşe' }).getByText('· 4 adet · Ağustos 2026').waitFor()
    await s.locator('dialog li', { hasText: 'Kaynağı bilinmiyor' }).getByText('· 2 adet').waitFor()
    const toplam = s.locator('dialog dt', { hasText: 'Toplam sayı' }).locator('+ dd')
    assert.equal(await toplam.innerText(), '6')

    const olen = async (adet, oncesi) => {
      await s.locator('dialog').getByRole('button', { name: 'Vefat etti' }).click()
      const p = pencere(s, 'Vefat etti')
      await p.getByLabel('Kaç tanesi öldü').fill(String(adet))
      await oncesi?.(p)
      await p.getByRole('button', { name: 'Kaydet' }).click()
      return p
    }
    const p = await olen(9)
    await s.getByText('fazla olamaz').waitFor()
    await p.getByLabel('Kaç tanesi öldü').fill('1')
    await p.getByLabel('Ölüm sebebi').fill('Yaşlılık')
    await p.getByLabel('Hangi alımdan').selectOption({ index: 1 })
    if (process.env.RESIM) await s.screenshot({ path: process.env.RESIM + '/grup-vefat.png' })
    await p.getByRole('button', { name: 'Kaydet' }).click()
    await p.waitFor({ state: 'detached' })
    await s.locator('dialog').getByText('Toplam 1 kayıp').waitFor()
    assert.equal(await toplam.innerText(), '5')
    if (process.env.RESIM) { await s.getByText('Toplam 1 kayıp').scrollIntoViewIfNeeded(); await s.screenshot({ path: process.env.RESIM + '/grup-kart.png' }) }
    await s.goto(KOK + '/gunluk')
    await s.getByText('Neon Kardinal vefat etti (1 adet). Sebep: Yaşlılık.').waitFor()
    await s.locator('main li').getByRole('link', { name: 'Neon Kardinal' }).waitFor()

    // Hem yaşayanlarda hem Anısına'da tek kart
    await s.goto(KOK + '/baliklar/neon')
    await kart(s, '5 adet').waitFor()
    assert.equal(await nufusSayisi(s), '5')
    assert.match(await metin(s, '.anisina-bolum article'), /Neon Kardinal\s+1 kayıp, Neon/)
    await kart(s, '5 adet').click()
    await olen(5)
    await s.locator('dialog dd', { hasText: 'Hepsi vefat etti' }).waitFor()
    assert.equal(await s.locator('dialog').getByRole('button', { name: 'Vefat etti' }).count(), 0)
    await s.goto(KOK + '/baliklar/neon')
    await s.locator('.anisina-bolum').getByText('6 kayıp, Neon').waitFor()
    assert.deepEqual([await s.locator('article').count(), await nufusSayisi(s)], [1, '0'])

    // Kaybı geri alma
    await kart(s, '6 kayıp').click()
    await s.locator('dialog li', { hasText: 'Sebep: Bilinmiyor' }).getByRole('button', { name: 'Geri al' }).click()
    await s.locator('dialog').getByText('Toplam 1 kayıp').waitFor()
    assert.equal(await toplam.innerText(), '5')
    await s.goto(KOK + '/gunluk')
    await s.getByText('Neon Kardinal vefat etti (1 adet)').waitFor()
    assert.equal(await s.locator('main li h3').count(), 1)
  },

  async eklerkenVefat() {
    const s = await ac({ en: 360, boy: 740, hasTouch: true, isMobile: true })
    const durum = (ad) => alan(s, 'Durumu').getByRole('button', { name: ad }).click()
    await kartEkle(s, {
      ad: 'Inci',
      oncesi: async () => {
        await s.getByLabel('Duyuru yayınla').check()
        await durum('Vefat etti')
        assert.equal(await s.getByLabel('Duyuru yayınla').count(), 0)
        await alan(s, 'Ölüm tarihi').getByLabel('Yıl').selectOption('2026')
        await alan(s, 'Ölüm tarihi').getByLabel('Ay', { exact: true }).selectOption('11')
        await alan(s, 'Ölüm tarihi').getByLabel('Gün').selectOption('')
        await alan(s, 'Ölüm tarihi').getByLabel('Tahmini').check()
        await sec(s, 'Elle yaz')
        await s.getByLabel('Sebep', { exact: true }).fill('Yaşlılık')
        await durum('Yaşıyor')
        assert.equal(await alan(s, 'Ölüm tarihi').count(), 0)
        await durum('Vefat etti')
        await alan(s, 'Ölüm tarihi').getByLabel('Yıl').selectOption('2026')
        await alan(s, 'Ölüm tarihi').getByLabel('Ay', { exact: true }).selectOption('11')
        await alan(s, 'Ölüm tarihi').getByLabel('Gün').selectOption('')
        await sec(s, 'Elle yaz')
        await s.getByLabel('Sebep', { exact: true }).fill('Yaşlılık')
        if (process.env.RESIM) await s.screenshot({ path: process.env.RESIM + '/eklerken-vefat.png', fullPage: true })
      },
    })
    await s.goto(KOK + '/baliklar')
    await s.locator('.anisina-bolum article', { hasText: 'Inci' }).waitFor()
    await s.goto(KOK + '/duyurular')
    await s.getByText('Henüz duyuru yok').waitFor()
    await s.goto(KOK + '/')
    await s.getByText('Inci vefat etti. Sebep: Yaşlılık.').waitFor()
    await s.getByText('Kasım 2026', { exact: true }).waitFor()
    await s.getByRole('link', { name: 'Tümünü gör: olaylar' }).click()
    await s.getByText('Inci vefat etti. Sebep: Yaşlılık.').waitFor()
    assert.equal(await s.locator('main li h3').count(), 1)
  },

  async yerler() {
    const s = await ac({ en: 360, boy: 740, hasTouch: true, isMobile: true })
    await s.goto(KOK + '/')
    await doldur(s, {
      kartlar: [
        ...['Ada', 'Boncuk', 'Ceviz'].map((ad) => ({ id: ad, turId: 'lepistes', ad, nereden: 'Mavi Köşe', ...(ad === 'Boncuk' && { vefat: {} }) })),
        { id: 'Defne', turId: 'lepistes', ad: 'Defne', nereden: 'Yeşil Köşe' },
      ],
    })
    await s.goto(KOK + '/yonetim')
    await s.reload()
    await s.getByText('0 yer, 2 eski yazı onayını bekliyor').waitFor()
    await s.goto(KOK + '/kart/Ada')
    await s.locator('dialog').getByText('Mavi Köşe').waitFor()
    await s.goto(KOK + '/yonetim/yerler')
    const soru = s.getByRole('group', { name: 'Mavi Köşe: aynı yer mi?' })
    await soru.getByLabel('Ceviz').uncheck()
    if (process.env.RESIM) await s.screenshot({ path: process.env.RESIM + '/yer-sorusu.png', fullPage: true })
    await soru.getByRole('button', { name: 'İşaretliler aynı yer' }).click()
    await soru.waitFor({ state: 'detached' })
    await sec(s, 'Hepsini ayrı yer olarak ekle')
    const satirlar = async () => (await s.locator('main li > span:first-child').allInnerTexts()).map((x) => x.split('\n').slice(0, 2).join(' · ')).sort()
    await s.getByText('Henüz yer listesinde olmayanlar').waitFor({ state: 'detached' })
    assert.deepEqual(await satirlar(), ['Mavi Köşe · Ada, Boncuk', 'Mavi Köşe · Ceviz', 'Yeşil Köşe · Defne'])

    // Formda: seçilmeden kaydedilmez; var olan seçilir ya da aynı adla ayrı yer açılır
    const liste = s.getByRole('list', { name: 'Kayıtlı yerler' })
    await kartEkle(s, {
      ad: 'Elma',
      oncesi: async () => {
        await s.getByLabel('Nereden alındı').fill('mavi')
        await kaydet(s)
        await s.getByText('listeden seç').first().waitFor()
        assert.equal(await liste.getByRole('button').count(), 3)
        if (process.env.RESIM) { await liste.scrollIntoViewIfNeeded(); await s.screenshot({ path: process.env.RESIM + '/yer-secme.png' }) }
        await liste.getByRole('button', { name: /Ada, Boncuk/ }).click()
      },
    })
    await kartEkle(s, {
      ad: 'Fidan',
      oncesi: async () => {
        await s.getByLabel('Nereden alındı').fill('Mavi Köşe')
        await liste.getByRole('button', { name: 'Yeni yer olarak ekle' }).click()
        await s.getByText('Taslak kaydedildi').waitFor()
        await s.waitForTimeout(350)
        await s.reload()
        await alan(s, 'Nereden alındı').getByText('Yeni yer', { exact: true }).waitFor()
      },
    })

    // Kartta yerin penceresi
    await s.goto(KOK + '/baliklar')
    await kart(s, 'Elma').click()
    await s.locator('dialog').getByRole('button', { name: 'Mavi Köşe' }).click()
    const p = pencere(s, 'Mavi Köşe')
    assert.deepEqual((await p.getByRole('link').allInnerTexts()).map((x) => x.trim()), ['Ada', 'Boncuk', 'Elma'])
    assert.equal(await p.locator('li', { hasText: 'Boncuk' }).getByLabel('vefat etti').count(), 1)
    assert.equal(await p.locator('img').count(), 0)
    if (process.env.RESIM) { await s.waitForTimeout(400); await s.screenshot({ path: process.env.RESIM + '/yer-penceresi.png' }) }
    await p.getByRole('link', { name: 'Ada' }).click()
    await s.locator('#kart-adi', { hasText: 'Ada' }).waitFor()
    await p.waitFor({ state: 'detached' })

    // Yönetim: ad değiştirme, not, taşıma, birleştirme
    await s.goto(KOK + '/yonetim/yerler')
    const satir = (ad) => s.locator('main li', { hasText: ad })
    await satir('Ada, Boncuk, Elma').getByRole('button', { name: /düzenle/ }).click()
    let d = pencere(s, 'Yeri düzenle')
    await d.getByLabel('Adı', { exact: false }).first().fill('Turuncu Köşe')
    await d.getByLabel('Kısa not').fill('Köşedeki')
    if (process.env.RESIM) { await s.waitForTimeout(400); await s.screenshot({ path: process.env.RESIM + '/yer-duzenle.png' }) }
    await d.getByRole('button', { name: 'Kaydet' }).click()
    await d.waitFor({ state: 'detached' })
    await satir('Turuncu Köşe').getByText('Köşedeki').waitFor()
    await satir('Turuncu Köşe').getByRole('button', { name: /düzenle/ }).click()
    await d.getByLabel('Elma: başka yere taşı').selectOption({ label: 'Yeşil Köşe · Defne' })
    await d.getByLabel('Elma: başka yere taşı').waitFor({ state: 'detached' })
    await d.getByLabel('Birleştirilecek yer').selectOption({ label: 'Mavi Köşe · Ceviz' })
    await d.getByRole('button', { name: 'Birleştir', exact: true }).click()
    await d.waitFor({ state: 'detached' })
    assert.deepEqual(await satirlar(), ['Mavi Köşe · Ada, Boncuk, Ceviz', 'Mavi Köşe · Fidan', 'Yeşil Köşe · Defne, Elma'])
    await satir('Defne').getByRole('button', { name: /sil/ }).click()
    await s.getByText('Bu yere bağlı balık var').waitFor()
    await sec(s, 'Yer ekle')
    await pencere(s, 'Yer ekle').getByLabel('Adı', { exact: false }).first().fill('Boş Yer')
    await pencere(s, 'Yer ekle').getByRole('button', { name: 'Kaydet' }).click()
    await satir('Boş Yer').getByRole('button', { name: /sil/ }).click()
    await satir('Boş Yer').waitFor({ state: 'detached' })
    await s.goto(KOK + '/yonetim/cop')
    await s.getByRole('main').getByText('Boş Yer').waitFor()
    await s.getByRole('main').getByText('Turuncu Köşe').waitFor()
  },

  async sayim() {
    const s = await ac({ en: 360, boy: 740, hasTouch: true, isMobile: true })
    const cek = async (ad, tam) => { if (process.env.RESIM) { await s.waitForTimeout(350); await s.screenshot({ path: `${process.env.RESIM}/${ad}.png`, fullPage: tam }) } }
    await s.goto(KOK + '/')
    await doldur(s, {
      gruplar: [
        { id: 'k', turId: 'karides', ad: 'Sakura', alimlar: [{ id: 'a', adet: 24 }], sonSayim: { yil: 2026, ay: 3 } },
        { id: 'n1', turId: 'neon', ad: 'Kardinal', alimlar: [{ id: 'a', adet: 6 }] },
        { id: 'n2', turId: 'neon', ad: 'Siyah', alimlar: [{ id: 'a', adet: 4 }] },
        { id: 's', turId: 'salyangoz', ad: 'Elma', alimlar: [{ id: 'a', adet: 3 }] },
        { id: 'l', turId: 'lepistes', ad: 'Lepi', alimlar: [{ id: 'a', adet: 3 }], sonSayim: { yil: 2026, ay: 3 } },
      ],
    })
    const dd = (ad) => s.locator('dialog.pencere dt', { hasText: ad }).locator('+ dd')
    await s.goto(KOK + '/kart/l')
    await s.reload()
    await kartAdi(s).waitFor()
    assert.equal(await s.locator('dialog').getByText(/sayım/i).count(), 0, 'lepisteste sayım görünmez')
    await s.goto(KOK + '/kart/k')
    await dd('Son sayım').getByText('Mart 2026').waitFor()

    // Satır ayarı
    await s.goto(KOK + '/yonetim/gunluk-ayarlari')
    const neon = s.getByRole('group', { name: 'Neon satırları' })
    await neon.getByRole('button', { name: 'Satır ekle' }).click()
    await neon.getByLabel('1. satır', { exact: true }).fill('Parlak')
    await neon.getByRole('button', { name: 'Kaydet' }).click()
    await s.getByText('Kaydedildi.').waitFor()
    await cek('gunluk-ayarlari', true)

    // Tek tür, satırlı
    await s.goto(KOK + '/yonetim/ekle/gunluk')
    await sec(s, 'Sayım')
    assert.deepEqual(await alan(s, 'Ne sayıldı').getByRole('button').allInnerTexts(), ['Karides', 'Neon', 'Salyangoz', 'Akvaryum sayımı'])
    await kaydet(s)
    await s.getByText('Neyi saydığını seçmelisin.').waitFor()
    await sec(s, 'Karides')
    assert.equal(await s.getByLabel('Başlık').inputValue(), 'Karides Sayımı 1')
    const karides = alan(s, 'Karides')
    await sec(s, 'Satırlara böl')
    for (const [ad, n] of [['Kırmızı', 12], ['Mavi', 5], ['Şeffaf', 3]]) await karides.getByLabel(ad).fill(String(n))
    await karides.getByText('Toplam: 20').waitFor()
    await cek('sayim-formu', true)
    await kaydet(s)
    const p = pencere(s, 'Kaydetmeden önce')
    await p.getByText('Kartta 24, sayımda 20. Fark: −4').waitFor()
    const pk = p.getByRole('button', { name: 'Kaydet' })
    assert.ok(await pk.isDisabled(), 'seçmeden kaydedilmez')
    await p.getByRole('button', { name: 'Kayıp olarak işle' }).click()
    await cek('sayim-sorusu')
    await pk.click()
    await s.getByText('Karides Sayımı 1').waitFor()
    await s.getByText('Sakura vefat etti (4 adet). Sayımda fark edildi.').waitFor()
    await s.goto(KOK + '/kart/k')
    await dd('Toplam sayı').getByText('20').waitFor()
    await cek('sayim-kart')
    await dd('Son sayım').getByRole('button', { name: /· 20 adet$/ }).click()
    await pencere(s, 'Sayım kaydı').getByText('Kırmızı 12').waitFor()
    await cek('sayim-penceresi')
    assert.ok(await pencere(s, 'Sayım kaydı').evaluate((d) => d.getBoundingClientRect().width < 345), 'pencere ekrana sığar')
    await pencere(s, 'Sayım kaydı').getByRole('button', { name: 'Kapat' }).click()
    await s.getByRole('heading', { name: 'Sayım geçmişi' }).waitFor()

    // Akvaryum sayımı: yaklaşıkta hazır yanıt Dokunma, iki gruba dağıtma
    await s.goto(KOK + '/yonetim/ekle/gunluk')
    await sec(s, 'Sayım')
    await sec(s, 'Akvaryum sayımı')
    await karides.getByLabel('Adet').fill('22')
    await karides.getByLabel('Yaklaşık').check()
    await karides.getByText('Önceki: 20 · Fark: +2').waitFor()
    await alan(s, 'Neon').getByLabel('Adet').fill('7')
    await alan(s, 'Büyük salyangozlar').getByLabel('Adet').fill('3')
    await cek('akvaryum-formu', true)
    await kaydet(s)
    const bolum = (ad) => p.getByRole('region', { name: ad })
    assert.equal(await bolum('Karides').getByRole('button', { name: 'Dokunma' }).getAttribute('aria-pressed'), 'true')
    assert.equal(await bolum('Büyük salyangozlar').count(), 0)
    await bolum('Neon').getByRole('button', { name: 'Yalnızca sayıyı düzelt' }).click()
    await bolum('Neon').getByLabel(/Kardinal/).fill('1')
    assert.ok(await pk.isDisabled(), 'dağılım tamamlanmalı')
    await bolum('Neon').getByLabel(/Siyah/).fill('2')
    await cek('akvaryum-sorusu')
    await pk.click()
    await s.getByText('Akvaryum Sayımı 1').waitFor()
    await s.getByText('~22 adet').waitFor()
    await cek('sayim-gunluk', true)
    await s.getByRole('group', { name: 'Türe göre süz' }).getByRole('button', { name: 'Sayım' }).click()
    assert.equal(await s.locator('main li h3').count(), 2)
    await s.goto(KOK + '/kart/n2')
    await dd('Toplam sayı').getByText('2', { exact: true }).waitFor()
    await s.goto(KOK + '/kart/k')
    await dd('Son sayım').getByText(/~22 adet$/).waitFor()
    await dd('Toplam sayı').getByText('20').waitFor()

    // Silme: bağlı kayıp sorulur; geri al ikisini de döndürür
    await s.goto(KOK + '/gunluk')
    await s.getByRole('button', { name: 'Karides Sayımı 1: sil' }).click()
    const sp = pencere(s, 'Günlük kaydını sil')
    await sp.getByText('Sakura: 4 kayıp').waitFor()
    assert.ok(await sp.getByRole('button', { name: 'Sil', exact: true }).isDisabled())
    await sp.getByRole('button', { name: 'Geri al' }).click()
    await cek('sayim-sil')
    await sp.getByRole('button', { name: 'Sil', exact: true }).click()
    await s.getByText('Sakura vefat etti (4 adet)').waitFor({ state: 'detached' })
    await s.goto(KOK + '/kart/k')
    await dd('Toplam sayı').getByText('24').waitFor()
    await s.goto(KOK + '/yonetim/cop')
    await s.locator('main li', { hasText: 'Karides Sayımı 1' }).getByRole('button', { name: 'Geri al' }).click()
    await s.getByText('Geri alındı.').waitFor()
    await s.goto(KOK + '/kart/k')
    await dd('Toplam sayı').getByText('20').waitFor()

    // Düzenleme: bağlı kayıp sorulur, geri alınınca fark yeniden hesaplanır
    await s.goto(KOK + '/gunluk')
    await s.getByRole('link', { name: 'Akvaryum Sayımı 1: düzenle' }).click()
    await alan(s, 'Neon').getByLabel('Adet').fill('11')
    await kaydet(s)
    await p.getByText('Siyah: sayı düzeltmesi (−2)').waitFor()
    await p.getByRole('button', { name: 'Geri al' }).click()
    await p.getByText('Kartta 10, sayımda 11. Fark: +1').waitFor()
    await p.getByRole('button', { name: 'Yavru olarak ekle' }).click()
    await p.getByLabel(/Siyah/).fill('1')
    await pk.click()
    await p.waitFor({ state: 'detached' })
    await s.goto(KOK + '/kart/n2')
    await dd('Toplam sayı').getByText('5', { exact: true }).waitFor()
    await s.locator('dialog li', { hasText: 'Yavru' }).getByText(/sayımda fark edildi/).waitFor()

    // Sayımı kapatınca karttan ve formdan kalkar
    await s.goto(KOK + '/yonetim/turler')
    await s.locator('main li', { hasText: 'Karides' }).getByRole('button', { name: 'Düzenle' }).click()
    await pencere(s, 'Türü düzenle').getByLabel('Sayım yapılır').uncheck()
    await pencere(s, 'Türü düzenle').getByRole('button', { name: 'Kaydet' }).click()
    await pencere(s, 'Türü düzenle').waitFor({ state: 'detached' })
    await s.goto(KOK + '/kart/k')
    await kartAdi(s).waitFor()
    assert.equal(await s.locator('dialog dt', { hasText: 'Son sayım' }).count(), 0)
  },

  async gunlukSirasi() {
    const yil = new Date().getFullYear() - 1
    const k = (id, gun, ek) => ({ id, tur: 'not', metin: id, tarih: { yil, ay: 10, gun }, ...ek })
    const veri = { gunluk: [k('yirmi', 20), k('on', 10), k('birinci'), k('ikinci'), k('yalnizyil', undefined, { tarih: { yil } })] }
    const sira = (s) => s.locator('main li p.max-w-prose').allInnerTexts()
    const bekle = (s, l) => s.waitForFunction((l) => [...document.querySelectorAll('main li p.max-w-prose')].map((e) => e.innerText).join() === l, l.join()).catch(async () => assert.deepEqual(await sira(s), l))

    const s = await ac()
    await s.goto(KOK + '/')
    await doldur(s, veri)
    await s.goto(KOK + '/gunluk')
    await s.reload()
    await bekle(s, ['yirmi', 'on', 'birinci', 'ikinci', 'yalnizyil'])
    await s.getByText(`Ekim ${yil}`, { exact: true }).nth(2).waitFor()
    assert.equal(await s.locator('main li', { hasText: 'ikinci' }).getByText(/önce/).count(), 0, 'günü belirsizde süre yazmaz')
    assert.equal(await s.locator('main li', { hasText: 'yirmi' }).getByText(/önce/).count(), 1)
    const tutamak = (ad) => s.locator('main li', { hasText: ad }).getByRole('button', { name: /sürükleyerek/ })
    assert.deepEqual([await tutamak('yirmi').count(), await tutamak('birinci').count()], [0, 1])
    await tutamak('ikinci').dragTo(s.locator('main li', { hasText: 'on' }).first(), { targetPosition: { x: 200, y: 8 } })
    await bekle(s, ['yirmi', 'ikinci', 'on', 'birinci', 'yalnizyil'])
    await tutamak('birinci').focus()
    await s.keyboard.press('ArrowUp')
    await bekle(s, ['yirmi', 'ikinci', 'birinci', 'on', 'yalnizyil'])
    if (process.env.RESIM) await s.screenshot({ path: process.env.RESIM + '/gunluk-sira-1280.png' })
    await s.reload()
    await bekle(s, ['yirmi', 'ikinci', 'birinci', 'on', 'yalnizyil'])
    // Üye aynı sırayı görür, düğmeleri görmez
    await s.evaluate(() => sessionStorage.setItem('sahte.oturum', 'uye@ornek.test'))
    await s.reload()
    await bekle(s, ['yirmi', 'ikinci', 'birinci', 'on', 'yalnizyil'])
    assert.equal(await s.getByRole('button', { name: /taşı/ }).count(), 0)

    const t = await ac({ en: 360, boy: 740, hasTouch: true, isMobile: true })
    await t.goto(KOK + '/')
    await doldur(t, veri)
    await t.goto(KOK + '/gunluk')
    await t.reload()
    const satir = t.locator('main li', { hasText: 'ikinci' })
    await satir.getByRole('button', { name: /yukarı taşı/ }).tap()
    await bekle(t, ['yirmi', 'on', 'ikinci', 'birinci', 'yalnizyil'])
    await satir.getByRole('button', { name: /yukarı taşı/ }).tap()
    await bekle(t, ['yirmi', 'ikinci', 'on', 'birinci', 'yalnizyil'])
    await satir.getByRole('button', { name: /aşağı taşı/ }).tap()
    await bekle(t, ['yirmi', 'on', 'ikinci', 'birinci', 'yalnizyil'])
    assert.ok(await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (process.env.RESIM) await t.screenshot({ path: process.env.RESIM + '/gunluk-sira-360.png', fullPage: true })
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
