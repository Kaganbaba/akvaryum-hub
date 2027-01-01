import { useEffect, useRef, useState } from 'react'
import { yerlesim, type Kirpma } from '../veri/fotoIsle'
import { Pencere } from './Pencere'

const sinirla = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))

/** 4:3 kırpma. Uzaklaştırınca fotoğrafın tamamı siyah zemine sığar. */
export function Kirpici({ dosya, acik, tamam, kapat }: { dosya: Blob; acik?: boolean; tamam: (k: Kirpma) => void; kapat: () => void }) {
  const [resim, setResim] = useState<{ adres: string; g: number; y: number }>()
  const [k, setK] = useState<Kirpma>({ yakinlik: 1, x: 0, y: 0 })
  const cerceve = useRef<HTMLDivElement>(null)
  const parmaklar = useRef(new Map<number, { x: number; y: number }>())

  useEffect(() => {
    const adres = URL.createObjectURL(dosya)
    const g = new Image()
    g.onload = () => setResim({ adres, g: g.naturalWidth, y: g.naturalHeight })
    g.src = adres
    return () => void setTimeout(() => URL.revokeObjectURL(adres), 2000)
  }, [dosya])

  const enAz = resim ? Math.min(4 / resim.g, 3 / resim.y) / Math.max(4 / resim.g, 3 / resim.y) : 1
  const ayarla = (f: (k: Kirpma) => Kirpma) =>
    setK((eski) => {
      const n = f(eski)
      const yakinlik = sinirla(n.yakinlik, enAz, 5)
      const o = yerlesim(resim!.g, resim!.y, { yakinlik, x: 0, y: 0 })
      const sx = Math.max(0, (o.en - 4) / 2)
      const sy = Math.max(0, (o.boy - 3) / 2)
      return { yakinlik, x: sinirla(n.x, -sx, sx), y: sinirla(n.y, -sy, sy) }
    })
  const ayarlaRef = useRef(ayarla)
  ayarlaRef.current = ayarla

  useEffect(() => {
    const c = cerceve.current
    if (!c || !resim) return
    const tekerlek = (e: WheelEvent) => {
      e.preventDefault()
      ayarlaRef.current((k) => ({ ...k, yakinlik: k.yakinlik * Math.exp(-e.deltaY / 500) }))
    }
    c.addEventListener('wheel', tekerlek, { passive: false })
    return () => c.removeEventListener('wheel', tekerlek)
  }, [resim])

  const p = resim && yerlesim(resim.g, resim.y, k)
  const birak = (e: React.PointerEvent) => parmaklar.current.delete(e.pointerId)

  return (
    <Pencere baslik="Fotoğrafı kırp" kapat={kapat} genis>
      <div
        ref={cerceve}
        className={`relative mx-auto aspect-[4/3] w-[min(100%,60dvh*4/3)] cursor-grab touch-none overflow-hidden rounded-xl active:cursor-grabbing ${acik ? 'bg-white' : 'bg-black'}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          parmaklar.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
        }}
        onPointerMove={(e) => {
          const m = parmaklar.current
          const once = m.get(e.pointerId)
          if (!once || !resim) return
          const simdi = { x: e.clientX, y: e.clientY }
          const birim = 4 / e.currentTarget.clientWidth
          if (m.size === 2) {
            const diger = [...m].find(([id]) => id !== e.pointerId)![1]
            const oran = Math.hypot(simdi.x - diger.x, simdi.y - diger.y) / Math.hypot(once.x - diger.x, once.y - diger.y)
            ayarla((k) => ({ ...k, yakinlik: k.yakinlik * oran }))
          } else ayarla((k) => ({ ...k, x: k.x + (simdi.x - once.x) * birim, y: k.y + (simdi.y - once.y) * birim }))
          m.set(e.pointerId, simdi)
        }}
        onPointerUp={birak}
        onPointerCancel={birak}
      >
        {p && (
          <img
            src={resim.adres}
            alt="Kırpılan fotoğraf"
            draggable={false}
            className="absolute max-w-none"
            style={{ left: `${p.sol * 25}%`, top: `${(p.ust / 3) * 100}%`, width: `${p.en * 25}%`, height: `${(p.boy / 3) * 100}%` }}
          />
        )}
      </div>
      <label className="mt-4 flex min-h-11 items-center gap-4">
        <span>Yakınlık</span>
        <input type="range" className="surgu" min={enAz} max={4} step={0.01} value={k.yakinlik} disabled={!resim}
          onChange={(e) => ayarla((k) => ({ ...k, yakinlik: +e.target.value }))} />
      </label>
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        {enAz < 0.98 && (
          <button type="button" className="dugme dugme-cizgi mr-auto" onClick={() => ayarla(() => ({ yakinlik: enAz, x: 0, y: 0 }))}>Tamamını sığdır</button>
        )}
        <button type="button" className="dugme dugme-ana" disabled={!resim} onClick={() => tamam(k)}>Kullan</button>
      </div>
    </Pencere>
  )
}
