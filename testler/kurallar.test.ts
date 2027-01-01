import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  cogulYap, degisiklikleriUygula, dosyaAdi, esAdListesi, esIdleri, esTekrari, etiketSecimi, etkinVeri, gelisYazisi, goster, kartHatalari, katilimMetni, kayittakiFotolar, olumKaydi, olumSebebi, saglikDurumu, saglikKayitlari, tahminYaz, toplamCanli,
  turSayisi, yasBilgisi, yavrulari, yeniMi, yetiskinOzeti,
} from '../src/alan/kurallar'
import { alimYaz, grupAlimlari, grupBitti, grupHatalari, grupSayisi, kayipSayisi } from '../src/alan/grup'
import { bekleyenYerler, yerBalikAdlari, yerBaliklari, yerEksik } from '../src/alan/yer'
import { farkMetni, oncekiSayim, sayimAcik, sayimBasligi, sayimGecmisi, sayimHazirla, sayimSorulari, turSayimi } from '../src/alan/sayim'
import { gunlukSirasi } from '../src/alan/gunluk'
import { gorunen, hatAdi, turAyari } from '../src/alan/turAyari'
import { basHarfler, kisiRengi, RENK_SAYISI, yeniRenk } from '../src/alan/kisi'
import { kacirilanlar, okunmamislar, surumFarki } from '../src/alan/okunma'
import { farkiAyarla, simdi as suAn } from '../src/alan/saat'
import { anOnceYaz, aralikYaz, denBeri, gunBasligi, gunOnceYaz, isodan, kesinOnce, siraAnahtari, tarihSaatYaz, tarihYaz } from '../src/alan/tarih'
import { yeniKayit, type Grup, type GunlukKaydi, type Kart, type Tur, type Veri, type Yer } from '../src/alan/tipler'
import { GUNCELLEMELER, type Guncelleme } from '../src/ayarlar/guncellemeler'
import { islemlerOlustur, type Islemler } from '../src/veri/islemler'
import { yedekCoz, yedekOlustur, yedekYukle } from '../src/veri/yedek'
import { YerelDepo } from './sahte/yerelDepo'

// Her test kendi geçici veritabanını kullanır; gerçek kayıtlara dokunmaz.
let depo: YerelDepo
let v: Veri
let i: Islemler
let sayac = 0

const kart = (id: string, ek: Partial<Kart> = {}): Kart => ({ ...yeniKayit(), id, turId: 'lepistes', ...ek })
const grup = (id: string, ek: Partial<Grup> = {}): Grup => ({ ...yeniKayit(), id, turId: 'neon', ...ek })
const bul = (id: string) => v.kartlar.find((k) => k.id === id)!
const foto = async (id: string, icerik = id) =>
  depo.fotoKoy({ ...yeniKayit(), id, genislik: 4, yukseklik: 3 }, new Blob([icerik + '-B'], { type: 'image/jpeg' }), new Blob([icerik + '-K'], { type: 'image/jpeg' }))

function kur(d: YerelDepo) {
  return islemlerOlustur({ depo: d, oku: () => v, yazildi: (x) => void (v = degisiklikleriUygula(v, x)) })
}
beforeEach(async () => {
  depo = new YerelDepo(`test-${++sayac}`)
  v = await depo.oku()
  const asil = kur(depo)
  // Her işlemden sonra veri gerçekten veritabanından yeniden okunur.
  i = new Proxy(asil, {
    get: (h, a: keyof Islemler) => async (...p: never[]) => {
      await (h[a] as (...x: never[]) => Promise<void>).apply(h, p)
      v = await depo.oku()
    },
  })
})
afterEach(() => depo.kapat())

describe('başlangıç', () => {
  it('site boş açılır, yalnızca tür listesi gelir', () => {
    const { turler, ...gerisi } = v
    expect(turler.map((t) => t.ad).sort()).toEqual(['Karides', 'Lepistes', 'Neon', 'Salyangoz', 'Vatoz', 'Çöpçü'].sort())
    expect(Object.values(gerisi).flat()).toEqual([])
    expect(toplamCanli(v)).toBeUndefined()
  })
  it('silinen hazır tür, site yeniden açılınca geri gelmez', async () => {
    await i.sil('turler', 'vatoz')
    await i.kaliciSil('turler', 'vatoz')
    const tekrar = new YerelDepo(`test-${sayac}`)
    expect((await tekrar.oku()).turler).toHaveLength(5)
    await tekrar.kapat()
  })
})

describe('nüfus sayımı', () => {
  it('yaşayan kartlar ile grup adetlerini toplar', async () => {
    await i.kartKaydet(kart('a'))
    await i.kartKaydet(kart('b', { vefat: {} }))
    await i.kaydet('gruplar', grup('g', { turId: 'lepistes', adet: 5 }))
    await i.kaydet('gruplar', grup('n', { adet: 10 }))
    expect(turSayisi(v, 'lepistes')).toBe(6)
    expect(toplamCanli(v)).toBe(16)
  })
  it('sayı girilmediyse tanımsızdır, silinen sayılmaz', async () => {
    await i.kaydet('gruplar', grup('n'))
    expect(turSayisi(v, 'neon')).toBeUndefined()
    await i.kartKaydet(kart('a'))
    await i.sil('kartlar', 'a')
    expect(turSayisi(v, 'lepistes')).toBeUndefined()
  })
  it('Ana Sayfa yalnızca yetişkinleri sayar, evresi boş olan yetişkindir', async () => {
    await i.kartKaydet(kart('a', { cinsiyet: { deger: 'erkek' } }))
    await i.kartKaydet(kart('b', { evre: 'yetiskin', cinsiyet: { deger: 'disi' } }))
    await i.kartKaydet(kart('c', { evre: 'genc', cinsiyet: { deger: 'disi' } }))
    await i.kaydet('gruplar', grup('y', { turId: 'lepistes', evre: 'yavru', adet: 12 }))
    expect(yetiskinOzeti(v, 'lepistes')).toEqual({ yetiskin: 2, erkek: 1, disi: 1, genc: 1, yavru: 12 })
  })
})

describe('aile', () => {
  it('birden fazla eş: bağlantı karşılıklıdır, yalnızca çıkarılan iki taraftan kalkar', async () => {
    for (const id of 'abcd') await i.kartKaydet(kart(id))
    await i.kartKaydet({ ...bul('a'), esIds: ['b', 'c', 'b'] })
    expect([esIdleri(bul('a')), esIdleri(bul('b')), esIdleri(bul('c'))]).toEqual([['b', 'c'], ['a'], ['a']])
    await i.kartKaydet({ ...bul('d'), esIds: ['c'] })
    expect(esIdleri(bul('c'))).toEqual(['a', 'd'])
    await i.kartKaydet({ ...bul('a'), esIds: ['c'] })
    expect('abcd'.split('').map((x) => esIdleri(bul(x)))).toEqual([['c'], [], ['a', 'd'], ['c']])
  })
  it('tek eşli eski kayıt okunur, kaydedilince kayıpsız yeni biçime geçer', async () => {
    const ad = { id: 'x', ad: 'Duman', not: 'Gri' }
    await depo.uygula([kart('a', { esId: 'b' }), kart('b', { esIds: ['a'] }), kart('c', { esAd: ad })].map((koy) => ({ tablo: 'kartlar', koy })))
    v = await depo.oku()
    expect([esIdleri(bul('a')), esAdListesi(bul('c'))]).toEqual([['b'], [ad]])
    await i.kartKaydet({ ...bul('a'), esIds: ['b', 'c'] })
    expect(bul('a')).toMatchObject({ esIds: ['b', 'c'] })
    expect([bul('a').esId, esIdleri(bul('b')), esIdleri(bul('c')), esAdListesi(bul('c')), bul('c').esAd]).toEqual([undefined, ['a'], ['a'], [ad], undefined])
    await i.vefatEt('b', {})
    expect([esIdleri(bul('a')), esIdleri(bul('b'))]).toEqual([['b', 'c'], ['a']])
    const yeni = new YerelDepo(`test-${sayac}-es`)
    await yedekYukle(yeni, await yedekCoz(await yedekOlustur(depo, await depo.oku())))
    expect((await yeni.oku()).kartlar).toEqual((await depo.oku()).kartlar)
    await yeni.kapat()
  })
  it('aynı eş hem kartıyla hem adıyla yazılamaz; kartı bağlanan eşin boş adı kalkar', async () => {
    await i.kartKaydet(kart('a', { ad: 'Ayla', esAdlari: [{ id: 'x', ad: 'bora' }, { id: 'y', ad: 'Can' }] }))
    await i.kartKaydet(kart('b', { ad: 'Bora', esIds: ['a'] }))
    expect([esIdleri(bul('a')), esAdListesi(bul('a')).map((e) => e.ad)]).toEqual([['b'], ['Can']])
    const t = (ad: string) => esTekrari(v.kartlar, { ...bul('a'), esAdlari: [{ id: 'x', ad }, { id: 'y', ad: 'Can' }] })
    expect([t('BORA '), t('can'), t('Işık')]).toEqual(['BORA zaten eşleri arasında.', 'Can zaten eşleri arasında.', ''])
  })
  it('kendisi eşi ya da ebeveyni olamaz, soy döngüsü kurulamaz', async () => {
    await expect(kur(depo).kartKaydet(kart('a', { esIds: ['a'] }))).rejects.toThrow('kendi eşi')
    await expect(kur(depo).kartKaydet(kart('a', { anneId: { deger: 'a' } }))).rejects.toThrow('kendi annesi')
    await i.kartKaydet(kart('anne'))
    await i.kartKaydet(kart('kiz', { anneId: { deger: 'anne' } }))
    await i.kartKaydet(kart('torun', { anneId: { deger: 'kiz' } }))
    expect(kartHatalari(v.kartlar, { ...bul('anne'), babaId: { deger: 'torun' } })).toHaveLength(1)
    expect(yavrulari(v.kartlar, 'anne').map((k) => k.id)).toEqual(['kiz'])
  })
})

