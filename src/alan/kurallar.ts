import { aralikYaz, belirsiz, bugun, gunFarki, gunOnceYaz, isodan, kesinOnce, tarihYaz, type EsnekTarih } from './tarih'
import { grupSayisi } from './grup'
import { simdi as suAn } from './saat'
import { alanVar, gorunen, turAyari } from './turAyari'
import type { Degisiklik, DisBalik, FotoRef, Grup, GunlukKaydi, Kart, Kayip, Kayit, SaglikKaydi, SiteAyarlari, TabloAdi, Tur, Veri } from './tipler'
import { CINSIYET } from './tipler'

export const kucuk = (s: string) => s.toLocaleLowerCase('tr')
export const turkceSirala = (a: string, b: string) => a.localeCompare(b, 'tr', { sensitivity: 'base', numeric: true })

/** Boş alan her yerde "-" görünür. */
export const goster = (deger: string | number | undefined | null) =>
  deger === undefined || deger === null || String(deger).trim() === '' ? '-' : String(deger)

export const tahminYaz = (deger: string | undefined, tahmini?: boolean) =>
  goster(deger && tahmini ? `${deger} (Tahmini)` : deger)

export const olumSebebi = (k: Kart) => {
  const s = k.vefat?.sebep
  return s?.deger.trim() ? tahminYaz(s.deger, s.tahmini) : 'Bilinmiyor'
}

// ---- Sağlık ----

/** Balığın sağlık kayıtları. Eski kısa notlar bitmiş kayıt olarak görünür; kart ilk kaydedilince yeni biçimde saklanır. */
export const saglikKayitlari = (k: Kart): SaglikKaydi[] =>
  k.hastaliklar ?? (k.saglik ?? []).map((s, n) => {
    const metin = s.metin.trim()
    const kisa = metin.length <= 60 && !metin.includes('\n')
    return { id: `eski-${n}`, baslik: kisa ? metin : `${metin.split('\n')[0].slice(0, 56).trim()}…`, aciklama: kisa ? undefined : metin, baslangic: s.tarih }
  }).filter((s) => s.baslik)

const sirali = <T,>(l: T[], tarih: (x: T) => EsnekTarih | undefined) =>
  [...l].sort((a, b) => (tarih(a) && tarih(b) ? gunFarki(tarih(a)!, tarih(b)!) : Number(!!tarih(b)) - Number(!!tarih(a))))
export const saglikSirasi = (l: SaglikKaydi[]) => sirali(l, (s) => s.baslangic)

export const surenHastalik = (k: Kart) => saglikSirasi(saglikKayitlari(k).filter((s) => s.suruyor))[0] as SaglikKaydi | undefined
export const saglikDurumu = (k: Kart) => (k.vefat ? 'Vefat etti' : surenHastalik(k) ? 'Hasta' : 'Sağlıklı')
export const olumKaydi = (k: Kart) => (k.vefat?.saglikId ? saglikKayitlari(k).find((s) => s.id === k.vefat!.saglikId) : undefined)

/** Kaydedilmeden önce: eski notlar ve tek eş yeni biçime geçer, ölüm sebebi bağlı sağlık kaydıyla aynı adı taşır. */
export function kartHazirla(k: Kart): Kart {
  const hastaliklar = saglikKayitlari(k)
  const y: Kart = { ...esKoy(k, esIdleri(k)), hastaliklar: hastaliklar.length ? hastaliklar : undefined, saglik: undefined }
  if (k.vefat?.saglikId) {
    const s = olumKaydi(k)
    y.vefat = s ? { ...k.vefat, sebep: { ...k.vefat.sebep, deger: s.baslik } } : { ...k.vefat, saglikId: undefined }
  }
  return y
}

/** Çöp kutusundakiler çıkarılmış hâl. */
export function etkinVeri(v: Veri): Veri {
  return Object.fromEntries(Object.entries(v).map(([t, l]) => [t, (l as Kayit[]).filter((k) => !k.silindi)])) as unknown as Veri
}

export const kartAdi = (k: Kart | Grup, turler: Tur[]) =>
  k.ad || (alanVar(turler, k.turId, 'cesit') && k.cesit) || turler.find((t) => t.id === k.turId)?.ad || 'Adsız'

