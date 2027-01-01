import { useSyncExternalStore } from 'react'

const ARA = 10 * 6e4
let hazir = false
let bekleyen: ServiceWorker | null = null
const dinleyenler = new Set<() => void>()

const duyur = (b: ServiceWorker | null) => {
  bekleyen = b
  hazir = true
  dinleyenler.forEach((d) => d())
}

/** Sitenin dosyalarını saklar ve yeni sürümü izler. Sayfayı hiçbir zaman kendiliğinden yenilemez. */
export async function surumuIzle() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  // İlk kurulumda eski sürüm yoktur, haber verilecek bir şey de olmaz.
  const eskiVar = !!navigator.serviceWorker.controller
  try {
    const k = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    const bak = (s: ServiceWorker | null) => void (s && navigator.serviceWorker.controller && duyur(s))
    bak(k.waiting)
    k.addEventListener('updatefound', () => {
      const s = k.installing
      s?.addEventListener('statechange', () => s.state === 'installed' && bak(s))
    })
    // Başka bir sekmede yenilendiyse bu sekme de eskimiştir.
    navigator.serviceWorker.addEventListener('controllerchange', () => eskiVar && duyur(null))

    // Yüklü uygulama günlerce açık kalabilir; öne gelince ve arada bir yeni sürüme bakılır.
    let son = Date.now()
    const denetle = () => {
      if (document.visibilityState !== 'visible' || Date.now() - son < ARA) return
      son = Date.now()
      k.update().catch(() => {})
    }
    document.addEventListener('visibilitychange', denetle)
    setInterval(denetle, ARA)
  } catch (h) {
    console.warn('Site dosyaları saklanamadı', h)
  }
}

export const useYeniSurum = () =>
  useSyncExternalStore((d) => {
    dinleyenler.add(d)
    return () => void dinleyenler.delete(d)
  }, () => hazir)

export function surumeGec() {
  if (!bekleyen || bekleyen.state === 'activated') return location.reload()
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true })
  bekleyen.postMessage('gec')
}