describe('vefat', () => {
  beforeEach(async () => {
    await i.kartKaydet(kart('a', { ad: 'Mavi', gelisTarihi: { yil: 2026, ay: 3 } }))
    await i.kartKaydet(kart('b', { esIds: ['a'] }))
  })
  it('kart kalır, nüfus azalır, günlüğe kayıt düşer, eş korunur', async () => {
    await i.vefatEt('a', { tarih: { yil: 2026, ay: 10, gun: 4 } })
    expect(turSayisi(v, 'lepistes')).toBe(1)
    expect(v.gunluk).toMatchObject([{ tur: 'olum', kartIds: ['a'], metin: 'Mavi vefat etti. Sebep: Bilinmiyor.', tarih: { gun: 4 } }])
    expect([esIdleri(bul('a')), esIdleri(bul('b'))]).toEqual([['b'], ['a']])
    expect(olumSebebi(bul('a'))).toBe('Bilinmiyor')
  })
  it('sebep sonradan yazılınca günlük de düzelir, geri alınınca kayıt çöpe gider', async () => {
    await i.vefatEt('a', {})
    await i.kartKaydet({ ...bul('a'), vefat: { sebep: { deger: 'Yaşlılık', tahmini: true } } })
    expect(v.gunluk[0].metin).toBe('Mavi vefat etti. Sebep: Yaşlılık (Tahmini).')
    await i.vefatiGeriAl('a')
    expect(turSayisi(v, 'lepistes')).toBe(2)
    expect(etkinVeri(v).gunluk).toEqual([])
  })
  it('geliş tarihinden önce ölüm kabul edilmez', async () => {
    await expect(kur(depo).vefatEt('a', { tarih: { yil: 2025 } })).rejects.toThrow('önce olamaz')
  })
})

describe('sağlık ve ölüm sebebi', () => {
  const uzun = 'Kuyruğunda küçük bir yırtık vardı, tuzlu suda beklettim ve iki haftada kendiliğinden kapandı.'
  it('eski sağlık notları kaybolmadan yeni kayda geçer, gizlenen alanlar durur', async () => {
    const eski = kart('a', { saglik: [{ tarih: { yil: 2026, ay: 8, gun: 2 }, metin: 'Beyaz benek' }, { metin: uzun }], ayirtEdici: 'Benekli', not: 'Uysal' })
    expect(saglikKayitlari(eski)).toMatchObject([{ baslik: 'Beyaz benek', baslangic: { ay: 8 } }, { aciklama: uzun }])
    expect(saglikDurumu(eski)).toBe('Sağlıklı')
    await depo.uygula([{ tablo: 'kartlar', koy: eski }])
    v = await depo.oku()
    await i.kartKaydet({ ...bul('a'), ad: 'Mavi' })
    expect(bul('a')).toMatchObject({ ayirtEdici: 'Benekli', not: 'Uysal', hastaliklar: [{ baslik: 'Beyaz benek' }, { aciklama: uzun }] })
    expect(bul('a').saglik).toBeUndefined()
    expect(saglikKayitlari(bul('a'))).toEqual(saglikKayitlari(eski))
  })
  it('süren hastalık "Hasta", iyileşince "Sağlıklı", ölünce "Vefat etti"', () => {
    const s = { id: 's', baslik: 'Benek' }
    expect(saglikDurumu(kart('a', { hastaliklar: [{ ...s, suruyor: true }] }))).toBe('Hasta')
    expect(saglikDurumu(kart('a', { hastaliklar: [{ ...s, iyilesme: { yil: 2026 } }] }))).toBe('Sağlıklı')
    expect(saglikDurumu(kart('a', { hastaliklar: [{ ...s, suruyor: true }], vefat: {} }))).toBe('Vefat etti')
    expect(kartHatalari([], kart('a', { hastaliklar: [{ id: 's', baslik: ' ' }] }))).toHaveLength(1)
  })
  it('sebep sağlık kaydına bağlanır, ad değişince uyar, kayıt silinince düz yazı kalır, geri alınca kayıt durur', async () => {
    await i.kartKaydet(kart('a', { ad: 'Mavi', saglik: [{ metin: 'Eski not' }] }))
    await i.vefatEt('a', { saglikId: 's', sebep: { deger: '', tahmini: true } }, { id: 's', baslik: 'Beyaz benek', suruyor: true })
    expect(olumKaydi(bul('a'))?.baslik).toBe('Beyaz benek')
    expect(v.gunluk[0].metin).toBe('Mavi vefat etti. Sebep: Beyaz benek (Tahmini).')
    await i.kartKaydet({ ...bul('a'), hastaliklar: bul('a').hastaliklar!.map((s) => (s.id === 's' ? { ...s, baslik: 'Mantar' } : s)) })
    expect([olumSebebi(bul('a')), v.gunluk[0].metin]).toEqual(['Mantar (Tahmini)', 'Mavi vefat etti. Sebep: Mantar (Tahmini).'])
    const bagliKart = bul('a')
    await i.kartKaydet({ ...bagliKart, hastaliklar: bagliKart.hastaliklar!.filter((s) => s.id !== 's') })
    expect([olumSebebi(bul('a')), bul('a').vefat?.saglikId, olumKaydi(bul('a'))]).toEqual(['Mantar (Tahmini)', undefined, undefined])
    await i.kartKaydet(bagliKart)
    await i.vefatiGeriAl('a')
    expect(bul('a').vefat).toBeUndefined()
    expect(bul('a').hastaliklar).toHaveLength(2)
  })
  it('önceki sürümün sebepsiz günlük metni de güncellenir, elle yazılana dokunulmaz', async () => {
    await i.kartKaydet(kart('a', { ad: 'Mavi' }))
    await i.vefatEt('a', {})
    await i.kaydet('gunluk', { ...v.gunluk[0], metin: 'Mavi vefat etti.' })
    await i.kartKaydet({ ...bul('a'), vefat: { sebep: { deger: 'Yaşlılık' } } })
    expect(v.gunluk[0].metin).toBe('Mavi vefat etti. Sebep: Yaşlılık.')
    await i.kaydet('gunluk', { ...v.gunluk[0], metin: 'Özledik.' })
    await i.kartKaydet({ ...bul('a'), vefat: {} })
    expect(v.gunluk[0].metin).toBe('Özledik.')
  })
  it('yeni fotoğraf alanları da kullanılan sayılır', () => {
    expect(kayittakiFotolar({ gorselAcik: { fotoId: '1' }, kapakFotoAcik: { fotoId: '2' }, hastaliklar: [{ fotolar: [{ fotoId: '3' }] }, {}] })).toEqual(['1', '2', '3'])
  })
})