// ---- Sayım ----

/** Salyangozda küçükler hiçbir sayıya katılmaz; evresi boş olan büyük sayılır. */
export function sayilir(k: Kart | Grup, turler: Tur[]) {
  const evre = gorunen<Kart | Grup>(k, turler).evre
  return !turAyari(turler.find((t) => t.id === k.turId)).yalnizBuyuk || !evre || evre === 'yetiskin'
}

/** Yaşayan tekli kartlar + gruplardaki adetler. Hiç sayı girilmediyse undefined, yani "-". */
export function turSayisi(v: Veri, turId: string): number | undefined {
  const kartlar = v.kartlar.filter((k) => k.turId === turId && !k.silindi && sayilir(k, v.turler))
  const adetler = v.gruplar.filter((g) => g.turId === turId && !g.silindi && sayilir(g, v.turler)).map(grupSayisi).filter((s) => s !== undefined)
  if (!kartlar.length && !adetler.length) return undefined
  return kartlar.filter((k) => !k.vefat).length + adetler.reduce((a, b) => a + b, 0)
}

export function toplamCanli(v: Veri): number | undefined {
  const sayilar = v.turler.filter((t) => !t.silindi).map((t) => turSayisi(v, t.id)).filter((s) => s !== undefined)
  return sayilar.length ? sayilar.reduce((a, b) => a + b, 0) : undefined
}

export interface YetiskinOzeti {
  yetiskin?: number
  erkek?: number
  disi?: number
  genc?: number
  yavru?: number
}

/** Ana Sayfa'daki lepistes kutusu: evresi boş olan yetişkin sayılır. */
export function yetiskinOzeti(v: Veri, turId: string): YetiskinOzeti {
  if (turSayisi(v, turId) === undefined) return {}
  const kartlar = v.kartlar.filter((k) => k.turId === turId && !k.silindi && !k.vefat).map((k) => gorunen(k, v.turler))
  const gruplar = v.gruplar.filter((g) => g.turId === turId && !g.silindi).map((g) => gorunen(g, v.turler))
  const evre = (e: string) =>
    kartlar.filter((k) => (k.evre ?? 'yetiskin') === e).length +
    gruplar.filter((g) => (g.evre ?? 'yetiskin') === e).reduce((t, g) => t + (grupSayisi(g) ?? 0), 0)
  const cins = (c: string) => kartlar.filter((k) => (k.evre ?? 'yetiskin') === 'yetiskin' && k.cinsiyet?.deger === c).length
  return { yetiskin: evre('yetiskin'), genc: evre('genc'), yavru: evre('yavru'), erkek: cins('erkek'), disi: cins('disi') }
}

// ---- Aile ----

const tekil = <T,>(l: (T | undefined)[]) => [...new Set(l)].filter((x): x is T => x !== undefined)
/** Kartı olan eşler; tek eşli eski kayıtlar da okunur. */
export const esIdleri = (k: Kart) => tekil([...(k.esIds ?? []), k.esId])
/** Yalnızca adı yazılı eşler. */
export const esAdListesi = (k: Kart): DisBalik[] => [...(k.esAdlari ?? []), ...(k.esAd && !k.esAdlari?.some((e) => e.id === k.esAd!.id) ? [k.esAd] : [])]
const esKoy = (k: Kart, idler: string[]): Kart => {
  const adlar = esAdListesi(k)
  return { ...k, esIds: idler.length ? idler : undefined, esAdlari: adlar.length ? adlar : undefined, esId: undefined, esAd: undefined }
}

/** Adı yazılı eşin kartı bağlanınca adı ikinci kez görünmesin. Notu varsa silinmez. */
const adiniSil = (k: Kart, es: Kart): Kart => {
  const adlar = esAdListesi(k).filter((e) => e.not || !es.ad || kucuk(e.ad.trim()) !== kucuk(es.ad.trim()))
  return { ...k, esAd: undefined, esAdlari: adlar }
}

