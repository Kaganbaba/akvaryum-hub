import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { temaGecisi } from './gecis'

export type TemaSecimi = 'koyu' | 'acik' | 'cihaz'

const ANAHTAR = 'akvaryum.tema'
const acikMi = matchMedia('(prefers-color-scheme: light)')
const dinleyenler = new Set<() => void>()

function oku(): TemaSecimi {
  try {
    const t = localStorage.getItem(ANAHTAR)
    return t === 'koyu' || t === 'acik' ? t : 'cihaz'
  } catch {
    return 'cihaz'
  }
}

let secim = oku()
let acik = false

function uygula() {
  const tema = secim === 'cihaz' ? (acikMi.matches ? 'acik' : 'koyu') : secim
  acik = tema === 'acik'
  document.documentElement.dataset.tema = tema
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', tema === 'acik' ? '#f3f1ec' : '#07090c')
}

const haberVer = () => dinleyenler.forEach((d) => d())
acikMi.addEventListener('change', () => {
  uygula()
  haberVer()
})
uygula()

export function temaSec(yeni: TemaSecimi) {
  secim = yeni
  try {
    localStorage.setItem(ANAHTAR, yeni)
  } catch {
    // Depolama kapalıysa tema yalnızca bu oturumda geçerli olur.
  }
  // Kartların açık ve koyu görünümü de aynı geçişte değişsin.
  temaGecisi(() => {
    uygula()
    flushSync(haberVer)
  })
  haberVer()
}

const dinle = (d: () => void) => {
  dinleyenler.add(d)
  return () => dinleyenler.delete(d)
}
/** Ayarlar'daki seçim. */
export const useTema = () => useSyncExternalStore(dinle, () => secim)
/** Ekranda şu an açık tema mı var? */
export const useAcikTema = () => useSyncExternalStore(dinle, () => acik)
