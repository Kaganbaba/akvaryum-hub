import { useLayoutEffect, useRef, type ReactNode } from 'react'

/** Kaydırdıkça sakince beliren bölüm. Sayfa açılırken zaten görünen bölümler beklemez. */
export function Belir({ className = '', children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const e = ref.current!
    const goster = () => (e.dataset.belir = 'tamam')
    if (e.getBoundingClientRect().top < innerHeight * 0.9) {
      goster()
      return
    }
    e.dataset.belir = 'bekliyor'
    const izleyen = new IntersectionObserver(
      ([k]) => {
        if (!k.isIntersecting) return
        goster()
        izleyen.disconnect()
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    izleyen.observe(e)
    return () => izleyen.disconnect()
  }, [])
  return (
    <section ref={ref} className={className}>
      {children}
    </section>
  )
}
