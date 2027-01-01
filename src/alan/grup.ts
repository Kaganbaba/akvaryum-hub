import { kesinOnce, siraAnahtari, tarihYaz } from './tarih'
import type { Alim, Grup, Kayip, SayimParcasi, Yer } from './tipler'

const topla = (l: { adet?: number }[]) => l.reduce((t, x) => t + (x.adet ?? 0), 0)

/** Grubun alımları. Eski kayıtta tek adet ve geliş tarihi vardır; onlar kaynağı bilinmeyen bir alım olur. */
export const grupAlimlari = (g: Grup): Alim[] =>
  g.alimlar ?? (g.adet !== undefined || g.gelisTarihi ? [{ id: 'eski', adet: g.adet, tarih: g.gelisTarihi }] : [])

export const kayipSayisi = (g: Grup) => topla(g.kayiplar ?? [])
export const duzeltmeSayisi = (g: Grup) => topla(g.duzeltmeler ?? [])

/** Yaşayanların sayısı. Hiç adet yazılmadıysa undefined, yani "-". */
export function grupSayisi(g: Grup): number | undefined {
  const l = grupAlimlari(g)
  return l.some((a) => a.adet !== undefined) ? topla(l) + duzeltmeSayisi(g) - kayipSayisi(g) : undefined
}

/** Hepsi ölen grup yalnızca Anısına'da durur. */
export const grupBitti = (g: Grup) => kayipSayisi(g) > 0 && (grupSayisi(g) ?? 0) <= 0

export const alimKaybi = (g: Grup, id: string) => topla((g.kayiplar ?? []).filter((k) => k.alimId === id))

/** Grubun ilk gelişi; akvaryumda doğanlar geliş sayılmaz. */
export const grupGelisi = (g: Grup) =>
  grupAlimlari(g).flatMap((a) => (a.yavru ? [] : (a.tarih ?? []))).sort((a, b) => siraAnahtari(a).localeCompare(siraAnahtari(b)))[0]

/** Yeniden eskiye; tarihi bilinmeyen sonda. */
export const kayipSirasi = (l: Kayip[]) => [...l].sort((a, b) => siraAnahtari(b.tarih).localeCompare(siraAnahtari(a.tarih)))

export const alimAdi = (a: Alim, yerler: Yer[]) => (a.yavru && 'Yavru') || yerler.find((y) => y.id === a.yerId)?.ad || a.nereden?.trim() || 'Kaynağı bilinmiyor'
/** "Mavi Köşe · 4 adet · Ağustos 2026" */
export const alimYaz = (a: Alim, yerler: Yer[]) => [alimAdi(a, yerler), alimAyrintisi(a)].filter(Boolean).join(' · ')
export const alimAyrintisi = (a: Alim) =>
  [a.adet !== undefined && `${a.adet} adet`, a.tarih && tarihYaz(a.tarih) + (a.tarih.tahmini ? ' (Tahmini)' : ''), a.sayimId && 'sayımda fark edildi'].filter(Boolean).join(' · ')

/** Kaydedilmeden önce: boş alım satırları atılır, toplam ve ilk geliş yeniden hesaplanır. */
export function grupHazirla(g: Grup): Grup {
  const y = { ...g, alimlar: grupAlimlari(g).filter((a) => a.yerId || a.nereden?.trim() || a.adet !== undefined || a.tarih) }
  return { ...y, kayiplar: g.kayiplar?.length ? g.kayiplar : undefined, duzeltmeler: g.duzeltmeler?.length ? g.duzeltmeler : undefined, adet: grupSayisi(y), gelisTarihi: grupGelisi(y) }
}

/** Grupta bir sayımın işlediği alım (yavru), kayıp ve düzeltmeler. */
export function bagliParca(g: Grup, sayimId: string): SayimParcasi | undefined {
  const bul = <T extends { sayimId?: string }>(l: T[] | undefined) => {
    const b = l?.filter((x) => x.sayimId === sayimId)
    return b?.length ? b : undefined
  }
  const p = { grupId: g.id, alimlar: bul(g.alimlar), kayiplar: bul(g.kayiplar), duzeltmeler: bul(g.duzeltmeler) }
  return p.alimlar || p.kayiplar || p.duzeltmeler ? p : undefined
}
export function parcaCikar(g: Grup, sayimId: string): Grup {
  const kalan = <T extends { sayimId?: string }>(l: T[] | undefined) => l?.filter((x) => x.sayimId !== sayimId)
  return grupHazirla({ ...g, alimlar: kalan(g.alimlar), kayiplar: kalan(g.kayiplar), duzeltmeler: kalan(g.duzeltmeler) })
}
export function parcaEkle(g: Grup, p: Omit<SayimParcasi, 'grupId'>): Grup {
  const ekle = <T extends { id: string }>(l: T[] = [], yeni: T[] = []) => [...l, ...yeni.filter((x) => !l.some((y) => y.id === x.id))]
  return grupHazirla({ ...g, alimlar: ekle(grupAlimlari(g), p.alimlar), kayiplar: ekle(g.kayiplar, p.kayiplar), duzeltmeler: ekle(g.duzeltmeler, p.duzeltmeler) })
}
/** "4 kayıp, 2 yavru" */
export const parcaYaz = (p: SayimParcasi) =>
  [
    p.kayiplar && `${topla(p.kayiplar)} kayıp`, p.alimlar && `${topla(p.alimlar)} yavru`,
    p.duzeltmeler && `sayı düzeltmesi (${topla(p.duzeltmeler) > 0 ? '+' : '−'}${Math.abs(topla(p.duzeltmeler))})`,
  ].filter(Boolean).join(', ')

export function grupHatalari(grup: Grup, yerler: Yer[] = []): string[] {
  const g = grupHazirla(grup)
  const h: string[] = []
  const alimlar = grupAlimlari(g)
  const kayiplar = g.kayiplar ?? []
  if (!g.turId) h.push('Tür seçmelisin.')
  if (alimlar.length > 1 && alimlar.some((a) => a.adet === undefined)) h.push('Her alımın adedini yazmalısın.')
  if (kayiplar.some((k) => !Number.isInteger(k.adet) || k.adet < 1)) h.push('Kaç tanesinin öldüğünü yazmalısın.')
  if (kayipSayisi(g) > topla(alimlar) + duzeltmeSayisi(g)) h.push('Ölenlerin sayısı gruptakilerden fazla olamaz.')
  for (const a of alimlar) if (a.adet !== undefined && alimKaybi(g, a.id) > a.adet) h.push(`${alimAdi(a, yerler)}: ölenlerin sayısı bu alımın adedinden fazla olamaz.`)
  if (kayiplar.some((k) => k.alimId && !alimlar.some((a) => a.id === k.alimId))) h.push('Kaybı yazılı olan bir alım kaldırılamaz.')
  for (const k of kayiplar) {
    if (!k.tarih) continue
    const ilgili = k.alimId ? alimlar.filter((a) => a.id === k.alimId) : alimlar
    if (ilgili.length && ilgili.every((a) => a.tarih && kesinOnce(k.tarih!, a.tarih))) h.push('Ölüm tarihi, geliş tarihinden önce olamaz.')
  }
  return [...new Set(h)]
}
