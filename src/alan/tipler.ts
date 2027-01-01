import { simdiIso } from './saat'
import type { EsnekTarih } from './tarih'

export interface Kayit {
  id: string
  olusturma: string
  guncelleme: string
  /** Doluysa kayıt çöp kutusundadır. */
  silindi?: string
}

export interface Tahminli<T> {
  deger: T
  tahmini?: boolean
}

export interface FotoRef {
  fotoId: string
  tarih?: EsnekTarih
  yapayZeka?: boolean
  aciklama?: string
}

export interface Tur extends Kayit {
  ad: string
  cogul: string
  sira: number
  /** Formda ve kartta görünen alanlar. Boşsa hazır ayar geçerlidir (turAyari). */
  alanlar?: TurAlani[]
  /** "Çeşidi" alanının bu türdeki adı. */
  cesitAdi?: string
  hatlar?: HatSecenegi[]
  /** Günlükte bu türün sayımı yapılır mı? */
  sayim?: boolean
  /** Sayımı bölerken çıkan satırlar: renk ya da çeşit. */
  sayimSatirlari?: SayimSecenegi[]
}

export interface SayimSecenegi {
  id: string
  ad: string
  renk?: string
}

/** Türe göre gizlenebilen alanlar. Gizlemek kayıtlı bilgiyi silmez. */
export type TurAlani = 'cesit' | 'cinsiyet' | 'evre' | 'aile' | 'renkDesen' | 'hat'
export interface HatSecenegi {
  id: string
  ad: string
}

export type Cinsiyet = 'erkek' | 'disi'
export type Evre = 'yetiskin' | 'genc' | 'yavru'

/** Kartı olmayan, yalnızca adı bilinen akraba. */
export interface DisBalik {
  id: string
  ad: string
  vefat?: boolean
  not?: string
  tahmini?: boolean
}

export interface SaglikKaydi {
  id: string
  baslik: string
  aciklama?: string
  belirtiler?: string
  belirtiBilinmiyor?: boolean
  tedavi?: string
  tedaviBilinmiyor?: boolean
  baslangic?: EsnekTarih
  iyilesme?: EsnekTarih
  /** Hastalık sürüyorsa balık "Hasta" görünür. */
  suruyor?: boolean
  fotolar?: FotoRef[]
}

export interface Vefat {
  tarih?: EsnekTarih
  sebep?: Tahminli<string>
  /** Sebep bir sağlık kaydıysa onun kimliği; adı `sebep` içinde de durur ki kayıt silinse de kalsın. */
  saglikId?: string
}

/** "Yeni" etiketi için elle verilen karar; yoksa otomatiktir. Göster, `an`dan 7 gün sonra kendiliğinden biter. */
export interface YeniEtiketi {
  secim: 'goster' | 'gizle'
  an?: string
}

/** Tek tek izlenen bir canlının kartı. Zorunlu alan yalnızca türdür. */
export interface Kart extends Kayit {
  turId: string
  cesit?: string
  ad?: string
  cinsiyet?: Tahminli<Cinsiyet>
  evre?: Evre
  gelis?: 'alinma' | 'dogum'
  /** Alınma ya da doğum tarihi; hangisi olduğunu `gelis` belirler. */
  gelisTarihi?: EsnekTarih
  yerId?: string
  /** Bir yere bağlanmamış eski yazı. */
  nereden?: string
  /** Eşleri; bağlantı iki kartta da durur. Okurken esIdleri kullanılır. */
  esIds?: string[]
  /** Kartı olmayan eşler. */
  esAdlari?: DisBalik[]
  /** Tek eşli eski biçim. Kart ilk kaydedilince esIds ve esAdlari alanlarına geçer. */
  esId?: string
  esAd?: DisBalik
  anneId?: Tahminli<string>
  babaId?: Tahminli<string>
  anneAd?: DisBalik
  babaAd?: DisBalik
  yavruAdlari?: DisBalik[]
  /** Türün hat seçeneklerinden birinin kimliği. */
  hat?: string
  renkDesen?: string
  /** Artık gösterilmez, eski kayıtlarda durur. */
  ayirtEdici?: string
  not?: string
  /** Eski kısa notlar. Okunurken sağlık kaydına çevrilir (saglikKayitlari). */
  saglik?: { tarih?: EsnekTarih; metin: string }[]
  hastaliklar?: SaglikKaydi[]
  gorsel?: FotoRef
  /** Kalkan açık temanın görseli: artık gösterilmez, yüklenmiş olanlar durur. */
  gorselAcik?: FotoRef
  orijinal?: FotoRef
  galeri?: FotoRef[]
  yildiz?: boolean
  yeniEtiketi?: YeniEtiketi
  vefat?: Vefat
}