describe('kartı olmayan akrabalar', () => {
  it('kart açılınca bağlantı o karta döner', async () => {
    const ad = (id: string, ek = {}) => ({ id, ad: id, ...ek })
    await i.kartKaydet(kart('a', { cinsiyet: { deger: 'disi' }, esAd: ad('Es'), anneAd: ad('Anne', { vefat: true, tahmini: true, not: 'Kırmızı' }), yavruAdlari: [ad('Y1'), ad('Y2')] }))
    await i.akrabayaKartAc('a', 'esAdlari', 'Es')
    await i.akrabayaKartAc('a', 'anneAd', 'Anne')
    await i.akrabayaKartAc('a', 'yavruAdlari', 'Y1')
    const a = bul('a')
    const adli = (x: string) => v.kartlar.find((k) => k.ad === x)!
    expect([a.esIds, adli('Es').esIds, a.anneId]).toEqual([[adli('Es').id], ['a'], { deger: adli('Anne').id, tahmini: true }])
    expect(adli('Anne')).toMatchObject({ vefat: {}, not: 'Kırmızı', cinsiyet: { deger: 'disi' }, turId: 'lepistes' })
    expect(adli('Y1').anneId?.deger).toBe('a')
    expect([a.esAd, a.anneAd, a.yavruAdlari]).toEqual([undefined, undefined, [ad('Y2')]])
  })
  it('formda seçilen yavruların ebeveyni cinsiyete göre yazılır, çıkarılınca kalkar', async () => {
    for (const id of 'bcd') await i.kartKaydet(kart(id, id === 'b' ? { babaAd: { id: 'x', ad: 'Eski' } } : {}))
    await i.kartKaydet(kart('a', { cinsiyet: { deger: 'erkek' } }), {}, ['b', 'c'])
    expect([bul('b').babaId?.deger, bul('b').babaAd, bul('c').babaId?.deger]).toEqual(['a', undefined, 'a'])
    await i.kartKaydet(bul('a'), {}, ['c'])
    expect(yavrulari(v.kartlar, 'a').map((k) => k.id)).toEqual(['c'])
    await i.kartKaydet(bul('a'))
    expect(bul('c').babaId?.deger).toBe('a')
    await expect(kur(depo).kartKaydet(kart('e'), {}, ['d'])).rejects.toThrow('cinsiyetini')
    await expect(kur(depo).kartKaydet({ ...bul('a'), anneId: { deger: 'd' } }, {}, ['c', 'd'])).rejects.toThrow('ebeveyni olamaz')
  })
})

describe('boş alanlar ve metinler', () => {
  it('boş alan - görünür, tahmini işareti eklenir', () => {
    expect([goster(undefined), goster('  '), goster(0), tahminYaz(undefined, true), tahminYaz('Erkek', true)]).toEqual(['-', '-', '0', '-', 'Erkek (Tahmini)'])
  })
  it('tarihler Türkçedir ve eksik girilebilir', () => {
    expect([tarihYaz({ yil: 2026, ay: 12, gun: 31 }), tarihYaz({ yil: 2026, ay: 8 }), tarihYaz({ yil: 2026 })]).toEqual(['31 Ara 2026', 'Ağustos 2026', '2026'])
    expect(kesinOnce({ yil: 2026 }, { yil: 2026, ay: 5 })).toBe(false)
  })
  it('saatler cihazın değil Türkiye\'nin saatidir', () => {
    expect(tarihSaatYaz('2026-06-16T20:39:00Z')).toBe('16 Haz 2026, Saat 23:39')
    expect(tarihSaatYaz('2026-12-31T21:05:00Z')).toBe('1 Oca 2027, Saat 00:05')
    expect(isodan('2026-12-31T22:00:00Z')).toEqual({ yil: 2027, ay: 1, gun: 1 })
  })
  it('tarih eki yılın okunuşuna uyar', () => {
    expect(['2026', '2027', '2030', '2033'].map((y) => denBeri(`${y}-01-01T10:00:00Z`))).toEqual(["1 Oca 2026'dan beri", "1 Oca 2027'den beri", "1 Oca 2030'dan beri", "1 Oca 2033'ten beri"])
  })
  it('süre bütün sitede aynı kurala uyar', () => {
    const t = (yil: number, ay?: number, gun?: number) => ({ yil, ay, gun })
    const simdi = t(2027, 1, 1)
    expect([t(2027, 1, 1), t(2026, 12, 31), t(2026, 12, 5), t(2026, 11, 28), t(2025, 8, 1), t(2026, 1, 1), t(2026, 8), t(2025), t(2027, 2, 3)].map((x) => gunOnceYaz(x, simdi)))
      .toEqual(['Bugün', 'Dün', '27 gün önce', '1 ay 4 gün önce', '1 yıl 5 ay önce', '1 yıl önce', '5 ay önce', '2 yıl önce', '3 Şub 2027'])
    expect([aralikYaz(t(2026, 1, 31), t(2026, 2, 28)), aralikYaz(t(2026, 1, 31), t(2026, 3, 1)), aralikYaz(t(2024, 2, 29), t(2025, 2, 28))]).toEqual(['1 ay', '1 ay 1 gün', '1 yıl'])
    const an = Date.parse('2027-01-01T12:00:00Z')
    const once = (sn: number) => anOnceYaz(new Date(an - sn * 1000).toISOString(), an)
    expect([once(-3), once(5), once(1800), once(3600), once(86399), once(27 * 86400), once(33 * 86400)]).toEqual(['Az önce', 'Az önce', '30 dakika önce', '1 saat önce', '23 saat önce', '27 gün önce', '1 ay 3 gün önce'])
  })
  it('kapaktaki geliş yazısı ve tahmini işareti', () => {
    const simdi = { yil: 2027, ay: 1, gun: 1 }
    const y = (ek: Partial<Kart>) => gelisYazisi(kart('a', ek), simdi)
    expect(y({ gelisTarihi: { yil: 2026, ay: 12, gun: 29 } })).toBe('3 gün önce geldi')
    expect(y({ gelisTarihi: { yil: 2026, ay: 8 } })).toBe('5 ay önce geldi (Tahmini)')
    expect(y({ gelisTarihi: { yil: 2025 } })).toBe('2 yıl önce geldi (Tahmini)')
    expect(y({ gelisTarihi: { yil: 2026, ay: 12, gun: 31, tahmini: true } })).toBe('Dün geldi (Tahmini)')
    expect([y({}), y({ gelisTarihi: { yil: 2026 }, vefat: {} })]).toEqual([undefined, undefined])
    const d = (yil: number, ay?: number, gun?: number) => y({ gelis: 'dogum', gelisTarihi: { yil, ay, gun } })
    expect(d(2026, 9)).toBe('Akvaryumda doğdu · 4 aylık (Tahmini)')
    expect(gelisYazisi(kart('a', { gelis: 'dogum', gelisTarihi: { yil: 2026, ay: 9 } }), { yil: 2027, ay: 1, gun: 20 })).toBe('Akvaryumda doğdu · 4 aylık (Tahmini)')
    expect([d(2026, 12, 29), d(2026, 11, 28), d(2025, 8, 1), d(2025, 1, 1), d(2027, 1, 1)]).toEqual(['3 günlük', '1 ay 4 günlük', '1 yıl 5 aylık', '2 yaşında', '1 günden küçük'].map((x) => 'Akvaryumda doğdu · ' + x))
    expect([y({ gelis: 'dogum' }), d(2027, 2, 1)]).toEqual(['Akvaryumda doğdu', 'Akvaryumda doğdu'])
  })
  it('yaş: alınanda akvaryum yaşı, doğanda yaşı; ölümde durur', () => {
    const simdi = { yil: 2027, ay: 1, gun: 1 }
    const y = (ek: Partial<Kart>) => Object.values(yasBilgisi(kart('a', ek), simdi)).join(': ')
    expect(y({ gelis: 'alinma', gelisTarihi: { yil: 2025, ay: 11, gun: 1 } })).toBe('Akvaryum yaşı: 1 yıl 2 ay')
    expect(y({ gelis: 'dogum', gelisTarihi: { yil: 2026, ay: 11 } })).toBe('Yaşı: 2 ay (Tahmini)')
    expect(y({ gelisTarihi: { yil: 2026, ay: 1, gun: 5 }, vefat: { tarih: { yil: 2026, ay: 3, gun: 8 } } })).toBe('Akvaryum yaşı: 2 ay 3 gün')
    expect([y({}), y({ gelisTarihi: { yil: 2026 }, vefat: {} })]).toEqual(['Akvaryum yaşı: -', 'Akvaryum yaşı: -'])
  })
  it('"Yeni" yalnızca ilk 7 gün, günü kesin ve yaşayan balıkta', () => {
    const an = Date.parse('2027-01-10T12:00:00Z')
    const y = (ek: Partial<Kart>) => yeniMi(kart('a', ek), an)
    const t = (gun?: number) => ({ yil: 2027, ay: 1, gun })
    expect([y({ gelisTarihi: t(10) }), y({ gelisTarihi: t(4) }), y({ gelisTarihi: t(3) }), y({ gelisTarihi: t(11) })]).toEqual([true, true, false, false])
    expect([y({ gelisTarihi: t() }), y({ gelisTarihi: { ...t(9), tahmini: true } }), y({ gelisTarihi: t(9), vefat: {} }), y({})]).toEqual([false, false, false, false])
    // Doğanda doğum tarihi varsa kartın eklenme anına hiç bakılmaz.
    const d = (ek: Partial<Kart>) => y({ gelis: 'dogum', olusturma: '2027-01-10T11:00:00Z', ...ek })
    expect([d({ gelisTarihi: t(4) }), d({ gelisTarihi: t(3) }), d({ gelisTarihi: t() }), d({ gelisTarihi: { yil: 2027 } }), d({ gelisTarihi: { yil: 2026, ay: 9 } }), d({ gelisTarihi: t(11) })]).toEqual([true, false, false, false, false, false])
    expect([d({}), d({ evre: 'yavru' }), d({ evre: 'genc' }), d({ evre: 'yetiskin' }), d({ olusturma: '2027-01-03T12:00:00Z' }), d({ olusturma: undefined })]).toEqual([true, true, false, false, false, false])
  })
  it('"Yeni" etiketi elle gösterilir, gizlenir; Göster 7 gün sonra Otomatik olur', async () => {
    const an = Date.parse('2027-01-10T12:00:00Z')
    const g = (gun: string): Partial<Kart> => ({ yeniEtiketi: { secim: 'goster', an: `2027-01-${gun}T12:00:01Z` } })
    expect([yeniMi(kart('a', g('03')), an), yeniMi(kart('a', g('02')), an), yeniMi(kart('a', { ...g('09'), vefat: {} }), an)]).toEqual([true, false, false])
    expect(etiketSecimi(kart('a', g('02')), an)).toBeUndefined()
    expect(yeniMi(kart('a', { gelisTarihi: { yil: 2027, ay: 1, gun: 10 }, yeniEtiketi: { secim: 'gizle' } }), an)).toBe(false)
    await i.kartKaydet(kart('e', { yeniEtiketi: { secim: 'goster' } }))
    const ilk = v.kartlar.find((k) => k.id === 'e')!
    expect(Math.abs(Date.parse(ilk.yeniEtiketi!.an!) - Date.now())).toBeLessThan(2000)
    await i.kartKaydet({ ...ilk, ad: 'x' })
    expect(v.kartlar.find((k) => k.id === 'e')!.yeniEtiketi).toEqual(ilk.yeniEtiketi)
    await i.kartKaydet({ ...ilk, yeniEtiketi: { secim: 'goster', an: '2020-01-01T00:00:00Z' } })
    expect(v.kartlar.find((k) => k.id === 'e')!.yeniEtiketi).toBeUndefined()
  })
  it('kartın eklenme anı düzenlemede değişmez, bilinmiyorsa uydurulmaz', async () => {
    await i.kartKaydet(kart('o'))
    const ilk = v.kartlar.find((k) => k.id === 'o')!
    expect(ilk.guncelleme).toBe(ilk.olusturma)
    await i.kartKaydet({ ...ilk, olusturma: '2000-01-01T00:00:00Z' })
    expect(v.kartlar.find((k) => k.id === 'o')!.olusturma).toBe(ilk.olusturma)
    Object.assign(v.kartlar.find((k) => k.id === 'o')!, { olusturma: undefined })
    await i.kartKaydet({ ...ilk, ad: 'y' })
    expect(v.kartlar.find((k) => k.id === 'o')!.olusturma).toBeUndefined()
  })
  it('duyuru cümlesi dolu alanlara göre kurulur', () => {
    const t = v.turler
    expect(katilimMetni(kart('a', { cesit: 'Elektro Blue', cinsiyet: { deger: 'erkek' }, renkDesen: 'Yılan derisi desenli' }), t)).toEqual({
      baslik: 'Akvaryuma yeni bir üye katıldı: Elektro Blue', metin: 'Yılan derisi desenli bir erkek lepistes.',
    })
    expect(katilimMetni(kart('a'), t)).toEqual({ baslik: 'Akvaryuma yeni bir lepistes katıldı', metin: 'Bir lepistes.' })
    expect([cogulYap('Tetra'), cogulYap('Çöpçü'), dosyaAdi('Işıl Şah', { yil: 2026, ay: 5 })]).toEqual(['Tetralar', 'Çöpçüler', 'Isil-Sah_Mayis-2026.jpg'])
  })
})

