import { TABLOLAR, baslangicTurleri, type Degisiklik, type FotoBilgisi, type Kayit, type TabloAdi, type Veri } from '../../src/alan/tipler'
import type { Depo, FotoBoyu } from '../../src/veri/depo'

/** Testlerde Firestore'un yerine geçer: aynı arayüz, yalnızca test tarayıcısında duran sahte veri. */
const SURUM = 1
const DOSYALAR = 'fotoDosyalari'

function yukselt(db: IDBDatabase, islem: IDBTransaction, eski: number) {
  if (eski < 1) {
    for (const t of TABLOLAR) db.createObjectStore(t, { keyPath: 'id' })
    db.createObjectStore(DOSYALAR)
    for (const t of baslangicTurleri()) islem.objectStore('turler').put(t)
  }
}

const sonuc = <T>(i: IDBRequest<T>) =>
  new Promise<T>((t, r) => {
    i.onsuccess = () => t(i.result)
    i.onerror = () => r(i.error)
  })
const bitti = (i: IDBTransaction) =>
  new Promise<void>((t, r) => {
    i.oncomplete = () => t()
    i.onerror = i.onabort = () => r(i.error ?? new Error('Kayıt tamamlanamadı'))
  })

// Bazı tarayıcılar Blob saklarken sorun çıkarır; ham veri olarak tutulur.
interface Dosya {
  tip: string
  veri: ArrayBuffer
}

export class YerelDepo implements Depo {
  private baglanti?: Promise<IDBDatabase>
  private kanal: BroadcastChannel

  constructor(private ad = 'sahte') {
    this.kanal = new BroadcastChannel(`${ad}-degisti`)
  }

  private db() {
    this.baglanti ??= new Promise<IDBDatabase>((tamam, red) => {
      const istek = indexedDB.open(this.ad, SURUM)
      istek.onupgradeneeded = (e) => yukselt(istek.result, istek.transaction!, e.oldVersion)
      istek.onsuccess = () => {
        istek.result.onversionchange = () => istek.result.close()
        tamam(istek.result)
      }
      istek.onerror = () => red(istek.error)
      istek.onblocked = () => red(new Error('Site başka bir sekmede eski sürümle açık. O sekmeyi kapatıp yeniden dene.'))
    }).catch((h) => {
      this.baglanti = undefined
      throw h
    })
    return this.baglanti
  }

  async oku() {
    const islem = (await this.db()).transaction(TABLOLAR)
    const listeler = await Promise.all(TABLOLAR.map((t) => sonuc(islem.objectStore(t).getAll())))
    return Object.fromEntries(TABLOLAR.map((t, i) => [t, listeler[i]])) as unknown as Veri
  }

  async uygula(degisiklikler: Degisiklik[]) {
    if (!degisiklikler.length) return
    const islem = (await this.db()).transaction([...new Set(degisiklikler.map((d) => d.tablo))], 'readwrite')
    const son = bitti(islem)
    for (const d of degisiklikler) {
      if ('sil' in d) islem.objectStore(d.tablo).delete(d.sil)
      else islem.objectStore(d.tablo).put(d.koy)
    }
    await son
    this.kanal.postMessage(1)
  }

  async hepsiniDegistir(veri: Veri) {
    const db = await this.db()
    const islem = db.transaction([...TABLOLAR, DOSYALAR], 'readwrite')
    const son = bitti(islem)
    for (const t of TABLOLAR as TabloAdi[]) {
      const depo = islem.objectStore(t)
      depo.clear()
      for (const k of veri[t] as Kayit[]) depo.put(k)
    }
    const kalan = new Set(veri.fotolar.map((f) => f.id))
    const dosyalar = islem.objectStore(DOSYALAR)
    const anahtarlar = dosyalar.getAllKeys()
    anahtarlar.onsuccess = () => {
      for (const a of anahtarlar.result as string[]) if (!kalan.has(a.split('/')[0])) dosyalar.delete(a)
    }
    await son
    this.kanal.postMessage(1)
  }

  async fotoKoy(bilgi: FotoBilgisi, buyuk: Blob, kucuk: Blob) {
    const [b, k] = await Promise.all([buyuk.arrayBuffer(), kucuk.arrayBuffer()])
    const islem = (await this.db()).transaction(['fotolar', DOSYALAR], 'readwrite')
    const son = bitti(islem)
    islem.objectStore('fotolar').put(bilgi)
    islem.objectStore(DOSYALAR).put({ tip: buyuk.type, veri: b } satisfies Dosya, `${bilgi.id}/buyuk`)
    islem.objectStore(DOSYALAR).put({ tip: kucuk.type, veri: k } satisfies Dosya, `${bilgi.id}/kucuk`)
    await son
    this.kanal.postMessage(1)
  }

  async fotoSil(id: string) {
    const islem = (await this.db()).transaction(['fotolar', DOSYALAR], 'readwrite')
    const son = bitti(islem)
    islem.objectStore('fotolar').delete(id)
    islem.objectStore(DOSYALAR).delete(`${id}/buyuk`)
    islem.objectStore(DOSYALAR).delete(`${id}/kucuk`)
    await son
  }

  async fotoOku(id: string, boy: FotoBoyu) {
    const islem = (await this.db()).transaction(DOSYALAR)
    const d = (await sonuc(islem.objectStore(DOSYALAR).get(`${id}/${boy}`))) as Dosya | undefined
    return d && new Blob([d.veri], { type: d.tip })
  }

  degisince(haber: () => void) {
    this.kanal.addEventListener('message', haber)
    return () => this.kanal.removeEventListener('message', haber)
  }

  async kapat() {
    this.kanal.close()
    ;(await this.db()).close()
  }
}
