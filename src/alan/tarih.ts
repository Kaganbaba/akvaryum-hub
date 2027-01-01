import { simdi as suAn } from './saat'

/** Yalnızca yıl, yıl ve ay ya da tam tarih olabilir. */
export interface EsnekTarih {
  yil: number
  ay?: number
  gun?: number
  tahmini?: boolean
}

const AYLAR = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
]
const kisaAy = (ay: number) => AYLAR[ay - 1].slice(0, 3)

/** "13 Oca 2027"; gün ya da ay bilinmiyorsa "Ağustos 2026" ya da "2027". */
export function tarihYaz(t: EsnekTarih | undefined): string | undefined {
  if (!t) return undefined
  if (!t.ay) return String(t.yil)
  return t.gun ? `${t.gun} ${kisaAy(t.ay)} ${t.yil}` : `${AYLAR[t.ay - 1]} ${t.yil}`
}

// Cihazın saat dilimi ne olursa olsun tarihler Türkiye saatiyledir.
const TURKIYE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})
function parcala(d: Date) {
  const p = Object.fromEntries(TURKIYE.formatToParts(d).map((x) => [x.type, x.value]))
  return { tarih: { yil: +p.year, ay: +p.month, gun: +p.day }, saat: `${p.hour}:${p.minute}` }
}

export const bugun = (): EsnekTarih => parcala(new Date(suAn())).tarih

const iki = (n = 0) => String(n).padStart(2, '0')

/** Karşılaştırma için metin: bilinmeyen ay ve gün 00 olur. */
export const tarihAnahtari = (t: EsnekTarih | undefined) => (t ? `${String(t.yil).padStart(4, '0')}-${iki(t.ay)}-${iki(t.gun)}` : '')

/** Sıralama: günü bilinmeyen tarih ayın 1'i, ayı da bilinmeyen 1 Ocak sayılır. */
export const siraAnahtari = (t: EsnekTarih | undefined) => (t ? tarihAnahtari(tamTarih(t)) : '')

export const isodan = (iso: string): EsnekTarih => parcala(new Date(iso)).tarih

/** "16 Haz 2026, Saat 23:39" */
export function tarihSaatYaz(iso: string) {
  const { tarih, saat } = parcala(new Date(iso))
  return `${tarihYaz(tarih)}, Saat ${saat}`
}

/** Yılın okunuşuna uyan ekle: "1 Oca 2027'den beri" */
export function denBeri(iso: string) {
  const t = isodan(iso)
  const ek = t.yil % 10
    ? ['', 'den', 'den', 'ten', 'ten', 'ten', 'dan', 'den', 'den', 'dan'][t.yil % 10]
    : ['den', 'dan', 'den', 'dan', 'tan', 'den', 'tan', 'ten', 'den', 'dan'][(t.yil / 10) % 10]
  return `${tarihYaz(t)}'${ek} beri`
}

/** Gün başlığı: "Bugün", "Dün", "22 Kasım 2026". */
export function gunBasligi(iso: string, simdi = bugun()) {
  const t = isodan(iso)
  const gun = gunFarki(t, simdi)
  return gun === 0 ? 'Bugün' : gun === 1 ? 'Dün' : uzunTarih(t)
}
export const uzunTarih = (t: EsnekTarih) => `${t.gun} ${AYLAR[t.ay! - 1]} ${t.yil}`

export const ayAdi = (ay: number) => AYLAR[ay - 1]

// ---- Süre: bütün sitede tek kural ----

/** Yalnızca hesap için: günü bilinmeyen tarih ayın 1'i, ayı da bilinmeyen 1 Ocak sayılır. */
export const tamTarih = (t: EsnekTarih) => ({ yil: t.yil, ay: t.ay ?? 1, gun: t.ay ? (t.gun ?? 1) : 1 })
export const belirsiz = (t: EsnekTarih) => !t.ay || !t.gun || !!t.tahmini

const gunSayisi = (t: EsnekTarih) => {
  const { yil, ay, gun } = tamTarih(t)
  return Date.UTC(yil, ay - 1, gun) / 864e5
}
export const gunFarki = (bas: EsnekTarih, son: EsnekTarih) => gunSayisi(son) - gunSayisi(bas)

/** İki tarih arası: "27 gün", "1 ay 3 gün", "1 yıl 5 ay". */
export function aralikYaz(bas: EsnekTarih, son: EsnekTarih) {
  const b = tamTarih(bas)
  const s = gunSayisi(son)
  // Ayın 31'inden sayarken kısa aylar son günlerinde dolar.
  const ekle = (ay: number) => Date.UTC(b.yil, b.ay - 1 + ay, Math.min(b.gun, new Date(Date.UTC(b.yil, b.ay + ay, 0)).getUTCDate())) / 864e5
  const t = tamTarih(son)
  let ay = (t.yil - b.yil) * 12 + t.ay - b.ay
  if (ekle(ay) > s) ay--
  const yil = Math.floor(ay / 12)
  if (yil) return ay % 12 ? `${yil} yıl ${ay % 12} ay` : `${yil} yıl`
  const gun = s - ekle(ay)
  return ay ? `${ay} ay${gun ? ` ${gun} gün` : ''}` : `${gun} gün`
}

/** Saati bilinmeyen tarih: "Bugün", "Dün", "3 gün önce". Gelecekteyse tarihin kendisi. */
export function gunOnceYaz(t: EsnekTarih, simdi = bugun()) {
  const gun = gunFarki(t, simdi)
  if (gun < 0) return tarihYaz(t)!
  return gun === 0 ? 'Bugün' : gun === 1 ? 'Dün' : `${aralikYaz(t, simdi)} önce`
}

/** Saati bilinen an: "Az önce", "25 saniye önce", "30 dakika önce", "1 saat önce", sonra günler. */
export function anOnceYaz(iso: string, simdi = suAn()) {
  const an = Date.parse(iso)
  const sn = Math.floor((simdi - an) / 1000)
  if (sn < 10) return 'Az önce'
  if (sn < 60) return `${sn} saniye önce`
  if (sn < 3600) return `${Math.floor(sn / 60)} dakika önce`
  if (sn < 86400) return `${Math.floor(sn / 3600)} saat önce`
  const gecen = new Date(an + Math.floor(sn / 86400) * 864e5).toISOString()
  return `${aralikYaz(isodan(iso), isodan(gecen))} önce`
}

/** a kesin olarak b'den önce mi? Bilinen en ince ortak ayrıntıya bakar. */
export function kesinOnce(a: EsnekTarih, b: EsnekTarih) {
  if (a.yil !== b.yil) return a.yil < b.yil
  if (!a.ay || !b.ay || a.ay !== b.ay) return !!a.ay && !!b.ay && a.ay < b.ay
  return !!a.gun && !!b.gun && a.gun < b.gun
}