/** Balıkların alındığı yer. Aynı adda birden fazla olabilir. */
export interface Yer extends Kayit {
  ad: string
  not?: string
}

/** Grubun bir alışı. Yeri yoksa kaynağı bilinmiyordur. */
export interface Alim {
  id: string
  yerId?: string
  /** Bir yere bağlanmamış eski yazı. */
  nereden?: string
  adet?: number
  tarih?: EsnekTarih
  /** Alınmadı, akvaryumda çoğaldı. */
  yavru?: boolean
  /** Bu satırı ekleyen sayım. */
  sayimId?: string
}

/** Sayımda kart sayısı sebebi yazılmadan düzeltildiyse. */
export interface Duzeltme {
  id: string
  /** Eksiyse sayı azalmıştır. */
  adet: number
  tarih?: EsnekTarih
  sayimId?: string
}

/** Gruptan ölenler. */
export interface Kayip {
  id: string
  adet: number
  tarih?: EsnekTarih
  sebep?: Tahminli<string>
  alimId?: string
  /** Doluysa kayıp bu sayımda fark edilmiştir. */
  sayimId?: string
}

/** Neon, karides gibi tek tek izlenmeyen canlılar. Sayı, alımlardan kayıplar çıkarılarak bulunur (grupSayisi). */
export interface Grup extends Kayit {
  turId: string
  ad?: string
  cesit?: string
  renkDesen?: string
  hat?: string
  evre?: Evre
  /** Boşsa eski biçimdir: tek alım, adet ve gelisTarihi alanlarındadır. */
  alimlar?: Alim[]
  kayiplar?: Kayip[]
  duzeltmeler?: Duzeltme[]
  /** Kaydederken hesaplanan toplam ve ilk geliş; sitenin önceki sürümü açık kalmış cihazlar bunları okur. */
  adet?: number
  gelisTarihi?: EsnekTarih
  gorsel?: FotoRef
  /** Eskiden elle yazılan tarih; günlükte sayım yoksa gösterilir. */
  sonSayim?: EsnekTarih
  not?: string
}

export interface Bitki extends Kayit {
  ad: string
  bilimselAd?: string
  gorsel?: FotoRef
  eklenme?: EsnekTarih
  konum?: 'on' | 'orta' | 'arka' | 'yuzen'
  isik?: 'az' | 'orta' | 'cok'
  hiz?: 'yavas' | 'orta' | 'hizli'
  bakim?: string
  durum?: 'iyi' | 'zayif' | 'yeni' | 'kaldirildi'
}

export type GunlukTuru =
  | 'su' | 'temizlik' | 'olum' | 'yeni' | 'yavru' | 'dekor' | 'ekipman' | 'bitki' | 'saglik' | 'sayim' | 'not'

export interface SayimSatiri extends SayimSecenegi {
  adet?: number
}
/** Bir türün sayımı. Satırlara bölündüyse adet onların toplamıdır. */
export interface TurSayimi {
  turId: string
  adet?: number
  yaklasik?: boolean
  /** Adı ve rengi de burada durur ki seçenek sonradan silinse de kayıt değişmesin. */
  satirlar?: SayimSatiri[]
}
/** Silinen sayımla birlikte geri alınanlar; sayım çöpten dönerse yeniden işlenir. */
export interface SayimParcasi {
  grupId: string
  alimlar?: Alim[]
  kayiplar?: Kayip[]
  duzeltmeler?: Duzeltme[]
}

export interface GunlukKaydi extends Kayit {
  tur: GunlukTuru
  tarih: EsnekTarih
  metin?: string
  litre?: number
  fotolar?: FotoRef[]
  kartIds?: string[]
  /** Vefat işleminin kendiliğinden eklediği kayıt. */
  olumKartId?: string
  /** Gruptaki kaybın kimliği; olumKartId grubu gösterir. */
  kayipId?: string
  /** Sayımda bir türün kimliği ya da "akvaryum". */
  sayimTuru?: string
  sayimNo?: number
  /** Elle yazılan başlık; boşsa "Karides Sayımı 1" gibi kendiliğinden yazılır. */
  baslik?: string
  sayimlar?: TurSayimi[]
  geriAlinan?: SayimParcasi[]
  /** Günü belirsiz kaydın elle verilen yeri (alan/gunluk.ts). */
  yer?: GunlukYeri
}

/** Ay içindeki yer: `gun` ve `an` üstündeki kaydın sırasıdır, `n` aynı aralıktakileri ayırır. Kaydın ayı değişirse geçersizdir. */
export interface GunlukYeri {
  ay: string
  gun: number
  an: string
  n: number
}

