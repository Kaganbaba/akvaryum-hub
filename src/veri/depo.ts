import type { Degisiklik, FotoBilgisi, Veri } from '../alan/tipler'

export type FotoBoyu = 'buyuk' | 'kucuk'

/**
 * Sitenin veriye eriştiği tek arayüz. Site Firestore sürümünü (firebase/), testler tarayıcıda
 * duran sahte sürümü kullanır. Kurallar burada değil islemler.ts'tedir.
 */
export interface Depo {
  oku(): Promise<Veri>
  /** Değişikliklerin ya hepsi yazılır ya hiçbiri. */
  uygula(degisiklikler: Degisiklik[]): Promise<void>
  /** Geri yükleme: bütün kayıtları değiştirir. Fotoğraflar önceden fotoKoy ile yazılmış olmalıdır. */
  hepsiniDegistir(veri: Veri): Promise<void>
  fotoKoy(bilgi: FotoBilgisi, buyuk: Blob, kucuk: Blob): Promise<void>
  fotoSil(id: string): Promise<void>
  fotoOku(id: string, boy: FotoBoyu): Promise<Blob | undefined>
  /** Veri başka bir sekmede ya da cihazda değişince haber verir. */
  degisince(haber: () => void): () => void
}
