import { strFromU8, strToU8, unzipSync, Zip, ZipPassThrough } from 'fflate'
import { simdiIso } from '../alan/saat'
import { TABLOLAR, type Veri } from '../alan/tipler'
import type { Depo, FotoBoyu } from './depo'

const BICIM = 'akvaryumum-yedek'
const SURUM = 1

/** Kayıtlar ve bütün fotoğraflar tek bir zip dosyasında. */
export async function yedekOlustur(depo: Depo, veri: Veri): Promise<Blob> {
  const parcalar: BlobPart[] = []
  const zip = new Zip((hata, parca) => {
    if (hata) throw hata
    parcalar.push(parca as Uint8Array<ArrayBuffer>)
  })
  const ekle = (ad: string, icerik: Uint8Array) => {
    const d = new ZipPassThrough(ad)
    zip.add(d)
    d.push(icerik, true)
  }
  ekle('veri.json', strToU8(JSON.stringify({ bicim: BICIM, surum: SURUM, tarih: simdiIso(), veri })))
  for (const f of veri.fotolar)
    for (const boy of ['buyuk', 'kucuk'] as const) {
      const b = await depo.fotoOku(f.id, boy)
      if (b) ekle(`fotolar/${f.id}-${boy}.jpg`, new Uint8Array(await b.arrayBuffer()))
    }
  zip.end()
  return new Blob(parcalar, { type: 'application/zip' })
}

export interface CozulmusYedek {
  veri: Veri
  tarih: string
  foto(id: string, boy: 'buyuk' | 'kucuk'): Blob | undefined
}

export async function yedekCoz(dosya: Blob): Promise<CozulmusYedek> {
  const ham = new Uint8Array(await dosya.arrayBuffer())
  const tek = (ad: string) => unzipSync(ham, { filter: (f) => f.name === ad })[ad]
  let icerik
  try {
    icerik = JSON.parse(strFromU8(tek('veri.json')))
  } catch {
    throw new Error('Bu dosya okunamadı. Akvaryum yedeği olduğundan emin ol.')
  }
  if (icerik.bicim !== BICIM || !TABLOLAR.every((t) => Array.isArray(icerik.veri?.[t]) || (t === 'yerler' && icerik.veri && !icerik.veri.yerler)))
    throw new Error('Bu dosya bir akvaryum yedeği değil.')
  if (icerik.surum > SURUM) throw new Error('Bu yedek sitenin daha yeni bir sürümünden alınmış.')
  return {
    // Yerler sonradan eklendi; önceki yedeklerde yoktur.
    veri: { ...icerik.veri, yerler: icerik.veri.yerler ?? [] },
    tarih: icerik.tarih,
    foto(id, boy) {
      const b = tek(`fotolar/${id}-${boy}.jpg`)
      return b && new Blob([b as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' })
    },
  }
}

interface YuklemeAyari {
  /** Sınırdan büyük fotoğrafları küçültür. */
  kucult?(dosya: Blob, boy: FotoBoyu): Promise<{ blob: Blob; genislik: number; yukseklik: number }>
  sinir?: Record<FotoBoyu, number>
  ilerleme?(biten: number, toplam: number): void
}

/**
 * Önce fotoğraflar yazılır; bir sorun çıkarsa şimdiki kayıtlar olduğu gibi kalır.
 * Yarıda kalan yükleme tekrarlanınca önceden yüklenmiş fotoğraflar atlanır.
 */
export async function yedekYukle(depo: Depo, yedek: CozulmusYedek, { kucult, sinir, ilerleme }: YuklemeAyari = {}) {
  const fotolar = yedek.veri.fotolar
  if (fotolar.some((f) => !yedek.foto(f.id, 'buyuk') || !yedek.foto(f.id, 'kucuk')))
    throw new Error('Yedekteki bazı fotoğraflar eksik. Hiçbir kaydın değiştirilmedi.')
  const yuklu = new Set((await depo.oku()).fotolar.map((f) => f.id))
  for (const [n, f] of fotolar.entries()) {
    ilerleme?.(n, fotolar.length)
    if (yuklu.has(f.id)) continue
    let bilgi = f
    const hazirla = async (boy: FotoBoyu) => {
      const b = yedek.foto(f.id, boy)!
      if (!kucult || !sinir || b.size <= sinir[boy]) return b
      const k = await kucult(b, boy)
      if (boy === 'buyuk') bilgi = { ...f, genislik: k.genislik, yukseklik: k.yukseklik }
      return k.blob
    }
    const buyuk = await hazirla('buyuk')
    await depo.fotoKoy(bilgi, buyuk, await hazirla('kucuk'))
  }
  ilerleme?.(fotolar.length, fotolar.length)
  await depo.hepsiniDegistir(yedek.veri)
}