describe('kişiler', () => {
  it('baş harfler Türkçe büyür', () => {
    const h = (ad?: string) => basHarfler({ ad, eposta: 'deneme@ornek.test' })
    expect([h('Deniz Kaya'), h('ışıl iyi'), h('Mehmet Ali  Çelik'), h('Şule'), h()]).toEqual(['DK', 'Iİ', 'MÇ', 'Ş', 'D'])
  })
  it('renk kişi için sabittir, yeni kişiye kullanılmayan bir renk gelir', () => {
    const a = { eposta: 'a@ornek.test' }
    expect(kisiRengi(a)).toBe(kisiRengi({ ...a }))
    expect(kisiRengi({ ...a, renk: 7 })).toBe(7)
    const kisiler = [a]
    for (let n = 1; n < RENK_SAYISI; n++) kisiler.push({ eposta: `k${n}@ornek.test`, renk: yeniRenk(kisiler) } as typeof a)
    expect(new Set(kisiler.map(kisiRengi)).size).toBe(RENK_SAYISI)
    expect(yeniRenk(kisiler, 0.999)).toBeLessThan(RENK_SAYISI)
  })
})

describe('yayın, çöp kutusu, fotoğraf', () => {
  it('kutucuk işaretli değilse hiçbir şey yayınlanmaz', async () => {
    await i.kartKaydet(kart('a'))
    expect([v.duyurular.length, v.gunluk.length]).toEqual([0, 0])
    await i.kartKaydet(kart('b'), { duyuru: { baslik: 'x', kartId: 'b' }, gunluk: { tur: 'yeni', tarih: { yil: 2026 } } })
    expect([v.duyurular.length, v.gunluk.length]).toEqual([1, 1])
  })
  it('silinen kart bağlantılarıyla geri gelir', async () => {
    await foto('f')
    await i.kartKaydet(kart('a', { gorsel: { fotoId: 'f' } }))
    await i.kartKaydet(kart('b', { esIds: ['a'] }))
    await i.sil('kartlar', 'a')
    expect(etkinVeri(v).kartlar.map((k) => k.id)).toEqual(['b'])
    await i.geriAl('kartlar', 'a')
    expect(bul('a')).toMatchObject({ esIds: ['b'], gorsel: { fotoId: 'f' } })
    expect(bul('a').silindi).toBeUndefined()
    expect(await depo.fotoOku('f', 'buyuk')).toBeDefined()
  })
  it('kalıcı silme bağlantıları ve sahipsiz fotoğrafı temizler, kullanılanı bırakır', async () => {
    await foto('f')
    await foto('ortak')
    await i.kartKaydet(kart('a', { gorsel: { fotoId: 'f' }, galeri: [{ fotoId: 'ortak' }] }), { duyuru: { baslik: 'x', kartId: 'a', kapak: { fotoId: 'ortak' } } })
    await i.kartKaydet(kart('b', { esIds: ['a'] }))
    await i.kaliciSil('kartlar', 'a')
    expect(bul('a')).toBeDefined() // Çöpte olmayan kayıt kalıcı silinemez
    await i.sil('kartlar', 'a')
    await i.kaliciSil('kartlar', 'a')
    expect([bul('a'), esIdleri(bul('b'))[0], v.duyurular[0].kartId]).toEqual([undefined, undefined, undefined])
    expect(v.fotolar.map((f) => f.id)).toEqual(['ortak'])
  })
  it('yalnızca 30 günü dolanlar temizlenir', async () => {
    const once = (g: number) => new Date(Date.now() - g * 864e5).toISOString()
    await i.kartKaydet(kart('eski', { silindi: once(31) }))
    await i.kartKaydet(kart('yeni', { silindi: once(29) }))
    await i.copuBosalt()
    expect(v.kartlar.map((k) => k.id)).toEqual(['yeni'])
  })
})

