import { kartAdi } from './kurallar'
import type { Bitki, FotoRef, Grup, Kart, Veri } from './tipler'

/** Bilgi kartı açılabilen her şey. */
export type Oge =
  | { tablo: 'kartlar'; kayit: Kart }
  | { tablo: 'gruplar'; kayit: Grup }
  | { tablo: 'bitkiler'; kayit: Bitki }

export function ogeBul(v: Veri, id: string | undefined): Oge | undefined {
  const kart = v.kartlar.find((k) => k.id === id)
  if (kart) return { tablo: 'kartlar', kayit: kart }
  const grup = v.gruplar.find((k) => k.id === id)
  if (grup) return { tablo: 'gruplar', kayit: grup }
  const bitki = v.bitkiler.find((k) => k.id === id)
  return bitki && { tablo: 'bitkiler', kayit: bitki }
}

export const ogeAdi = (o: Oge, v: Veri) => (o.tablo === 'bitkiler' ? o.kayit.ad : kartAdi(o.kayit, v.turler))

/** Kapakta görünen görsel; kart görseli yoksa orijinal fotoğraf kullanılır. */
export const ogeGorseli = (o: Oge): FotoRef | undefined =>
  o.kayit.gorsel ?? (o.tablo === 'kartlar' ? (o.kayit.orijinal ?? o.kayit.galeri?.[0]) : undefined)
/** Açık tema için ayrıca yüklenen görsel. */
export const ogeAcikGorseli = (o: Oge) => (o.tablo === 'kartlar' ? o.kayit.gorselAcik : undefined)

export const FORM_ADI = { kartlar: 'kart', gruplar: 'grup', bitkiler: 'bitki', gunluk: 'gunluk', duyurular: 'duyuru' } as const
export type FormluTablo = keyof typeof FORM_ADI
export const duzenleYolu = (t: FormluTablo, id: string) => `/yonetim/duzenle/${FORM_ADI[t]}/${id}`
export const ekleYolu = (t: FormluTablo) => `/yonetim/ekle/${FORM_ADI[t]}`
