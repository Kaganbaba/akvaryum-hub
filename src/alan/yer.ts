import { grupAlimlari, grupHazirla } from './grup'
import { kartAdi, kucuk, turkceSirala } from './kurallar'
import type { Oge } from './ogeler'
import type { Degisiklik, Grup, Kart, Veri, Yer } from './tipler'

export type YerBilgisi = { yerId?: string; nereden?: string }

/** Bir yere bağlanabilen tek şey: kart ya da grubun bir alımı. */
export interface Parca {
  kayitId: string
  alimId?: string
  ad: string
}

const baglarMi = (o: Kart | Grup, yerId: string) => ('alimlar' in o && o.alimlar ? o.alimlar.some((a) => a.yerId === yerId) : 'yerId' in o && o.yerId === yerId)

/** O yerden alınan balıklar ve gruplar. Akvaryumda doğan sayılmaz. */
export function yerBaliklari(v: Veri, yerId: string): Oge[] {
  const l: Oge[] = [
    ...v.kartlar.filter((k) => k.gelis !== 'dogum' && baglarMi(k, yerId)).map((kayit): Oge => ({ tablo: 'kartlar', kayit })),
    ...v.gruplar.filter((g) => baglarMi(g, yerId)).map((kayit): Oge => ({ tablo: 'gruplar', kayit })),
  ]
  const ad = (o: Oge) => kartAdi(o.kayit as Kart | Grup, v.turler)
  return l.sort((a, b) => turkceSirala(ad(a), ad(b)))
}

/** Aynı adlı yerleri ayırt eden yazı: oradan alınan balıkların adları. */
export function yerBalikAdlari(v: Veri, yerId: string, enFazla = 6) {
  const l = yerBaliklari(v, yerId).map((o) => kartAdi(o.kayit as Kart | Grup, v.turler))
  return l.length > enFazla ? `${l.slice(0, enFazla).join(', ')} ve ${l.length - enFazla} kart daha` : l.join(', ')
}
export const yerEtiketi = (v: Veri, y: Yer) => [y.ad, yerBalikAdlari(v, y.id)].filter(Boolean).join(' · ')

export const yerSirasi = (v: Veri) => [...v.yerler].sort((a, b) => turkceSirala(a.ad, b.ad) || a.olusturma.localeCompare(b.olusturma))

/** Çöp kutusundakiler dahil bu yere bağlı kayıt var mı? */
export const yerKullaniliyor = (ham: Veri, yerId: string) => [...ham.kartlar, ...ham.gruplar].some((k) => baglarMi(k, yerId))

const duz = (ad: string) => kucuk(ad.trim().replace(/\s+/g, ' '))

/** Henüz bir yere bağlanmamış eski yazılar, aynı yazılanlar bir arada. */
export function bekleyenYerler(v: Veri): { ad: string; parcalar: Parca[] }[] {
  const l: (Parca & { yer: string })[] = []
  for (const k of v.kartlar)
    if (!k.yerId && k.gelis !== 'dogum' && k.nereden?.trim()) l.push({ kayitId: k.id, ad: kartAdi(k, v.turler), yer: k.nereden.trim() })
  for (const g of v.gruplar)
    for (const a of grupAlimlari(g))
      if (!a.yerId && a.nereden?.trim()) l.push({ kayitId: g.id, alimId: a.id, ad: `${kartAdi(g, v.turler)}${a.adet ? `, ${a.adet} adet` : ''}`, yer: a.nereden.trim() })
  return [...Map.groupBy(l, (x) => duz(x.yer)).values()].map((p) => ({ ad: p[0].yer, parcalar: p.map(({ yer: _, ...x }) => x) })).sort((a, b) => turkceSirala(a.ad, b.ad))
}

/** `sec`, her kart ve alım için yeni yerini söyler; undefined dönerse o kayda dokunulmaz. */
export function yerleriYaz(v: Veri, an: string, sec: (kayitId: string, alimId: string | undefined, yerId: string | undefined) => string | undefined): Degisiklik[] {
  const d: Degisiklik[] = []
  for (const k of v.kartlar) {
    const yerId = sec(k.id, undefined, k.yerId)
    if (yerId) d.push({ tablo: 'kartlar', koy: { ...k, yerId, nereden: undefined, guncelleme: an } })
  }
  for (const g of v.gruplar) {
    let degisti = false
    const alimlar = grupAlimlari(g).map((a) => {
      const yerId = sec(g.id, a.id, a.yerId)
      if (!yerId) return a
      degisti = true
      return { ...a, yerId, nereden: undefined }
    })
    if (degisti) d.push({ tablo: 'gruplar', koy: { ...grupHazirla({ ...g, alimlar }), guncelleme: an } })
  }
  return d
}

/** Yazılmış ama listeden seçilmemiş ya da yeni yer olarak eklenmemiş. Değişmeyen eski yazı sorun değildir. */
export const yerEksik = (yeni: YerBilgisi, eski?: YerBilgisi) =>
  !yeni.yerId && !!yeni.nereden?.trim() && yeni.nereden !== eski?.nereden
export const YER_EKSIK = 'Alındığı yeri listeden seç ya da “Yeni yer olarak ekle”ye bas.'
