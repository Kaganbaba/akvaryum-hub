import type { Kayit, TabloAdi } from '../alan/tipler'
import type { FotoBoyu } from './depo'

export interface TabloKopyasi {
  surum: number
  liste: Kayit[]
}

/**
 * İndirilenlerin bu cihazdaki kopyası: aynı şey ikinci kez okunmaz, günlük sınır korunur.
 * Çalışmazsa (gizli pencere, dolu disk) site yine açılır, yalnızca daha çok okur.
 */
export class Onbellek {
  private baglanti?: Promise<IDBDatabase>
  /** Temizlikten önce başlamış yavaş bir indirme, temizlikten sonra geri yazamasın. */
  nesil = 0

  constructor(private ad = 'akvaryum-onbellek') {}

  private async islem<T>(tur: IDBTransactionMode, yap: (d: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
    try {
      this.baglanti ??= new Promise((tamam, red) => {
        const i = indexedDB.open(this.ad, 1)
        i.onupgradeneeded = () => i.result.createObjectStore('kopya')
        i.onsuccess = () => tamam(i.result)
        i.onerror = () => red(i.error)
      })
      const depo = (await this.baglanti).transaction('kopya', tur).objectStore('kopya')
      return await new Promise<T>((tamam, red) => {
        const i = yap(depo)
        depo.transaction.oncomplete = () => tamam(i.result)
        depo.transaction.onerror = depo.transaction.onabort = () => red(depo.transaction.error)
      })
    } catch (h) {
      console.warn('Önbellek kullanılamadı', h)
      return undefined
    }
  }

  tabloOku = (t: TabloAdi) => this.islem<TabloKopyasi | undefined>('readonly', (d) => d.get(`tablo/${t}`))
  async tabloKoy(t: TabloAdi, kopya: TabloKopyasi, nesil = this.nesil) {
    if (nesil === this.nesil) await this.islem('readwrite', (d) => d.put(kopya, `tablo/${t}`))
  }

  async fotoOku(id: string, boy: FotoBoyu) {
    const b = await this.islem<ArrayBuffer | undefined>('readonly', (d) => d.get(`foto/${id}/${boy}`))
    return b && new Blob([b], { type: 'image/jpeg' })
  }
  async fotoKoy(id: string, boy: FotoBoyu, dosya: Blob, nesil = this.nesil) {
    const b = await dosya.arrayBuffer()
    if (nesil === this.nesil) await this.islem('readwrite', (d) => d.put(b, `foto/${id}/${boy}`))
  }

  /** Artık var olmayan fotoğrafların kopyalarını siler. */
  async ayikla(kalan: Set<string>) {
    const hepsi = (await this.islem('readonly', (d) => d.getAllKeys(IDBKeyRange.bound('foto/', 'foto/\uffff')))) as string[] | undefined
    for (const a of hepsi ?? []) if (!kalan.has(a.split('/')[1])) await this.islem('readwrite', (d) => d.delete(a))
  }

  async temizle() {
    this.nesil++
    await this.islem('readwrite', (d) => d.clear())
  }
}
