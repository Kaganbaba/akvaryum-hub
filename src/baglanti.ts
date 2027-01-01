import { FirebaseGiris } from './giris/firebaseGiris'
import type { GirisKatmani } from './giris/katman'
import type { Depo } from './veri/depo'
import { FirebaseDepo } from './veri/firebase/firebaseDepo'

/** Sitenin dış dünyayla tek bağlantısı. Testler bu dosyanın yerine testler/sahte/baglanti.ts'i koyar. */
const firebaseDepo = new FirebaseDepo()
export const depo: Depo = firebaseDepo
/** Oturum kapanınca ya da izin kalkınca cihazdaki kopya da silinir. */
export const giris: GirisKatmani = new FirebaseGiris(() => firebaseDepo.temizle())
