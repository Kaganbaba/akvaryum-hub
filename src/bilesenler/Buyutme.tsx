import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react'
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useOturum } from '../giris/Oturum'
import { useVeri } from '../veri/Baglam'
import { useCalistir } from './Bildirim'
import { Foto } from './Foto'

export interface BuyukFoto {
  fotoId: string
  alt: string
  dosya: string
  yapayZeka?: boolean
}
type Ac = (fotolar: BuyukFoto[], sira?: number) => void
const Baglam = createContext<Ac>(null!)
export const useBuyut = () => useContext(Baglam)

/** Tam ekran fotoğraf. Geçmişe bir adım ekler ki telefonda geri tuşu yalnızca fotoğrafı kapatsın. */
export function BuyutmeSaglayici({ children }: { children: ReactNode }) {
  const [acik, setAcik] = useState<{ fotolar: BuyukFoto[]; sira: number } | null>(null)
  const git = useNavigate()
  const konum = useLocation()
  // Yönlendiricinin durumu bir an geriden gelebilir; tarayıcının geçmiş kaydı her zaman günceldir.
  const buyukMu = () => !!history.state?.usr?.buyuk

  useEffect(() => {
    const degisti = () => !buyukMu() && setAcik(null)
    addEventListener('popstate', degisti)
    return () => removeEventListener('popstate', degisti)
  }, [])

  const ac: Ac = (fotolar, sira = 0) => {
    setAcik({ fotolar, sira })
    git(konum.pathname + konum.search, { state: { ...(konum.state as object), buyuk: true } })
  }
  return (
    <Baglam value={ac}>
      {children}
      {acik && <Buyuk {...acik} kapat={() => (buyukMu() ? git(-1) : setAcik(null))} />}
    </Baglam>
  )
}

