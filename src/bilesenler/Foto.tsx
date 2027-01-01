import { useEffect, useRef, useState } from 'react'
import type { FotoBoyu } from '../veri/depo'
import { useFotoAdresi } from '../veri/Baglam'
import { Siluet } from './Siluet'

/**
 * Saklanan fotoğrafı gösterir. Yer 4:3 kutuyla ayrıldığı için sayfa zıplamaz.
 * Önizlemeler ancak ekrana yaklaşınca indirilir.
 */
export function Foto({ id, boy = 'kucuk', alt, className }: { id: string | undefined; boy?: FotoBoyu; alt: string; className?: string }) {
  const [yakin, setYakin] = useState(boy === 'buyuk')
  const yer = useRef<HTMLSpanElement>(null)
  const { adres, yok } = useFotoAdresi(id, boy, !yakin)
  useEffect(() => {
    if (yakin || !yer.current) return
    const g = new IntersectionObserver((l) => l.some((x) => x.isIntersecting) && setYakin(true), { rootMargin: '400px' })
    g.observe(yer.current)
    return () => g.disconnect()
  }, [yakin, id])
  if (!id || yok) return <Siluet etiket={id ? 'Fotoğraf bulunamadı' : 'Fotoğraf eklenmemiş'} />
  if (!adres) return <span ref={yer} className={`block h-full w-full ${className ?? ''}`} role="img" aria-label={alt} />
  return <img src={adres} alt={alt} className={className} decoding="sync" draggable={false} />
}