describe('saat, okunmuşluk ve güncellemeler', () => {
  afterEach(() => farkiAyarla(Date.now()))
  it('cihazın saati yanlışken süre ve kayıt zamanı sunucuya göredir', async () => {
    const gercek = Date.now() - 3 * 36e5 // Cihaz üç saat ileride
    farkiAyarla(gercek)
    expect(Math.abs(suAn() - gercek)).toBeLessThan(50)
    await i.kaydet('duyurular', { ...yeniKayit(), id: 'd', baslik: 'x', olusturma: '2020-01-01T00:00:00Z' })
    const ilk = v.duyurular[0].olusturma
    expect(Math.abs(Date.parse(ilk) - gercek)).toBeLessThan(2000)
    expect([anOnceYaz(ilk), anOnceYaz(ilk, suAn() + 45e3), anOnceYaz(ilk, suAn() - 9e5)]).toEqual(['Az önce', '45 saniye önce', 'Az önce'])
    await i.kaydet('duyurular', { ...v.duyurular[0], baslik: 'y', olusturma: '2030-01-01T00:00:00Z' })
    expect(v.duyurular[0]).toMatchObject({ baslik: 'y', olusturma: ilk })
  })
  it('gün başlıkları Türkiye gününe göredir', () => {
    const bugun = { yil: 2027, ay: 1, gun: 1 }
    expect(['2026-12-31T21:30:00Z', '2026-12-31T20:30:00Z', '2026-11-22T10:00:00Z'].map((x) => gunBasligi(x, bugun))).toEqual(['Bugün', 'Dün', '22 Kasım 2026'])
  })
  it('üyelikten önceki ve okunmuş duyuru yeni sayılmaz', () => {
    const l = ['2026-01-01', '2026-03-01', '2026-04-01'].map((g, n) => ({ ...yeniKayit(), id: 'd' + n, baslik: 'x', olusturma: g + 'T10:00:00.000Z' }))
    const uyelik = '2026-02-01T10:00:00.000Z'
    expect([okunmamislar(l, {}), okunmamislar(l, { uyelik }), okunmamislar(l, { uyelik, okunanDuyurular: ['d1'] })].map((x) => x.map((d) => d.id))).toEqual([[], ['d1', 'd2'], ['d2']])
  })
  it('yalnızca kaçırılan güncellemeler, yeniden eskiye', () => {
    const g = (surum: string, an: string): Guncelleme => ({ surum, an, baslik: surum, ozet: '' })
    const l = [g('1.10.0', '2027-05-01'), g('1.9.1', '2027-04-01'), g('1.9.0', '2027-03-01'), g('1.0.0', '2027-01-01')]
    const k = (x: object) => kacirilanlar(l, { uyelik: '2026-06-01', ...x }).map((y) => y.surum)
    expect([k({}), k({ gorulenSurum: '1.9.0' }), k({ gorulenSurum: '1.10.0' }), k({ uyelik: '2027-04-15' }), k({ uyelik: undefined })]).toEqual([['1.10.0', '1.9.1', '1.9.0'], ['1.10.0', '1.9.1'], [], ['1.10.0'], []])
  })
  it('güncelleme listesi düzgündür: sürümler sıralı, tarihler geçerli, kişisel bilgi yok', () => {
    expect(GUNCELLEMELER.at(-1)!.surum).toBe('1.0.0')
    GUNCELLEMELER.forEach((g, n) => {
      expect(g.surum).toMatch(/^\d+\.\d+\.\d+$/)
      expect(Number.isNaN(Date.parse(g.an))).toBe(false)
      expect((g.yeni?.length ?? 0) + (g.iyilestirme?.length ?? 0) + (g.duzeltme?.length ?? 0)).toBeGreaterThan(0)
      expect(JSON.stringify(g)).not.toMatch(/@/)
      const once = GUNCELLEMELER[n + 1]
      if (once) expect(surumFarki(g.surum, once.surum) > 0 && g.an > once.an).toBe(true)
    })
  })
})

describe('türe göre alanlar', () => {
  const tur = (id: string) => v.turler.find((t) => t.id === id)!
  it('hazır türlerin alanları, karideste Renk ve hat seçenekleri', () => {
    const a = (id: string) => [...turAyari(tur(id)).alanlar].sort().join()
    expect([a('lepistes'), a('neon'), a('copcu'), a('karides')]).toEqual(['aile,cesit,cinsiyet,evre,hat,renkDesen', 'cesit,renkDesen', 'cesit,cinsiyet,evre,renkDesen', 'cesit,cinsiyet,evre,hat,renkDesen'])
    expect([a('vatoz'), a('salyangoz')]).toEqual([a('copcu'), a('copcu')])
    expect([turAyari(tur('karides')).cesitAdi, turAyari(tur('karides')).hatlar.map((h) => h.ad)]).toEqual(['Renk', ['Renkli', 'Yarı renkli', 'Farklı renkli', 'Şeffaf', 'Siyah']])
    expect(turAyari({ ...yeniKayit(), ad: 'Eklenmiş', cogul: '', sira: 9 }).alanlar).toHaveLength(6)
  })
  it('gizlenen alan gösterilmez ama kayıtta durur, eski hat seçeneği kaybolmaz', async () => {
    const dolu = { cinsiyet: { deger: 'erkek' as const }, evre: 'genc' as const, hat: 'melez', cesit: 'Kardinal', anneAd: { id: 'x', ad: 'Anne' } }
    await i.kartKaydet(kart('n', { turId: 'neon', ...dolu }))
    expect(gorunen(bul('n'), v.turler)).toMatchObject({ cinsiyet: undefined, evre: undefined, hat: undefined, cesit: 'Kardinal' })
    expect(bul('n')).toMatchObject(dolu)
    expect(katilimMetni(bul('n'), v.turler).metin).toBe('Bir neon.')
    expect([hatAdi(v.turler, { turId: 'karides', hat: 'melez' }), hatAdi(v.turler, { turId: 'karides', hat: 'seffaf' })]).toEqual(['Melez', 'Şeffaf'])
    await i.kaydet('turler', { ...tur('neon'), alanlar: ['cinsiyet', 'hat'], hatlar: [{ id: 'melez', ad: 'Karışık' }] } as Tur)
    expect([gorunen(bul('n'), v.turler).cinsiyet, gorunen(bul('n'), v.turler).cesit, hatAdi(v.turler, bul('n'))]).toEqual([{ deger: 'erkek' }, undefined, 'Karışık'])
  })
})