function Buyuk({ fotolar, sira: ilk, kapat }: { fotolar: BuyukFoto[]; sira: number; kapat: () => void }) {
  const [sira, setSira] = useState(ilk)
  const { v, depo } = useVeri()
  const { admin } = useOturum()
  const calistir = useCalistir()
  const pencere = useRef<HTMLDialogElement>(null)
  const sahne = useRef<HTMLDivElement>(null)
  const kutu = useRef<HTMLDivElement>(null)
  const g = useRef({ o: 1, x: 0, y: 0 })
  const parmaklar = useRef(new Map<number, { x: number; y: number }>())
  const hareket = useRef({ basX: 0, basY: 0, oynadi: false, bosluk: false, coklu: false })
  const foto = fotolar[sira]
  const indirilebilir = admin || !v.ayarlar[0]?.indirmeKapali

  const uygula = (yumusak = false) => {
    const { o, x, y } = g.current
    const k = kutu.current!
    k.style.transition = yumusak ? 'transform 0.25s ease' : 'none'
    k.style.transform = `translate(${x}px, ${y}px) scale(${o})`
  }
  const sinirla = () => {
    const s = g.current
    s.o = Math.min(6, Math.max(1, s.o))
    const k = kutu.current!
    const mx = (k.clientWidth * (s.o - 1)) / 2
    const my = (k.clientHeight * (s.o - 1)) / 2
    s.x = Math.min(mx, Math.max(-mx, s.x))
    s.y = Math.min(my, Math.max(-my, s.y))
  }
  const yaklas = (oran: number, px: number, py: number, yumusak = false) => {
    const s = g.current
    const r = sahne.current!.getBoundingClientRect()
    const cx = px - r.left - r.width / 2
    const cy = py - r.top - r.height / 2
    const yeni = Math.min(6, Math.max(1, s.o * oran))
    s.x = cx - ((cx - s.x) * yeni) / s.o
    s.y = cy - ((cy - s.y) * yeni) / s.o
    s.o = yeni
    sinirla()
    uygula(yumusak)
  }
  const gec = (yon: number) => {
    if (!fotolar[sira + yon]) return uygula(true)
    setSira(sira + yon)
  }

  useLayoutEffect(() => {
    const d = pencere.current!
    d.showModal()
    d.focus()
    return () => d.close()
  }, [])
  useLayoutEffect(() => {
    g.current = { o: 1, x: 0, y: 0 }
    uygula()
  }, [sira])
  useEffect(() => {
    const s = sahne.current!
    const tekerlek = (e: WheelEvent) => {
      e.preventDefault()
      yaklas(Math.exp(-e.deltaY / 400), e.clientX, e.clientY)
    }
    s.addEventListener('wheel', tekerlek, { passive: false })
    return () => s.removeEventListener('wheel', tekerlek)
  }, [])

  const indir = () =>
    calistir(async () => {
      const b = await depo.fotoOku(foto.fotoId, 'buyuk')
      if (!b) throw new Error('Fotoğraf bulunamadı.')
      const a = document.createElement('a')
      a.href = URL.createObjectURL(b)
      a.download = foto.dosya
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
    })

  const birak = (e: React.PointerEvent) => {
    if (!parmaklar.current.delete(e.pointerId) || parmaklar.current.size) return
    const h = hareket.current
    if (!h.oynadi) {
      if (h.bosluk) kapat()
      return
    }
    const s = g.current
    if (s.o === 1 && !h.coklu && Math.abs(s.x) > 60) {
      const yon = s.x < 0 ? 1 : -1
      s.x = 0
      return gec(yon)
    }
    sinirla()
    uygula(true)
  }

  return (
    <dialog
      ref={pencere}
      tabIndex={-1}
      aria-label={foto.alt}
      className="buyutme"
      data-tema="koyu"
      onCancel={(e) => {
        e.preventDefault()
        kapat()
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') gec(1)
        if (e.key === 'ArrowLeft') gec(-1)
      }}
    >
      <div
        ref={sahne}
        className="absolute inset-0 touch-none overflow-hidden"
        onPointerDown={(e) => {
          if (e.button) return
          const m = parmaklar.current
          if (!m.size) hareket.current = { basX: e.clientX, basY: e.clientY, oynadi: false, bosluk: !(e.target as Element).closest('img'), coklu: false }
          else hareket.current.coklu = hareket.current.oynadi = true
          m.set(e.pointerId, { x: e.clientX, y: e.clientY })
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          const m = parmaklar.current
          const once = m.get(e.pointerId)
          if (!once) return
          const h = hareket.current
          if (!h.oynadi && Math.hypot(e.clientX - h.basX, e.clientY - h.basY) < 6) return
          h.oynadi = true
          const s = g.current
          if (m.size === 2) {
            const diger = [...m].find(([id]) => id !== e.pointerId)![1]
            yaklas(
              Math.hypot(e.clientX - diger.x, e.clientY - diger.y) / Math.max(1, Math.hypot(once.x - diger.x, once.y - diger.y)),
              (e.clientX + diger.x) / 2, (e.clientY + diger.y) / 2,
            )
          } else {
            s.x += e.clientX - once.x
            if (s.o > 1) {
              s.y += e.clientY - once.y
              sinirla()
            }
            uygula()
          }
          m.set(e.pointerId, { x: e.clientX, y: e.clientY })
        }}
        onPointerUp={birak}
        onPointerCancel={birak}
        onDoubleClick={(e) => (e.target as Element).closest('.buyutme-kutu') && yaklas(g.current.o > 1 ? 0.01 : 2.5, e.clientX, e.clientY, true)}
      >
        <div ref={kutu} className="buyutme-kutu">
          <Foto key={foto.fotoId} id={foto.fotoId} boy="buyuk" alt={foto.alt} />
        </div>
      </div>
      <div className="absolute top-3 right-3 flex gap-2">
        {indirilebilir && <button type="button" className="ustte-dugme px-4" onClick={indir}><Download size={20} /> İndir</button>}
        <button type="button" className="ustte-dugme w-11" aria-label="Kapat" onClick={kapat}><X size={22} /></button>
      </div>
      {fotolar.length > 1 && (
        <>
          <button type="button" className="ustte-dugme absolute top-1/2 left-3 w-11 -translate-y-1/2 disabled:invisible" aria-label="Önceki fotoğraf" disabled={!sira} onClick={() => gec(-1)}><ChevronLeft size={24} /></button>
          <button type="button" className="ustte-dugme absolute top-1/2 right-3 w-11 -translate-y-1/2 disabled:invisible" aria-label="Sonraki fotoğraf" disabled={sira === fotolar.length - 1} onClick={() => gec(1)}><ChevronRight size={24} /></button>
          <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-lg bg-black/60 px-3 py-1 text-white" aria-live="polite">{sira + 1} / {fotolar.length}</span>
        </>
      )}
      {foto.yapayZeka && <span className="absolute right-4 bottom-4 rounded-lg bg-black/60 px-2 text-sm text-[#c5cdd4]">Yapay zekayla düzenlendi</span>}
    </dialog>
  )
}