/** Eş bağlantısını karşılıklı tutar: yalnızca eklenen ya da çıkarılan bağlantı diğer kartta da değişir. */
export function esleriDuzenle(kartlar: Kart[], yeni: Kart): Kart[] {
  const eski = kartlar.find((k) => k.id === yeni.id)
  const onceki = eski ? esIdleri(eski) : []
  const simdiki = esIdleri(yeni)
  return kartlar.flatMap((k) => {
    if (k.id === yeni.id) return []
    const idler = esIdleri(k)
    const bagli = idler.includes(yeni.id)
    if (simdiki.includes(k.id)) return bagli ? [] : esKoy(adiniSil(k, yeni), [...idler, yeni.id])
    return bagli && onceki.includes(k.id) ? esKoy(k, idler.filter((x) => x !== yeni.id)) : []
  })
}

export const yavrulari = (kartlar: Kart[], id: string) =>
  kartlar.filter((k) => !k.silindi && (k.anneId?.deger === id || k.babaId?.deger === id))

/** Yavru, ebeveynin cinsiyetine göre onu annesi ya da babası olarak gösterir. */
export const ebeveynAlani = (k: Kart) => (k.cinsiyet ? (k.cinsiyet.deger === 'disi' ? 'anneId' : 'babaId') : undefined)

/** Ebeveynin formunda seçilen yavrulara göre değişmesi gereken kartlar. */
export function yavrulariDuzenle(kartlar: Kart[], ebeveyn: Kart, idler: string[]): Kart[] {
  const alan = ebeveynAlani(ebeveyn)
  const simdiki = yavrulari(kartlar, ebeveyn.id).map((k) => k.id)
  return kartlar.flatMap((k) => {
    if (simdiki.includes(k.id) && !idler.includes(k.id))
      return { ...k, anneId: k.anneId?.deger === ebeveyn.id ? undefined : k.anneId, babaId: k.babaId?.deger === ebeveyn.id ? undefined : k.babaId }
    if (simdiki.includes(k.id) || !idler.includes(k.id)) return []
    if (!alan) throw new Error('Kartı olan bir yavru seçmek için önce cinsiyetini seç.')
    return { ...k, [alan]: { deger: ebeveyn.id }, [alan === 'anneId' ? 'anneAd' : 'babaAd']: undefined }
  })
}

/** Aynı eş hem kartıyla hem adıyla ya da iki kez adıyla yazıldıysa uyarır. */
export function esTekrari(kartlar: Kart[], kart: Kart) {
  const duz = (ad?: string) => kucuk(ad?.trim() ?? '')
  const gorulen = new Set(kartlar.filter((k) => esIdleri(kart).includes(k.id)).map((k) => duz(k.ad)))
  for (const e of esAdListesi(kart)) {
    if (gorulen.has(duz(e.ad))) return `${e.ad.trim()} zaten eşleri arasında.`
    gorulen.add(duz(e.ad))
  }
  return ''
}

export function kartHatalari(kartlar: Kart[], kart: Kart): string[] {
  const h: string[] = []
  if (!kart.turId) h.push('Tür seçmelisin.')
  const anne = kart.anneId?.deger
  const baba = kart.babaId?.deger
  if (esIdleri(kart).includes(kart.id)) h.push('Bir balık kendi eşi olamaz.')
  if (anne === kart.id || baba === kart.id) h.push('Bir balık kendi annesi ya da babası olamaz.')
  else {
    if (anne && anne === baba) h.push('Anne ve baba aynı balık olamaz.')
    const bakilan = new Set<string>()
    const sira = [anne, baba]
    while (sira.length) {
      const id = sira.pop()
      if (!id || bakilan.has(id)) continue
      if (id === kart.id) {
        h.push('Bir balığın yavrusu ya da torunu aynı zamanda ebeveyni olamaz.')
        break
      }
      bakilan.add(id)
      const k = kartlar.find((x) => x.id === id)
      sira.push(k?.anneId?.deger, k?.babaId?.deger)
    }
  }
  if (kart.vefat?.tarih && kart.gelisTarihi && kesinOnce(kart.vefat.tarih, kart.gelisTarihi))
    h.push(`Ölüm tarihi, ${kart.gelis === 'dogum' ? 'doğum' : 'geliş'} tarihinden önce olamaz.`)
  for (const s of kart.hastaliklar ?? []) {
    if (!s.baslik.trim()) h.push('Sağlık kaydına bir başlık yazmalısın.')
    if (s.baslangic && s.iyilesme && kesinOnce(s.iyilesme, s.baslangic)) h.push(`${s.baslik}: iyileşme tarihi başlangıçtan önce olamaz.`)
  }
  return h
}

