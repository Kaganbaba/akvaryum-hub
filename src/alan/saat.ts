/** Sunucu saatinin cihaz saatinden farkı (ms). Cihazın saati yanlışsa da süreler doğru çıkar. */
let fark = 0
let bakildi = -Infinity
let kayma = 0
let suren: Promise<void> | undefined
const dinleyenler = new Set<() => void>()

/** Sitede "şu an" yalnızca buradan okunur. */
export const simdi = () => Date.now() + fark
export const simdiIso = () => new Date(simdi()).toISOString()

/** Saat düzelince haber verir. */
export function saatDegisince(haber: () => void) {
  dinleyenler.add(haber)
  return () => void dinleyenler.delete(haber)
}

/** Sunucunun yanıtındaki saate göre farkı ayarlar. Yanıt saniyelik olduğu için küçük farklara dokunulmaz. */
export function farkiAyarla(sunucu: number, cihaz = Date.now()) {
  const yeni = Math.abs(sunucu - cihaz) < 2000 ? 0 : sunucu - cihaz
  if (Math.abs(yeni - fark) < 1500 && yeni !== 0) return
  if (yeni === fark) return
  fark = yeni
  dinleyenler.forEach((d) => d())
}

/** Saati sitenin kendi sunucusundan okur; en çok dakikada bir. Ulaşılamazsa cihazın saati kullanılır. */
export function saatiDenetle(hemen = false) {
  if (!hemen && performance.now() - bakildi < 60_000) return suren ?? Promise.resolve()
  return (suren ??= (async () => {
    try {
      const bas = performance.now()
      const y = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(3000) })
      const tarih = Date.parse(y.headers.get('date') ?? '')
      if (!Number.isNaN(tarih)) farkiAyarla(tarih + 500 + (performance.now() - bas) / 2)
    } catch {
      // Bağlantı yoksa bir sonraki denetimde yeniden bakılır.
    }
    bakildi = performance.now()
    kayma = Date.now() - bakildi
    suren = undefined
  })())
}

/** Sekmeye dönülünce ya da cihazın saati değişince yeniden bakar. */
export function saatiIzle() {
  const don = () => void (document.visibilityState === 'visible' && saatiDenetle())
  const bak = () => void (Math.abs(Date.now() - performance.now() - kayma) > 3000 && saatiDenetle(true))
  document.addEventListener('visibilitychange', don)
  const z = setInterval(bak, 15_000)
  return () => {
    document.removeEventListener('visibilitychange', don)
    clearInterval(z)
  }
}