describe('grup, alımlar ve kayıplar', () => {
  const g = () => v.gruplar.find((x) => x.id === 'g')!
  const agustos = { yil: 2026, ay: 8 }
  beforeEach(() => i.grupKaydet(grup('g', { ad: 'Neon Kardinal', alimlar: [{ id: 'a', nereden: 'Mavi Köşe', adet: 4, tarih: agustos }, { id: 'b', adet: 2 }, { id: 'bos' }] })))
  it('toplam alımlardan hesaplanır, boş satır atılır', () => {
    expect([grupSayisi(g()), turSayisi(v, 'neon'), g().alimlar!.map((a) => alimYaz(a, []))]).toEqual([6, 6, ['Mavi Köşe · 4 adet · Ağustos 2026', 'Kaynağı bilinmiyor · 2 adet']])
  })
  it('eski grup kayıpsız yeni yapıya geçer', async () => {
    const eski = grup('e', { ad: 'Eski', adet: 10, gelisTarihi: { yil: 2025, ay: 3, tahmini: true }, sonSayim: { yil: 2026 }, not: 'Not', evre: 'genc', gorsel: { fotoId: 'f' } })
    await depo.uygula([{ tablo: 'gruplar', koy: eski }, { tablo: 'gruplar', koy: grup('tarihli', { gelisTarihi: agustos }) }])
    v = await depo.oku()
    const e = () => v.gruplar.find((x) => x.id === 'e')!
    expect([turSayisi(v, 'neon'), grupSayisi(v.gruplar.find((x) => x.id === 'tarihli')!)]).toEqual([16, undefined])
    await i.grupVefat('e', { adet: 3, tarih: agustos })
    expect(e()).toMatchObject({ ad: 'Eski', not: 'Not', evre: 'genc', sonSayim: { yil: 2026 }, gorsel: { fotoId: 'f' }, adet: 7, gelisTarihi: eski.gelisTarihi, alimlar: [{ adet: 10, tarih: eski.gelisTarihi }] })
    expect([grupSayisi(e()), grupAlimlari(e())[0].adet]).toEqual([7, 10])
  })
  it('kayıp sayıyı azaltır, günlüğe düşer; geri alınınca ikisi de düzelir', async () => {
    await i.grupVefat('g', { adet: 1, tarih: { yil: 2026, ay: 12 } })
    await i.grupVefat('g', { adet: 2, tarih: { yil: 2026, ay: 12, gun: 5 }, sebep: { deger: 'Yaşlılık' }, alimId: 'a' })
    expect([grupSayisi(g()), kayipSayisi(g()), toplamCanli(v), grupBitti(g())]).toEqual([3, 3, 3, false])
    const metinler = () => gunlukSirasi(etkinVeri(v).gunluk).map((x) => x.metin)
    expect(metinler()).toEqual(['Neon Kardinal vefat etti (2 adet). Sebep: Yaşlılık.', 'Neon Kardinal vefat etti (1 adet).'])
    await i.grupKaydet({ ...g(), ad: 'Kardinal', kayiplar: undefined })
    expect([metinler()[1], kayipSayisi(g())]).toEqual(['Kardinal vefat etti (1 adet).', 3])
    await i.kayipGeriAl('g', g().kayiplar![1].id)
    expect([grupSayisi(g()), metinler()]).toEqual([5, ['Kardinal vefat etti (1 adet).']])
  })
  it('sıfıra inen grup biter, yeni alımla yaşayanlara döner', async () => {
    await i.grupVefat('g', { adet: 6 })
    expect([grupSayisi(g()), grupBitti(g()), turSayisi(v, 'neon')]).toEqual([0, true, 0])
    await expect(kur(depo).grupVefat('g', { adet: 1 })).rejects.toThrow('fazla olamaz')
    await i.grupKaydet({ ...g(), alimlar: [...g().alimlar!, { id: 'c', adet: 3 }] })
    expect([grupSayisi(g()), grupBitti(g())]).toEqual([3, false])
  })
  it('hatalı kayıp kabul edilmez', async () => {
    const dene = (k: object) => kur(depo).grupVefat('g', { adet: 1, ...k })
    await expect(dene({ adet: 7 })).rejects.toThrow('fazla olamaz')
    await expect(dene({ adet: 0 })).rejects.toThrow('Kaç tanesinin')
    await expect(dene({ adet: 3, alimId: 'b' })).rejects.toThrow('bu alımın')
    await expect(dene({ alimId: 'a', tarih: { yil: 2026, ay: 7 } })).rejects.toThrow('önce olamaz')
    await i.grupVefat('g', { adet: 1, alimId: 'b' })
    expect(grupHatalari({ ...g(), alimlar: g().alimlar!.slice(0, 1) }).join()).toContain('kaldırılamaz')
  })
  it('yedekten aynen döner; kalıcı silinince günlükteki bağlantı kalkar, kayıt durur', async () => {
    await i.grupVefat('g', { adet: 2, alimId: 'a' })
    const yeni = new YerelDepo(`test-${sayac}-grup`)
    await yedekYukle(yeni, await yedekCoz(await yedekOlustur(depo, await depo.oku())))
    const s = await yeni.oku()
    expect([s.gruplar, s.gunluk, toplamCanli(s)]).toEqual([v.gruplar, v.gunluk, 4])
    await yeni.kapat()
    await i.sil('gruplar', 'g')
    expect(turSayisi(v, 'neon')).toBeUndefined()
    await i.kaliciSil('gruplar', 'g')
    expect(v.gunluk).toMatchObject([{ kartIds: [], metin: 'Neon Kardinal vefat etti (2 adet).' }])
    expect(v.gunluk[0].olumKartId).toBeUndefined()
  })
})

describe('günlük sırası', () => {
  const k = (id: string, ay: number | undefined, gun?: number, n = 0): GunlukKaydi => ({ ...yeniKayit(), id, tur: 'not', tarih: { yil: 2026, ay, gun }, olusturma: `2026-12-31T10:00:0${n}.000Z` })
  const sira = () => gunlukSirasi(v.gunluk).map((x) => x.id).join(' ')
  beforeEach(async () => {
    await depo.uygula([k('g20', 12, 20), k('g10', 12, 10), k('g10b', 12, 10, 1), k('g1', 12, 1, 5), k('x', 12, undefined, 2), k('y', 12, undefined, 3), k('kasim', 11), k('yil', undefined), k('ocak', 1, 1)].map((koy) => ({ tablo: 'gunluk', koy })))
    v = await depo.oku()
  })
  it('günü belirsiz olan ayın 1’i, yalnızca yılı bilinen 1 Ocak sayılır', () => {
    expect(sira()).toBe('g20 g10b g10 g1 y x kasim ocak yil')
    expect([siraAnahtari({ yil: 2026, ay: 12 }), siraAnahtari({ yil: 2026 })]).toEqual(['2026-12-01', '2026-01-01'])
  })
  it('belirsiz kayıt araya konur, günü belli olanlar yerinden oynamaz', async () => {
    const t = async (...p: Parameters<Islemler['gunlukTasi']>) => { await i.gunlukTasi(...p); return sira() }
    expect(await t('x', 'g10b', 'alt')).toBe('g20 g10b x g10 g1 y kasim ocak yil')
    expect(await t('y', 'x', 'ust')).toBe('g20 g10b y x g10 g1 kasim ocak yil')
    expect(await t('y', 'x', 'alt')).toBe('g20 g10b x y g10 g1 kasim ocak yil')
    expect(await t('y', 'g20', 'ust')).toBe('y g20 g10b x g10 g1 kasim ocak yil')
    expect(await t('x', 'y', 'ust')).toBe('x y g20 g10b g10 g1 kasim ocak yil')
    expect(await t('x', 'g1', 'alt')).toBe('y g20 g10b g10 g1 x kasim ocak yil')
    for (const p of [['g10', 'g20', 'ust'], ['x', 'kasim', 'alt'], ['x', 'x', 'ust']] as const) expect(await t(...p)).toBe('y g20 g10b g10 g1 x kasim ocak yil')
  })
  it('yeni kayıt ve ay değişikliği sırayı bozmaz', async () => {
    await i.gunlukTasi('x', 'g10b', 'alt')
    await i.kaydet('gunluk', { ...k('g15', 12, 15) })
    expect(sira()).toBe('g20 g15 g10b x g10 g1 y kasim ocak yil')
    await i.kaydet('gunluk', { ...v.gunluk.find((g) => g.id === 'x')!, tarih: { yil: 2026, ay: 11 } })
    expect(sira().endsWith('g1 y x kasim ocak yil')).toBe(true)
  })
})