// ---- Geliş ve yaş ----

const gelisTahmini = (k: Kart) => !!k.gelisTarihi && belirsiz(k.gelisTarihi)

/** "4 aylık", "1 ay 3 günlük", "2 yaşında". Günü bilinmeyen tarihte gün sayılmaz. */
function yasSifati(dogum: EsnekTarih, simdi: EsnekTarih) {
  const gun = gunFarki(dogum, simdi)
  if (gun < 0) return undefined
  if (gun < 1) return '1 günden küçük'
  const sure = aralikYaz(dogum, simdi)
  const yazi = dogum.gun ? sure : sure.replace(/(ay) \d+ gün$/, '$1')
  return yazi.endsWith('yıl') ? yazi.replace(/yıl$/, 'yaşında') : yazi.replace(/gün$/, 'günlük').replace(/ay$/, 'aylık')
}

/** Kapaktaki süre satırı. Yalnızca yaşayan balıkta; alınanda geliş tarihi girildiyse. */
export function gelisYazisi(k: Kart, simdi = bugun()) {
  if (k.vefat) return undefined
  if (k.gelis === 'dogum') {
    const yas = k.gelisTarihi && yasSifati(k.gelisTarihi, simdi)
    return yas ? tahminYaz(`Akvaryumda doğdu · ${yas}`, gelisTahmini(k)) : 'Akvaryumda doğdu'
  }
  if (!k.gelisTarihi || gunFarki(k.gelisTarihi, simdi) < 0) return undefined
  return tahminYaz(`${gunOnceYaz(k.gelisTarihi, simdi)} geldi`, gelisTahmini(k))
}

/** Alınan balığın doğumu bilinmez, akvaryumdaki süresi sayılır. Ölen balıkta süre ölüm tarihinde durur. */
export function yasBilgisi(k: Kart, simdi = bugun()): { ad: string; deger: string } {
  const ad = k.gelis === 'dogum' ? 'Yaşı' : 'Akvaryum yaşı'
  const bitis = k.vefat ? k.vefat.tarih : simdi
  if (!k.gelisTarihi || !bitis) return { ad, deger: '-' }
  const gun = gunFarki(k.gelisTarihi, bitis)
  const tahmini = gelisTahmini(k) || (!!k.vefat && belirsiz(bitis))
  if (gun < 0 && !tahmini) return { ad, deger: '-' }
  return { ad, deger: tahminYaz(gun < 1 ? '1 günden az' : aralikYaz(k.gelisTarihi, bitis), tahmini) }
}

const YENI_GUN = 7
const yediGunIcinde = (bas: string | undefined, an: number) => !!bas && an - Date.parse(bas) < YENI_GUN * 864e5

/** Formda seçili görünen ve geçerli olan karar; süresi dolan "Göster" yeniden otomatiktir. */
export const etiketSecimi = (k: Kart, an = suAn()) =>
  k.yeniEtiketi?.secim === 'goster' && k.yeniEtiketi.an && !yediGunIcinde(k.yeniEtiketi.an, an) ? undefined : k.yeniEtiketi?.secim

/** İlk 7 gün: alınanda geliş gününden, doğanda doğum gününden. Doğumu hiç bilinmeyen yavruda kartın eklenmesinden. */
export function yeniMi(k: Kart, an = suAn()) {
  if (k.vefat) return false
  const secim = etiketSecimi(k, an)
  if (secim) return secim === 'goster'
  const dogum = k.gelis === 'dogum'
  if (dogum && !k.gelisTarihi) return k.evre !== 'genc' && k.evre !== 'yetiskin' && yediGunIcinde(k.olusturma, an)
  if (!k.gelisTarihi || (dogum ? !k.gelisTarihi.gun : belirsiz(k.gelisTarihi))) return false
  const gun = gunFarki(k.gelisTarihi, isodan(new Date(an).toISOString()))
  return gun >= 0 && gun < YENI_GUN
}