export interface Duyuru extends Kayit {
  baslik: string
  metin?: string
  kapak?: FotoRef
  kartId?: string
  sabit?: boolean
  /** Herkesin karşısına girişte bir kez çıkar. */
  giristeGoster?: boolean
}

/** Akvaryumun hikâyesindeki önemli tarih. */
export interface Olay extends Kayit {
  tarih: EsnekTarih
  baslik: string
  metin?: string
}

export interface SiteAyarlari extends Kayit {
  kapakTuru?: 'cizim' | 'foto'
  kapakFoto?: FotoRef
  /** Artık gösterilmez, yüklenmiş olan durur. */
  kapakFotoAcik?: FotoRef
  kapakCumlesi?: string
  hikaye?: string
  indirmeKapali?: boolean
  /** Alt bilgide görünen ad ve kuruluş tarihi. */
  sahip?: string
  kurulus?: EsnekTarih
}

export interface FotoBilgisi extends Kayit {
  genislik: number
  yukseklik: number
  /** İki boyun toplam bayt sayısı; kullanılan alan bundan hesaplanır. */
  boyut?: number
}

export interface Tablolar {
  turler: Tur
  kartlar: Kart
  gruplar: Grup
  bitkiler: Bitki
  gunluk: GunlukKaydi
  duyurular: Duyuru
  olaylar: Olay
  ayarlar: SiteAyarlari
  fotolar: FotoBilgisi
  yerler: Yer
}
export type TabloAdi = keyof Tablolar
export const TABLOLAR: TabloAdi[] = [
  'turler', 'kartlar', 'gruplar', 'bitkiler', 'gunluk', 'duyurular', 'olaylar', 'ayarlar', 'fotolar', 'yerler',
]
export type Veri = { [T in TabloAdi]: Tablolar[T][] }
export type Degisiklik = { [T in TabloAdi]: { tablo: T; koy: Tablolar[T] } | { tablo: T; sil: string } }[TabloAdi]

export const CINSIYET: Record<Cinsiyet, string> = { erkek: 'Erkek', disi: 'Dişi' }
export const EVRE: Record<Evre, string> = { yetiskin: 'Yetişkin', genc: 'Genç', yavru: 'Yavru' }
export const HAT: Record<string, string> = { standart: 'Standart', ozel: 'Özel tür', melez: 'Melez' }
export const GELIS = { alinma: 'Alınma', dogum: 'Doğumla' }
export const KONUM = { on: 'Ön', orta: 'Orta', arka: 'Arka', yuzen: 'Yüzen' }
export const ISIK = { az: 'Az', orta: 'Orta', cok: 'Çok' }
export const HIZ = { yavas: 'Yavaş', orta: 'Orta', hizli: 'Hızlı' }
export const BITKI_DURUM = { iyi: 'Sağlıklı', yeni: 'Yeni dikildi', zayif: 'Zayıf', kaldirildi: 'Kaldırıldı' }
export const GUNLUK_TURU: Record<GunlukTuru, string> = {
  su: 'Su değişimi', temizlik: 'Temizlik', olum: 'Ölüm', yeni: 'Yeni gelen', yavru: 'Yavru',
  dekor: 'Kum/dekor değişimi', ekipman: 'Ekipman', bitki: 'Bitki', saglik: 'Sağlık', sayim: 'Sayım', not: 'Not',
}

export function yeniId() {
  const b = crypto.getRandomValues(new Uint8Array(12))
  return Array.from(b, (x) => (x % 36).toString(36)).join('') + Date.now().toString(36)
}

export function yeniKayit(): Kayit {
  const simdi = simdiIso()
  return { id: yeniId(), olusturma: simdi, guncelleme: simdi }
}

export const bosVeri = (): Veri =>
  Object.fromEntries(TABLOLAR.map((t) => [t, []])) as unknown as Veri

/** Site boş açılır; hazır gelen tek şey bu listedir. */
export function baslangicTurleri(): Tur[] {
  const simdi = simdiIso()
  return [
    ['lepistes', 'Lepistes', 'Lepistesler'],
    ['karides', 'Karides', 'Karidesler'],
    ['neon', 'Neon', 'Neonlar'],
    ['copcu', 'Çöpçü', 'Çöpçüler'],
    ['vatoz', 'Vatoz', 'Vatozlar'],
    ['salyangoz', 'Salyangoz', 'Salyangozlar'],
  ].map(([id, ad, cogul], sira) => ({ id, ad, cogul, sira, olusturma: simdi, guncelleme: simdi }))
}
