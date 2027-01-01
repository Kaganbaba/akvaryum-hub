import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  cogulYap, degisiklikleriUygula, dosyaAdi, esAdListesi, esIdleri, esTekrari, etiketSecimi, etkinVeri, gelisYazisi, goster, kartHatalari, katilimMetni, kayittakiFotolar, olumKaydi, olumSebebi, saglikDurumu, saglikKayitlari, tahminYaz, toplamCanli,
  turSayisi, yasBilgisi, yavrulari, yeniMi, yetiskinOzeti,
} from '../src/alan/kurallar'
import { basHarfler, kisiRengi, RENK_SAYISI, yeniRenk } from '../src/alan/kisi'
import { kacirilanlar, okunmamislar, surumFarki } from '../src/alan/okunma'
import { farkiAyarla, simdi as suAn } from '../src/alan/saat'
import { anOnceYaz, aralikYaz, denBeri, gunBasligi, gunOnceYaz, isodan, kesinOnce, tarihSaatYaz, tarihYaz } from '../src/alan/tarih'
import { yeniKayit, type Grup, type Kart, type Veri } from '../src/alan/tipler'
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