describe('sayım', () => {
  const sayim = (id: string, sayimTuru: string, adetler: Record<string, number>, ek: Partial<GunlukKaydi> = {}): GunlukKaydi =>
    ({ ...yeniKayit(), id, tur: 'sayim', tarih: { yil: 2027, ay: 1, gun: 2 }, sayimTuru, sayimlar: Object.entries(adetler).map(([turId, adet]) => ({ turId, adet })), ...ek })
  const kayit = (id: string) => v.gunluk.find((g) => g.id === id)!
  const g = (id = 'n') => v.gruplar.find((x) => x.id === id)!
  const sor = (k: GunlukKaydi) => sayimSorulari(etkinVeri(v), sayimHazirla(k, v), v.gunluk.find((x) => x.id === k.id)).map((s) => [s.turId, s.bagli.length, s.farkSor])
  const olumler = () => etkinVeri(v).gunluk.filter((x) => x.tur === 'olum')
  beforeEach(() => i.grupKaydet(grup('n', { alimlar: [{ id: 'a', adet: 10 }] })))

  it('başlangıçta üç türde açık, sonradan değişir; salyangozda küçükler sayılmaz', async () => {
    expect(v.turler.filter((t) => sayimAcik(v.turler, t.id)).map((t) => t.id).sort()).toEqual(['karides', 'neon', 'salyangoz'])
    await i.kaydet('turler', { ...v.turler.find((t) => t.id === 'neon')!, sayim: false })
    expect(sayimAcik(v.turler, 'neon')).toBe(false)
    await i.grupKaydet(grup('b', { turId: 'salyangoz', alimlar: [{ id: 'a', adet: 4 }] }))
    await i.grupKaydet(grup('k', { turId: 'salyangoz', evre: 'yavru', alimlar: [{ id: 'a', adet: 30 }] }))
    await i.kartKaydet(kart('s', { turId: 'salyangoz', evre: 'genc' }))
    expect([turSayisi(v, 'salyangoz'), toplamCanli(v)]).toEqual([4, 14])
  })
  it('başlık kendi içinde numaralanır, satırların toplamı ve önceki fark hesaplanır', async () => {
    await i.sayimKaydet(sayim('1', 'neon', { neon: 24 }, { tarih: { yil: 2026, ay: 12, gun: 1 } }))
    await i.sayimKaydet(sayim('2', 'akvaryum', { neon: 20, karides: 5 }))
    await i.sayimKaydet({ ...sayim('3', 'neon', {}, { tarih: { yil: 2027, ay: 1, gun: 5 }, baslik: 'Yılbaşı' }), sayimlar: [{ turId: 'neon', yaklasik: true, satirlar: [{ id: 'x', ad: 'Mavi', adet: 12 }, { id: 'y', ad: 'Siyah', adet: 6 }, { id: 'z', ad: 'Boş' }] }, { turId: 'karides', adet: 3 }] })
    expect(['1', '2', '3'].map((x) => sayimBasligi(kayit(x), v.turler))).toEqual(['Neon Sayımı 1', 'Akvaryum Sayımı 1', 'Yılbaşı'])
    expect(kayit('3')).toMatchObject({ sayimNo: 2, kartIds: ['n'], sayimlar: [{ turId: 'neon', adet: 18, satirlar: [{ id: 'x' }, { id: 'y' }] }] })
    expect(kayit('3').sayimlar).toHaveLength(1)
    expect(sayimGecmisi(v.gunluk, 'neon').map((x) => x.id)).toEqual(['3', '2', '1'])
    expect(['3', '2', '1'].map((x) => farkMetni(turSayimi(kayit(x), 'neon')!, oncekiSayim(v.gunluk, kayit(x), 'neon')))).toEqual(['Önceki: 20 · Fark: −2', 'Önceki: 24 · Fark: −4', undefined])
    await i.sayimKaydet({ ...kayit('3'), baslik: '' })
    expect(sayimBasligi(kayit('3'), v.turler)).toBe('Neon Sayımı 2')
    await i.sil('gunluk', '3')
    expect(sayimGecmisi(v.gunluk, 'neon')[0].id).toBe('2')
    await expect(kur(depo).sayimKaydet(sayim('4', 'neon', {}))).rejects.toThrow('Kaç tane')
    expect([grupSayisi(g()), olumler()]).toEqual([10, []])
  })
  it('yalnızca en yeni sayımda ve sayı farklıysa sorar; seçilmeden sayı değişmez', async () => {
    expect([sor(sayim('1', 'neon', { neon: 10 })), sor(sayim('1', 'neon', { neon: 8 })), sor(sayim('1', 'karides', { karides: 8 }))]).toEqual([[], [['neon', 0, true]], []])
    await i.sayimKaydet(sayim('1', 'neon', { neon: 8 }), { neon: { islem: 'dokunma', dagilim: { n: 2 } } })
    expect(grupSayisi(g())).toBe(10)
    expect([sor({ ...kayit('1'), metin: 'not' }), sor(sayim('0', 'neon', { neon: 3 }, { tarih: { yil: 2025 } }))]).toEqual([[], []])
  })
  it('kayıp sayıma bağlanır; düzenlenince ve silinince sorulur, çöpten dönünce geri gelir', async () => {
    await i.sayimKaydet(sayim('1', 'neon', { neon: 6 }), { neon: { islem: 'kayip', azaldi: true, dagilim: { n: 4 } } })
    expect([grupSayisi(g()), g().kayiplar]).toMatchObject([6, [{ adet: 4, sayimId: '1', tarih: { yil: 2027, ay: 1, gun: 2 } }]])
    expect(g().kayiplar![0].sebep).toBeUndefined()
    expect(olumler()).toMatchObject([{ metin: 'Neon vefat etti (4 adet). Sayımda fark edildi.', kayipId: g().kayiplar![0].id }])
    expect([sor({ ...kayit('1'), metin: 'not' }), sor({ ...kayit('1'), tarih: { yil: 2027, ay: 1, gun: 1 } })]).toEqual([[], [['neon', 1, false]]])
    // Tarih değişir, kayıp kalır: tarihi de değişir
    const tarih = { yil: 2027, ay: 1, gun: 1 }
    await i.sayimKaydet({ ...kayit('1'), tarih }, { neon: { bagli: 'kalsin' } })
    expect([grupSayisi(g()), g().kayiplar![0].tarih, olumler()[0].tarih]).toEqual([6, tarih, tarih])
    // Sayı değişir, eskisi geri alınıp yenisi işlenir
    await i.sayimKaydet({ ...kayit('1'), sayimlar: [{ turId: 'neon', adet: 9 }] }, { neon: { bagli: 'geri', islem: 'kayip', azaldi: true, dagilim: { n: 1 } } })
    expect([grupSayisi(g()), kayipSayisi(g()), olumler().length]).toEqual([9, 1, 1])
    await i.sayimSil('1', true)
    expect([grupSayisi(g()), olumler()]).toEqual([10, []])
    await i.geriAl('gunluk', '1')
    expect([grupSayisi(g()), olumler().length, kayit('1').geriAlinan]).toEqual([9, 1, undefined])
    await i.sayimSil('1', false)
    expect([grupSayisi(g()), olumler().length]).toEqual([9, 1])
    await i.kaliciSil('gunluk', '1')
    expect(grupSayisi(g())).toBe(9)
  })
  it('fazla çıkan yavru olur ya da sayı düzeltilir; adedi yazılmamış karta sayı yazılır', async () => {
    const gelis = { yil: 2026, ay: 5 }
    await i.grupKaydet(grup('k', { turId: 'karides', alimlar: [{ id: 'a', adet: 5, tarih: gelis }] }))
    await i.grupKaydet(grup('s', { turId: 'salyangoz', alimlar: [{ id: 'a', nereden: 'x' }] }))
    await i.sayimKaydet(sayim('1', 'akvaryum', { neon: 7, karides: 8, salyangoz: 3 }), {
      neon: { islem: 'duzelt', azaldi: true, dagilim: { n: 3 } }, karides: { islem: 'yavru', dagilim: { k: 3 } }, salyangoz: { islem: 'duzelt', dagilim: { s: 3 } },
    })
    expect(['n', 'k', 's'].map((x) => grupSayisi(g(x)))).toEqual([7, 8, 3])
    expect([olumler(), g().kayiplar, g('k').gelisTarihi, alimYaz(g('k').alimlar![1], []), g('s').alimlar]).toEqual([[], undefined, gelis, 'Yavru · 3 adet · 2 Oca 2027 · sayımda fark edildi', [{ id: 'a', nereden: 'x', adet: 3 }]])
    const yeni = new YerelDepo(`test-${sayac}-sayim`)
    await yedekYukle(yeni, await yedekCoz(await yedekOlustur(depo, await depo.oku())))
    expect([(await yeni.oku()).gunluk, (await yeni.oku()).gruplar]).toEqual([v.gunluk, v.gruplar])
    await yeni.kapat()
    await i.sayimSil('1', true)
    expect(['n', 'k'].map((x) => grupSayisi(g(x)))).toEqual([10, 5])
  })
})

