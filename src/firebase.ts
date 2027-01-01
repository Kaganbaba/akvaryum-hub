import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { FIREBASE } from './ayarlar/firebase'

const uygulama = initializeApp(FIREBASE)
export const kimlik = getAuth(uygulama)
kimlik.languageCode = 'tr'
export const vt = getFirestore(uygulama)

const HATALAR: Record<string, string> = {
  'resource-exhausted': 'Bugünkü ücretsiz kullanım sınırı doldu. Sınır her gün öğlene doğru yenilenir, o zaman yeniden dene.',
  'permission-denied': 'Bu işlem için yetkin yok.',
  unavailable: 'Bağlantı kurulamadı. İnternetini denetleyip yeniden dene.',
  'deadline-exceeded': 'Bağlantı çok yavaş. Yeniden dene.',
}

export const hataMetni = (h: unknown): string | undefined => HATALAR[(h as { code?: string }).code ?? '']

/** Firestore hatasını anlaşılır bir cümleye çevirir. */
export async function cevir<T>(is: Promise<T>): Promise<T> {
  try {
    return await is
  } catch (h) {
    const metin = hataMetni(h)
    throw metin ? new Error(metin, { cause: h }) : h
  }
}
