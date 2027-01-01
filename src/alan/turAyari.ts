import { HAT, type Grup, type HatSecenegi, type Kart, type Tur, type TurAlani } from './tipler'

export const TUR_ALANLARI: Record<TurAlani, string> = {
  cesit: 'Çeşidi', cinsiyet: 'Cinsiyeti', evre: 'Evresi', aile: 'Aile', renkDesen: 'Renk ve desen', hat: 'Hat türü',
}
const HEPSI = Object.keys(TUR_ALANLARI) as TurAlani[]
const STANDART_HATLAR: HatSecenegi[] = Object.entries(HAT).map(([id, ad]) => ({ id, ad }))

type Ayar = Required<Pick<Tur, 'alanlar' | 'cesitAdi' | 'hatlar' | 'sayim' | 'sayimSatirlari'>> & { /** Küçükler hiçbir sayıya katılmaz. */ yalnizBuyuk: boolean }
const AILESIZ: Partial<Ayar> = { alanlar: ['cesit', 'cinsiyet', 'evre', 'renkDesen'] }
/** Hazır türlerin ayarı; Yönetim > Türler'de değiştirilince türün kendi kaydındaki geçerli olur. */
const HAZIR: Record<string, Partial<Ayar>> = {
  neon: { alanlar: ['cesit', 'renkDesen'], sayim: true },
  copcu: AILESIZ,
  vatoz: AILESIZ,
  salyangoz: { ...AILESIZ, sayim: true, yalnizBuyuk: true },
  karides: {
    alanlar: ['cesit', 'cinsiyet', 'evre', 'renkDesen', 'hat'],
    cesitAdi: 'Renk',
    hatlar: [
      { id: 'renkli', ad: 'Renkli' }, { id: 'yari-renkli', ad: 'Yarı renkli' }, { id: 'farkli-renkli', ad: 'Farklı renkli' },
      { id: 'seffaf', ad: 'Şeffaf' }, { id: 'siyah', ad: 'Siyah' },
    ],
    sayim: true,
    sayimSatirlari: [
      { id: 'kirmizi', ad: 'Kırmızı', renk: '#e5484d' }, { id: 'mavi', ad: 'Mavi', renk: '#3b82f6' }, { id: 'sari', ad: 'Sarı', renk: '#f2c230' },
      { id: 'seffaf', ad: 'Şeffaf', renk: '#dbe7ee' }, { id: 'siyah', ad: 'Siyah', renk: '#2b2f36' },
    ],
  },
}

/** Ayarı olmayan türde (lepistes ve önceden eklenmiş türler) bütün alanlar görünür. */
export function turAyari(t: Tur | undefined): Ayar {
  const hazir = HAZIR[t?.id ?? '']
  return {
    alanlar: t?.alanlar ?? hazir?.alanlar ?? HEPSI,
    cesitAdi: t?.cesitAdi || (t?.alanlar ? undefined : hazir?.cesitAdi) || TUR_ALANLARI.cesit,
    hatlar: t?.hatlar ?? hazir?.hatlar ?? STANDART_HATLAR,
    sayim: t?.sayim ?? hazir?.sayim ?? false,
    sayimSatirlari: t?.sayimSatirlari ?? hazir?.sayimSatirlari ?? [],
    yalnizBuyuk: hazir?.yalnizBuyuk ?? false,
  }
}

const turBul = (turler: Tur[], id: string) => turler.find((t) => t.id === id)
export const alanVar = (turler: Tur[], turId: string, alan: TurAlani) => turAyari(turBul(turler, turId)).alanlar.includes(alan)

/** Seçili ama listede olmayan eski seçenek de görünür ki kayıtlı bilgi kaybolmasın. */
export function hatSecenekleri(t: Tur | undefined, secili?: string): HatSecenegi[] {
  const { hatlar } = turAyari(t)
  return secili && HAT[secili] && !hatlar.some((h) => h.id === secili) ? [...hatlar, { id: secili, ad: HAT[secili] }] : hatlar
}
export const hatAdi = (turler: Tur[], k: Pick<Kart, 'turId' | 'hat'>) =>
  hatSecenekleri(turBul(turler, k.turId), k.hat).find((h) => h.id === k.hat)?.ad

/** Türünde gizli olan alanlar çıkarılmış kopya. Yalnızca göstermek içindir, kaydedilmez. */
export function gorunen<K extends Kart | Grup>(k: K, turler: Tur[]): K {
  const { alanlar } = turAyari(turBul(turler, k.turId))
  const gizli = (['cesit', 'cinsiyet', 'evre', 'renkDesen', 'hat'] as const).filter((a) => !alanlar.includes(a))
  return gizli.length ? { ...k, ...Object.fromEntries(gizli.map((a) => [a, undefined])) } : k
}
