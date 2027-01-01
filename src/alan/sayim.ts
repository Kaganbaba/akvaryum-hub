import { bagliParca, grupBitti, grupSayisi } from './grup'
import { gunlukSirasi } from './gunluk'
import { sayilir, turSayisi } from './kurallar'
import { tarihAnahtari } from './tarih'
import { turAyari } from './turAyari'
import type { Grup, GunlukKaydi, SayimSatiri, Tur, TurSayimi, Veri } from './tipler'

export const AKVARYUM = 'akvaryum'

export const sayimAcik = (turler: Tur[], turId: string) => turAyari(turler.find((t) => t.id === turId)).sayim
export const sayimTurleri = (turler: Tur[]) => [...turler].sort((a, b) => a.sira - b.sira).filter((t) => turAyari(t).sayim)

/** Salyangozda yalnızca büyükler sayılır, adı da bunu söyler. */
export const sayilanAdi = (t: Tur | undefined) => (t && turAyari(t).yalnizBuyuk ? `Büyük ${t.cogul.toLocaleLowerCase('tr')}` : (t?.ad ?? 'Silinmiş tür'))

const turAdi = (turler: Tur[], tur: string | undefined) => (tur === AKVARYUM ? 'Akvaryum' : turler.find((t) => t.id === tur)?.ad)
export const otomatikBaslik = (g: Pick<GunlukKaydi, 'sayimTuru' | 'sayimNo'>, turler: Tur[]) => [turAdi(turler, g.sayimTuru), 'Sayımı', g.sayimNo].filter(Boolean).join(' ')
export const sayimBasligi = (g: GunlukKaydi, turler: Tur[]) => g.baslik || otomatikBaslik(g, turler)

/** Her türün ve akvaryum sayımının numarası kendi içinde artar. Türü değişmeyen kayıt numarasını korur. */
export function sayimNumarasi(gunluk: GunlukKaydi[], id: string, sayimTuru: string | undefined) {
  const eski = gunluk.find((g) => g.id === id)
  if (eski?.sayimNo && eski.sayimTuru === sayimTuru) return eski.sayimNo
  return 1 + Math.max(0, ...gunluk.filter((g) => g.id !== id && !g.silindi && g.tur === 'sayim' && g.sayimTuru === sayimTuru).map((g) => g.sayimNo ?? 0))
}

const topla = (l: SayimSatiri[]) => (l.some((s) => s.adet !== undefined) ? l.reduce((t, s) => t + (s.adet ?? 0), 0) : undefined)
/** Satırlara bölündüyse toplamı, bölünmediyse yazılan sayı. */
export const sayimAdedi = (s: TurSayimi | undefined) => (s?.satirlar ? topla(s.satirlar) : s?.adet)
export const adetYaz = (s: TurSayimi) => `${s.yaklasik ? '~' : ''}${sayimAdedi(s) ?? '-'}`
export const farkYaz = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')
export const turSayimi = (g: GunlukKaydi | undefined, turId: string) => (g?.tur === 'sayim' ? g.sayimlar?.find((s) => s.turId === turId) : undefined)

/** O türün bütün sayımları, en yeni en üstte. */
export const sayimGecmisi = (gunluk: GunlukKaydi[], turId: string) => gunlukSirasi(gunluk.filter((g) => !g.silindi && turSayimi(g, turId)))

/** Bu kayıttan bir önceki sayım; kayıt henüz kaydedilmemiş de olabilir. */
export function oncekiSayim(gunluk: GunlukKaydi[], g: GunlukKaydi, turId: string) {
  const l = gunlukSirasi([...gunluk.filter((x) => x.id === g.id || (!x.silindi && turSayimi(x, turId))).filter((x) => x.id !== g.id), g])
  return turSayimi(l[l.indexOf(g) + 1], turId)
}
/** "Önceki: 24 · Fark: −4" */
export function farkMetni(simdiki: TurSayimi, onceki: TurSayimi | undefined) {
  const [a, b] = [sayimAdedi(simdiki), sayimAdedi(onceki)]
  return onceki && a !== undefined && b !== undefined ? `Önceki: ${adetYaz(onceki)} · Fark: ${farkYaz(a - b)}` : undefined
}