// ---- Otomatik metinler ----

export function olumMetni(k: Kart, turler: Tur[]) {
  return `${kartAdi(k, turler)} vefat etti. Sebep: ${olumSebebi(k)}.`
}

/** "Neon Kardinal vefat etti (1 adet)." Sebep bilinmiyorsa yazılmaz. */
export const grupOlumMetni = (g: Grup, k: Kayip, turler: Tur[]) =>
  `${kartAdi(g, turler)} vefat etti (${k.adet} adet).${k.sebep?.deger.trim() ? ` Sebep: ${tahminYaz(k.sebep.deger.trim(), k.sebep.tahmini)}.` : ''}${k.sayimId ? ' Sayımda fark edildi.' : ''}`

const buyukBasla = (s: string) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1)

/** "Yılan derisi desenli bir erkek lepistes." Boş alanlar cümleye girmez. */
export function tanim(kart: Kart, turler: Tur[]) {
  const k = gorunen(kart, turler)
  const tur = kucuk(turler.find((t) => t.id === k.turId)?.ad ?? 'canlı')
  const isim = [k.evre === 'yavru' && 'yavru', k.cinsiyet && kucuk(CINSIYET[k.cinsiyet.deger]), tur].filter(Boolean).join(' ')
  const renk = k.renkDesen?.trim().replace(/[.\s]+$/, '')
  // Sıfat gibi biten tanımlar cümleye katılır ("çizgili bir ..."), diğerleri ayrı yazılır.
  if (renk && /l[iıuü]$/i.test(renk) && renk.length < 90) return `${buyukBasla(renk)} bir ${isim}.`
  return `Bir ${isim}.${renk ? ` ${buyukBasla(renk)}.` : ''}`
}

export function katilimMetni(k: Kart, turler: Tur[]) {
  const ad = k.ad || gorunen(k, turler).cesit
  const tur = kucuk(turler.find((t) => t.id === k.turId)?.ad ?? 'canlı')
  return {
    baslik: ad ? `Akvaryuma yeni bir üye katıldı: ${ad}` : `Akvaryuma yeni bir ${tur} katıldı`,
    metin: tanim(k, turler),
  }
}

export function grupMetni(g: Grup, turler: Tur[]) {
  const tur = kucuk(turler.find((t) => t.id === g.turId)?.ad ?? 'canlı')
  const adet = grupSayisi(g)
  const ad = g.ad || gorunen(g, turler).cesit
  const kim = adet ? `${adet} ${tur}` : `yeni ${tur}`
  return { baslik: ad ? `Akvaryuma yeni bir grup katıldı: ${ad}` : `Akvaryuma ${kim} katıldı`, metin: ad ? `${buyukBasla(kim)}.` : '' }
}

export const ayrilisMetni = (ad: string) => ({ baslik: `Akvaryumdan ayrıldı: ${ad}`, metin: `${ad} artık akvaryumda değil.` })

export function cogulYap(ad: string) {
  const sonUnlu = kucuk(ad).match(/[aeıioöuü](?!.*[aeıioöuü])/)?.[0]
  return ad + (sonUnlu && 'aıou'.includes(sonUnlu) ? 'lar' : 'ler')
}

// ---- Fotoğraf ve çöp kutusu ----

export function kayittakiFotolar(k: object): string[] {
  const x = k as Partial<Kart & GunlukKaydi & SiteAyarlari & { kapak: FotoRef }>
  return [x.gorsel, x.gorselAcik, x.orijinal, x.kapak, x.kapakFoto, x.kapakFotoAcik, ...(x.galeri ?? []), ...(x.fotolar ?? []), ...(x.hastaliklar ?? []).flatMap((s) => s.fotolar ?? [])].flatMap((f) => f?.fotoId ?? [])
}

export function kullanilanFotolar(v: Veri) {
  const s = new Set<string>()
  for (const [t, l] of Object.entries(v)) if (t !== 'fotolar') for (const k of l) kayittakiFotolar(k).forEach((f) => s.add(f))
  return s
}

