import type { Kisi } from '../giris/katman'

/** Kaç profil rengi var? Renklerin kendisi tema.css içindeki .kisi-resmi bölümündedir. */
export const RENK_SAYISI = 12

type Kimlik = { ad?: string; eposta: string; renk?: number }

/** "Deniz Kaya" için DK; adı bilinmeyende e-postanın ilk harfi. */
export function basHarfler({ ad, eposta }: Kimlik) {
  const k = (ad?.trim() || eposta).split(/\s+/)
  const ilk = (s: string) => [...s][0] ?? ''
  return (ilk(k[0]) + (k.length > 1 ? ilk(k.at(-1)!) : '')).toLocaleUpperCase('tr')
}

/** Kişinin kaydındaki renk. Eski kayıtlarda e-postadan hesaplanır; iki durumda da hiç değişmez. */
export function kisiRengi({ eposta, renk }: Kimlik) {
  if (renk !== undefined) return renk
  let h = 2166136261
  for (const c of eposta) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return h % RENK_SAYISI
}

/** Yeni kişiye, listede kullanılmayanlardan rastgele bir renk. */
export function yeniRenk(kisiler: Kimlik[], rastgele = Math.random()) {
  const dolu = new Set(kisiler.map(kisiRengi))
  const hepsi = Array.from({ length: RENK_SAYISI }, (_, n) => n)
  const bos = hepsi.filter((n) => !dolu.has(n))
  const l = bos.length ? bos : hepsi
  return l[Math.floor(rastgele * l.length)]
}

export const kisiAdi = (k: Kimlik) => k.ad ?? k.eposta
export const rolAdi = (k: Kisi) => (k.ana ? 'Ana admin' : k.rol === 'admin' ? 'Admin' : 'Üye')