describe('alındığı yerler', () => {
  const yer = (id: string, ad: string, ek: Partial<Yer> = {}): Yer => ({ ...yeniKayit(), id, ad, ...ek })
  const yerler = () => etkinVeri(v).yerler
  const g = () => v.gruplar.find((x) => x.id === 'g')!
  it('yeni yer kartla birlikte yazılır, kullanılmayan yazılmaz; aynı adlılar ayrı kalır', async () => {
    await i.kartKaydet(kart('a', { ad: 'Ada', yerId: 'y1' }), {}, undefined, [yer('y1', 'Mavi'), yer('bos', 'Mavi')])
    await i.kartKaydet(kart('b', { ad: 'Boncuk', yerId: 'y2' }), {}, undefined, [yer('y2', 'Mavi')])
    await i.kartKaydet(kart('c', { ad: 'Can', yerId: 'y1', vefat: {} }))
    await i.kartKaydet(kart('d', { ad: 'Doğan', yerId: 'y1', gelis: 'dogum' }))
    await i.grupKaydet(grup('g', { ad: 'Sürü', alimlar: [{ id: 'a', yerId: 'y1', adet: 1 }, { id: 'b', yerId: 'y3', adet: 2 }] }), {}, [yer('y3', 'Yeşil')])
    expect(yerler().map((y) => y.id).sort()).toEqual(['y1', 'y2', 'y3'])
    expect(['y1', 'y2', 'y3'].map((id) => yerBalikAdlari(v, id))).toEqual(['Ada, Can, Sürü', 'Boncuk', 'Sürü'])
    expect(alimYaz(g().alimlar![1], v.yerler)).toBe('Yeşil · 2 adet')
  })
  it('seçilmemiş yazı kaydedilmez, değişmeyen eski yazı kalabilir', () => {
    expect([yerEksik({ nereden: 'x' }), yerEksik({ nereden: 'x' }, { nereden: 'x' }), yerEksik({ yerId: 'y' }), yerEksik({ nereden: ' ' })]).toEqual([true, false, false, false])
  })
  it('eski yazılar sorulur, yanıta göre bağlanır, hiçbir şey kaybolmaz', async () => {
    await depo.uygula([
      ...[kart('a', { nereden: 'Mavi  Köşe' }), kart('b', { nereden: ' mavi köşe' }), kart('c', { nereden: 'Mavi Köşe' }), kart('d', { nereden: 'Başka', not: 'n' })].map((koy) => ({ tablo: 'kartlar' as const, koy })),
      { tablo: 'gruplar', koy: grup('g', { alimlar: [{ id: 'x', nereden: 'Mavi Köşe', adet: 3 }, { id: 'y', adet: 1 }], kayiplar: [{ id: 'k', adet: 1, alimId: 'x' }] }) },
    ])
    v = await depo.oku()
    const [baska, mavi] = bekleyenYerler(v)
    expect([baska.parcalar.length, mavi.parcalar.length, yerler().length]).toEqual([1, 4, 0])
    await i.yerBagla([{ ad: 'Mavi Köşe', parcalar: mavi.parcalar.filter((p) => p.kayitId !== 'c') }])
    expect(bekleyenYerler(v).map((x) => x.parcalar.map((p) => p.kayitId))).toEqual([['d'], ['c']])
    await i.yerBagla(bekleyenYerler(v))
    expect([bekleyenYerler(v), yerler().length, bul('a').yerId === bul('b').yerId, bul('a').yerId === bul('c').yerId]).toEqual([[], 3, true, false])
    expect([bul('a').nereden, bul('d').not, g().alimlar![0], g().kayiplar]).toEqual([undefined, 'n', { id: 'x', adet: 3, yerId: bul('a').yerId }, [{ id: 'k', adet: 1, alimId: 'x' }]])
  })
  it('ad değişir, birleştirme çöptekileri de taşır, taşıma ve ayırma yalnızca o balığı etkiler', async () => {
    await i.kartKaydet(kart('a', { yerId: 'y1' }), {}, undefined, [yer('y1', 'Mavi', { not: 'bir' })])
    await i.kartKaydet(kart('b', { yerId: 'y2' }), {}, undefined, [yer('y2', 'Yeşil', { not: 'iki' })])
    await i.kartKaydet(kart('c', { yerId: 'y1' }))
    await i.sil('kartlar', 'c')
    await expect(kur(depo).sil('yerler', 'y1')).rejects.toThrow('bağlı balık')
    await expect(kur(depo).yerKaydet(yer('y1', ' '))).rejects.toThrow('adını')
    await i.yerBirlestir('y1', 'y2')
    expect([bul('a').yerId, bul('c').yerId, yerler()]).toMatchObject(['y2', 'y2', [{ id: 'y2', ad: 'Yeşil', not: 'iki\nbir' }]])
    await i.yerTasi('a', 'y2')
    expect([yerler().map((y) => y.ad), yerBaliklari(v, 'y2').length, bul('a').yerId === 'y2']).toEqual([['Yeşil', 'Yeşil'], 2, false])
    await i.yerKaydet({ ...yerler().find((y) => y.id === 'y2')!, ad: 'Turuncu' })
    await i.yerTasi('a', bul('a').yerId!, 'y2')
    expect(v.yerler.find((y) => y.id === bul('a').yerId)!.ad).toBe('Turuncu')
  })
  it('çöp ve yedekle çalışır; yerleri olmayan eski yedek de yüklenir', async () => {
    await i.yerKaydet(yer('y', 'Mavi'))
    await i.sil('yerler', 'y')
    expect(yerler()).toEqual([])
    await i.geriAl('yerler', 'y')
    await i.kartKaydet(kart('a', { yerId: 'y' }))
    const yedek = await yedekCoz(await yedekOlustur(depo, await depo.oku()))
    const yeni = new YerelDepo(`test-${sayac}-yer`)
    await yedekYukle(yeni, yedek)
    expect([(await yeni.oku()).yerler, (await yeni.oku()).kartlar]).toEqual([v.yerler, v.kartlar])
    const { yerler: _, ...eskiVeri } = await depo.oku()
    await yedekYukle(yeni, await yedekCoz(await yedekOlustur(depo, eskiVeri as Veri)))
    expect([(await yeni.oku()).yerler, (await yeni.oku()).kartlar.length]).toEqual([[], 1])
    await yeni.kapat()
    await depo.uygula([{ tablo: 'yerler', koy: { ...v.yerler[0], silindi: 'x' } }])
    v = await depo.oku()
    await i.kaliciSil('yerler', 'y')
    expect(bul('a')).toMatchObject({ nereden: 'Mavi' })
    expect(bul('a').yerId).toBeUndefined()
  })
  it('ölmüş olarak eklenen kart yalnızca ölümüyle günlüğe düşer', async () => {
    const tarih = { yil: 2026, ay: 11, tahmini: true }
    await i.kartKaydet(kart('a', { ad: 'Ada', vefat: { tarih, sebep: { deger: 'Yaşlılık' } } }), { duyuru: { baslik: 'x' }, gunluk: { tur: 'yeni', tarih, metin: 'x' } })
    expect(v.duyurular).toEqual([])
    expect(v.gunluk).toMatchObject([{ tur: 'olum', tarih, olumKartId: 'a', metin: 'Ada vefat etti. Sebep: Yaşlılık.' }])
    await i.kartKaydet({ ...bul('a'), ad: 'Eda' })
    expect(v.gunluk).toMatchObject([{ metin: 'Eda vefat etti. Sebep: Yaşlılık.' }])
  })
})

describe('yedekleme', () => {
  it('fotoğraflarla birlikte aynen geri yüklenir', async () => {
    await foto('f', 'çöpçü')
    await i.kartKaydet(kart('a', { ad: 'Şıpıdık', gorsel: { fotoId: 'f' } }))
    await i.vefatEt('a', {})
    const once = await depo.oku()
    const dosya = await yedekOlustur(depo, once)

    const yeni = new YerelDepo(`test-${sayac}-b`)
    await yeni.uygula([{ tablo: 'kartlar', koy: kart('fazla') }])
    await yedekYukle(yeni, await yedekCoz(dosya))
    expect(await yeni.oku()).toEqual(once)
    expect(await (await yeni.fotoOku('f', 'buyuk'))!.text()).toBe('çöpçü-B')
    await yeni.kapat()
  })
  it('büyük fotoğraflar küçültülür, yarıda kalan yükleme kaldığı yerden sürer', async () => {
    await foto('f1', 'x'.repeat(50))
    await foto('f2')
    const dosya = await yedekCoz(await yedekOlustur(depo, await depo.oku()))
    const yeni = new YerelDepo(`test-${sayac}-c`)
    const asil = yeni.fotoKoy.bind(yeni)
    const yuklenen: string[] = []
    let bozuk = true
    yeni.fotoKoy = async (b, ...d) => {
      if (b.id === 'f2' && bozuk) throw new Error('bağlantı')
      yuklenen.push(b.id)
      return asil(b, ...d)
    }
    const ayar = { sinir: { buyuk: 20, kucuk: 1000 }, kucult: async () => ({ blob: new Blob(['ufak']), genislik: 2, yukseklik: 1 }) }
    await expect(yedekYukle(yeni, dosya, ayar)).rejects.toThrow('bağlantı')
    bozuk = false
    await yedekYukle(yeni, dosya, ayar)
    expect(yuklenen).toEqual(['f1', 'f2'])
    expect(await (await yeni.fotoOku('f1', 'buyuk'))!.text()).toBe('ufak')
    expect(await (await yeni.fotoOku('f2', 'buyuk'))!.text()).toBe('f2-B')
    await yeni.kapat()
  })
  it('bozuk ya da eksik dosya mevcut kayıtlara dokunmaz', async () => {
    await i.kartKaydet(kart('a'))
    await expect(yedekCoz(new Blob(['bozuk']))).rejects.toThrow('okunamadı')
    const y = await yedekCoz(await yedekOlustur(depo, { ...v, fotolar: [{ ...yeniKayit(), id: 'yok', genislik: 1, yukseklik: 1 }] }))
    await expect(yedekYukle(depo, y)).rejects.toThrow('eksik')
    expect(await depo.oku()).toEqual(v)
  })
})