/** Ücretsiz Firestore alanı. */
export const ALAN_SINIRI = 1024 ** 3
/** Kullanılan alanın yaklaşık bayt sayısı. Firestore kayıtların yanında dizin de tuttuğu için yazılar iki kat sayılır. */
export const kullanilanAlan = (v: Veri) =>
  v.fotolar.reduce((t, f) => t + (f.boyut ?? 0), 0) + new TextEncoder().encode(JSON.stringify(v)).length * 2

export const alanYaz = (bayt: number) => {
  const mb = bayt / 1024 ** 2
  return mb < 1 ? '1 MB’tan az' : `yaklaşık ${Math.round(mb).toLocaleString('tr')} MB`
}

export const COP_SURESI_GUN = 30
export const copKalanGun = (silindi: string, simdi = suAn()) =>
  Math.ceil(COP_SURESI_GUN - (simdi - new Date(silindi).getTime()) / 864e5)

/** Kaydı tamamen siler ve ona giden bağlantıları temizler. */
export function kaliciSilme(v: Veri, tablo: TabloAdi, id: string): Degisiklik[] {
  const d: Degisiklik[] = [{ tablo, sil: id } as Degisiklik]
  if (tablo === 'yerler') {
    // Bağlı kayıt kalmışsa yerin adı onlarda düz yazı olarak durur.
    const nereden = v.yerler.find((y) => y.id === id)?.ad
    for (const k of v.kartlar) if (k.yerId === id) d.push({ tablo: 'kartlar', koy: { ...k, yerId: undefined, nereden } })
    for (const g of v.gruplar)
      if (g.alimlar?.some((a) => a.yerId === id)) d.push({ tablo: 'gruplar', koy: { ...g, alimlar: g.alimlar.map((a) => (a.yerId === id ? { ...a, yerId: undefined, nereden } : a)) } })
  }
  if (tablo !== 'kartlar' && tablo !== 'gruplar') return d
  for (const k of v.kartlar) {
    if (k.id === id || ![...esIdleri(k), k.anneId?.deger, k.babaId?.deger].includes(id)) continue
    d.push({
      tablo: 'kartlar',
      koy: {
        ...(esIdleri(k).includes(id) ? esKoy(k, esIdleri(k).filter((x) => x !== id)) : k),
        anneId: k.anneId?.deger === id ? undefined : k.anneId,
        babaId: k.babaId?.deger === id ? undefined : k.babaId,
      },
    })
  }
  for (const g of v.gunluk)
    if (g.kartIds?.includes(id) || g.olumKartId === id)
      d.push({ tablo: 'gunluk', koy: { ...g, kartIds: g.kartIds?.filter((x) => x !== id), ...(g.olumKartId === id && { olumKartId: undefined, kayipId: undefined }) } })
  for (const y of v.duyurular) if (y.kartId === id) d.push({ tablo: 'duyurular', koy: { ...y, kartId: undefined } })
  return d
}

/** İndirilen dosyanın adı: Elektro-Blue_12-Mayis-2026.jpg */
export function dosyaAdi(ad: string, tarih?: EsnekTarih, ek = '') {
  const harf: Record<string, string> = { ğ: 'g', ü: 'u', ş: 's', ı: 'i', ö: 'o', ç: 'c', Ğ: 'G', Ü: 'U', Ş: 'S', İ: 'I', Ö: 'O', Ç: 'C' }
  const temiz = (s: string) => s.replace(/[ğüşıöçĞÜŞİÖÇ]/g, (h) => harf[h]).replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '')
  return [ad, tarihYaz(tarih), ek].filter(Boolean).map((s) => temiz(s!)).filter(Boolean).join('_') + '.jpg'
}

/** Yazılan değişiklikleri bellekteki veriye işler. */
export function degisiklikleriUygula(v: Veri, d: Degisiklik[]): Veri {
  const yeni = { ...v } as Record<TabloAdi, Kayit[]>
  for (const x of d) {
    const id = 'sil' in x ? x.sil : x.koy.id
    const liste = yeni[x.tablo]
    const sira = liste.findIndex((k) => k.id === id)
    if ('sil' in x) yeni[x.tablo] = liste.filter((k) => k.id !== id)
    else yeni[x.tablo] = sira < 0 ? [...liste, x.koy] : liste.with(sira, x.koy)
  }
  return yeni as unknown as Veri
}