/** Kaydedilmeden önce: yazılmamış türler ve satırlar atılır, toplam, numara ve kart bağlantıları yazılır. */
export function sayimHazirla(g: GunlukKaydi, v: Veri): GunlukKaydi {
  if (g.tur !== 'sayim') return { ...g, baslik: undefined, sayimTuru: undefined, sayimNo: undefined, sayimlar: undefined }
  const sayimlar = (g.sayimlar ?? []).flatMap((s): TurSayimi[] => {
    const adet = sayimAdedi(s)
    if (adet === undefined || (g.sayimTuru !== AKVARYUM && s.turId !== g.sayimTuru)) return []
    return [{ ...s, adet, satirlar: s.satirlar?.filter((x) => x.adet !== undefined) }]
  })
  const y: GunlukKaydi = { ...g, litre: undefined, sayimlar, sayimNo: sayimNumarasi(v.gunluk, g.id, g.sayimTuru) }
  const kartIds = v.gruplar.filter((x) => !x.silindi && sayilir(x, v.turler) && sayimlar.some((s) => s.turId === x.turId)).map((x) => x.id)
  const baslik = g.baslik?.trim()
  return { ...y, kartIds: kartIds.length ? kartIds : undefined, baslik: baslik && baslik !== otomatikBaslik(y, v.turler) ? baslik : undefined }
}
export const sayimHatasi = (g: GunlukKaydi) =>
  g.tur !== 'sayim' ? '' : !g.sayimTuru ? 'Neyi saydığını seçmelisin.' : g.sayimlar?.length ? '' : 'Kaç tane saydığını yazmalısın.'

// ---- Kart sayısıyla karşılaştırma ----

export const bagliGruplar = (gruplar: Grup[], sayimId: string) => gruplar.filter((g) => !g.silindi && bagliParca(g, sayimId))

/** Farkın işlenebileceği gruplar; hepsi öldüyse onlar da seçilebilir. */
export function farkGruplari(v: Veri, turId: string) {
  const l = v.gruplar.filter((g) => !g.silindi && g.turId === turId && sayilir(g, v.turler))
  const yasayan = l.filter((g) => !grupBitti(g))
  return yasayan.length ? yasayan : l
}

/** Karttaki sayı ve sayım ondan farklıysa farkı. Kartta hiç sayı yoksa bütün sayım farktır. */
export function kartFarki(v: Veri, turId: string, adet: number) {
  const kart = turSayisi(v, turId)
  // Adedi yazılmamış grup da sayısı bilinmeyendir; kartı hiç olmayan türde sorulacak bir şey yoktur.
  return kart === undefined && !farkGruplari(v, turId).length ? undefined : { kart, fark: adet - (kart ?? 0) }
}

export interface SayimSorusu {
  turId: string
  /** Bu sayımla daha önce işlenmiş kayıp, yavru ya da düzeltme olan gruplar. */
  bagli: Grup[]
  /** Sayı ya da tür değişti: karttaki sayıyla yeniden karşılaştırılır. */
  farkSor: boolean
}

/** Kaydederken sorulacaklar. Yalnızca notu ya da fotoğrafı değişen kayıtta hiçbir şey sorulmaz. */
export function sayimSorulari(v: Veri, yeni: GunlukKaydi, eski: GunlukKaydi | undefined): SayimSorusu[] {
  const bagli = bagliGruplar(v.gruplar, yeni.id)
  const turIds = new Set([...(yeni.sayimlar ?? []).map((s) => s.turId), ...bagli.map((g) => g.turId)])
  return [...turIds].flatMap((turId) => {
    const y = turSayimi(yeni, turId)
    const e = turSayimi(eski, turId)
    const farkSor = !!y && sayimAdedi(y) !== sayimAdedi(e)
    const tarihi = tarihAnahtari(yeni.tarih) !== tarihAnahtari(eski?.tarih)
    const b = bagli.filter((g) => g.turId === turId)
    const soru = { turId, bagli: !y !== !e || farkSor || tarihi ? b : [], farkSor }
    return soru.bagli.length || (farkSor && sayimFarki(v, yeni, turId)) ? [soru] : []
  })
}

/** Eski tarihli sayım bugünkü sayıyla karşılaştırılmaz: yalnızca türün en yeni sayımında fark aranır. */
export function sayimFarki(v: Veri, g: GunlukKaydi, turId: string) {
  const adet = sayimAdedi(turSayimi(g, turId))
  if (adet === undefined || sayimGecmisi([...v.gunluk.filter((x) => x.id !== g.id), g], turId)[0] !== g) return
  const f = kartFarki(v, turId, adet)
  return f?.fark ? f : undefined
}

export type SayimIslemi = 'kayip' | 'yavru' | 'duzelt' | 'dokunma'
export interface SayimKarari {
  bagli?: 'geri' | 'kalsin'
  islem?: SayimIslemi
  azaldi?: boolean
  /** Hangi gruba kaç adet işleneceği. */
  dagilim?: Record<string, number | undefined>
}
export type SayimKararlari = Record<string, SayimKarari>

export const sayisiYok = (g: Grup) => grupSayisi(g) === undefined
