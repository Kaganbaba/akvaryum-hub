import exifr from 'exifr'
import type { EsnekTarih } from '../alan/tarih'

const BUYUK = 2560
const KUCUK = 800
/** Her boy ayrı bir Firestore belgesidir ve 1 MB sınırının güvenle altında kalır. */
export const EN_FAZLA = { buyuk: 900_000, kucuk: 100_000 }

export interface IslenmisFoto {
  buyuk: Blob
  kucuk: Blob
  genislik: number
  yukseklik: number
  /** Gizli bilgiler silinmeden önce okunan çekim tarihi. */
  cekim?: EsnekTarih
}

/** Kırpma: `yakinlik` 1 iken çerçeve dolar; x ve y, 4:3 birimlik çerçevede kayma miktarıdır. */
export interface Kirpma {
  yakinlik: number
  x: number
  y: number
}

const jpeg = (t: HTMLCanvasElement, kalite: number) =>
  new Promise<Blob>((tamam, red) => t.toBlob((b) => (b ? tamam(b) : red(new Error('Fotoğraf işlenemedi.'))), 'image/jpeg', kalite))

function tuval(g: number, y: number, zemin = '#000') {
  const t = document.createElement('canvas')
  t.width = Math.round(g)
  t.height = Math.round(y)
  const c = t.getContext('2d')!
  c.fillStyle = zemin
  c.fillRect(0, 0, t.width, t.height)
  c.imageSmoothingQuality = 'high'
  return { t, c }
}

/** Sınıra sığan en iyi hâl: önce kalite, yetmezse boyut biraz düşer. */
async function sigdir(kaynak: HTMLCanvasElement, enFazla: number, kaliteler: number[]) {
  for (let olcek = 1; olcek > 0.1; olcek *= 0.85) {
    let t = kaynak
    if (olcek < 1) {
      const k = tuval(kaynak.width * olcek, kaynak.height * olcek)
      k.c.drawImage(kaynak, 0, 0, k.t.width, k.t.height)
      t = k.t
    }
    for (const kalite of kaliteler) {
      const blob = await jpeg(t, kalite)
      if (blob.size <= enFazla) return { blob, genislik: t.width, yukseklik: t.height }
    }
  }
  throw new Error('Fotoğraf yeterince küçültülemedi.')
}

/** 1. aşama yedeğindeki büyük dosyaları yeni sınıra indirir. */
export async function kucult(dosya: Blob, boy: keyof typeof EN_FAZLA) {
  const resim = await coz(dosya)
  const o = Math.min(1, (boy === 'buyuk' ? BUYUK : KUCUK) / Math.max(resim.width, resim.height))
  const { t, c } = tuval(resim.width * o, resim.height * o)
  c.drawImage(resim, 0, 0, t.width, t.height)
  resim.close()
  return sigdir(t, EN_FAZLA[boy], [0.9, 0.84, 0.78])
}

async function coz(dosya: Blob) {
  try {
    return await createImageBitmap(dosya)
  } catch {
    throw new Error('Bu fotoğraf açılamadı. JPG, PNG ya da WebP olarak dene.')
  }
}

export function yerlesim(g: number, y: number, k: Kirpma) {
  const olcek = Math.max(4 / g, 3 / y) * k.yakinlik
  return { sol: 2 + k.x - (g * olcek) / 2, ust: 1.5 + k.y - (y * olcek) / 2, en: g * olcek, boy: y * olcek }
}

/**
 * `zemin`: saydam yerlerin ve boşlukların rengi; verilmezse siyah.
 * Büyük ve küçük boyu üretir. Görsel yeniden çizildiği için konum dahil bütün gizli bilgiler (EXIF) düşer.
 */
export async function fotoIsle(dosya: Blob, kirpma?: Kirpma, zemin?: string): Promise<IslenmisFoto> {
  const bilgi = await exifr.parse(dosya, ['DateTimeOriginal']).catch(() => undefined)
  // Fotoğraftaki saat çekildiği yerin saatidir; başka dilime çevrilmez.
  const d = bilgi?.DateTimeOriginal
  const cekim = d instanceof Date && !isNaN(+d) ? { yil: d.getFullYear(), ay: d.getMonth() + 1, gun: d.getDate() } : undefined
  const resim = await coz(dosya)
  let b
  if (kirpma) {
    const k = yerlesim(resim.width, resim.height, kirpma)
    const en = Math.min(BUYUK, Math.max(400, (4 / k.en) * resim.width))
    b = tuval(en, en * 0.75, zemin)
    const o = en / 4
    b.c.drawImage(resim, k.sol * o, k.ust * o, k.en * o, k.boy * o)
  } else {
    const o = Math.min(1, BUYUK / Math.max(resim.width, resim.height))
    b = tuval(resim.width * o, resim.height * o, zemin)
    b.c.drawImage(resim, 0, 0, b.t.width, b.t.height)
  }
  resim.close()
  const o = Math.min(1, KUCUK / Math.max(b.t.width, b.t.height))
  const k = tuval(b.t.width * o, b.t.height * o)
  k.c.drawImage(b.t, 0, 0, k.t.width, k.t.height)
  const buyuk = await sigdir(b.t, EN_FAZLA.buyuk, [0.93, 0.88, 0.83, 0.78])
  const kucuk = await sigdir(k.t, EN_FAZLA.kucuk, [0.85, 0.78, 0.7])
  return { buyuk: buyuk.blob, kucuk: kucuk.blob, genislik: buyuk.genislik, yukseklik: buyuk.yukseklik, cekim }
}
