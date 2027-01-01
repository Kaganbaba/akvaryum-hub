import { X } from 'lucide-react'
import { useLayoutEffect, useRef, type ReactNode } from 'react'

/** Onay ve kısa formlar için küçük pencere. */
export function Pencere({ baslik, kapat, genis, children }: { baslik: string; kapat: () => void; genis?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const d = ref.current!
    d.showModal()
    d.focus()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-label={baslik}
      className={`kucuk-pencere ${genis ? 'genis' : ''}`}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        kapat()
      }}
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 className="pt-1.5 text-2xl">{baslik}</h2>
        <button type="button" className="simge-dugme -mt-1 -mr-2 shrink-0" aria-label="Kapat" onClick={kapat}><X size={20} /></button>
      </div>
      {children}
    </dialog>
  )
}
