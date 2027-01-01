import { useEffect, useState } from 'react'
import { SITE } from '../ayarlar/site'
import { EL_YAZISI } from '../varlik/elYazisi'

const YAZILDI = 'akvaryum.yazildi'
const { kutu, kalem, harfler, metin } = EL_YAZISI
const SURE = harfler.at(-1)!.bas + harfler.at(-1)!.sure

/** Sitenin adı, dolma kalemle yazılmış gibi. `yazilsin` ile oturumda bir kez soldan sağa yazılır. */
export function ElYazisi({ yazilsin, className = '' }: { yazilsin?: boolean; className?: string }) {
  const [yaziliyor, setYaziliyor] = useState(() => !!yazilsin && !sessionStorage.getItem(YAZILDI) && !matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (!yaziliyor) return
    sessionStorage.setItem(YAZILDI, '1')
    const z = setTimeout(() => setYaziliyor(false), SURE * 1000 + 250)
    return () => clearTimeout(z)
  }, [yaziliyor])

  // Hatlar yalnızca bu ad için çizildi; ad değişirse düz yazıyla görünür.
  if (SITE.ad !== metin) return <span className={className}>{SITE.ad}</span>
  return (
    <svg viewBox={kutu} role="img" aria-label={SITE.ad} className={`el-yazisi ${className}`} data-yaziliyor={yaziliyor || undefined}>
      {harfler.map((h, n) => (
        <g key={n} transform={`translate(${h.x} 0)`}>
          {yaziliyor && (
            <mask id={`kalem-${n}`} maskUnits="userSpaceOnUse" x="-200" y="-700" width="900" height="1100">
              <path className="kalem-izi" d={h.iz} pathLength={1} strokeWidth={kalem} style={{ animationDelay: `${h.bas}s`, animationDuration: `${h.sure}s` }} />
            </mask>
          )}
          <path d={h.d} mask={yaziliyor ? `url(#kalem-${n})` : undefined} />
        </g>
      ))}
    </svg>
  )
}
