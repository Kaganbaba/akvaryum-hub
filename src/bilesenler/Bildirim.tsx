import { CircleAlert, CircleCheck, X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

interface Mesaj {
  metin: string
  hata?: boolean
  eylem?: { ad: string; yap: () => void }
}
type Calistir = (is: () => Promise<unknown>, tamam?: string, eylem?: Mesaj['eylem']) => Promise<boolean>

const Baglam = createContext<Calistir>(null!)
/** İşi yapar, sonucu kısa bir bildirimle söyler. Hata olursa false döner. */
export const useCalistir = () => useContext(Baglam)

export function BildirimSaglayici({ children }: { children: ReactNode }) {
  const [mesaj, setMesaj] = useState<Mesaj | null>(null)
  const kutu = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!mesaj) return
    const k = kutu.current!
    if (k.matches(':popover-open')) k.hidePopover()
    k.showPopover() // Açık pencerelerin üstünde görünsün.
    const z = setTimeout(() => setMesaj(null), mesaj.hata ? 9000 : mesaj.eylem ? 8000 : 3500)
    return () => clearTimeout(z)
  }, [mesaj])
  useEffect(() => {
    if (!mesaj && kutu.current?.matches(':popover-open')) kutu.current.hidePopover()
  }, [mesaj])

  const calistir = useCallback<Calistir>(async (is, tamam, eylem) => {
    try {
      await is()
      if (tamam) setMesaj({ metin: tamam, eylem })
      return true
    } catch (h) {
      console.warn(h)
      const dolu = h instanceof DOMException && h.name === 'QuotaExceededError'
      setMesaj({ hata: true, metin: dolu ? 'Cihazda yer kalmadı. Kaydedilmedi.' : h instanceof Error && h.message ? h.message : 'Bir sorun oldu. Kaydedilmedi.' })
      return false
    }
  }, [])

  return (
    <Baglam value={calistir}>
      {children}
      <div ref={kutu} popover="manual" role={mesaj?.hata ? 'alert' : 'status'} className="bildirim">
        {mesaj && (
          <>
            {mesaj.hata ? <CircleAlert size={20} className="shrink-0 text-tehlike" /> : <CircleCheck size={20} className="shrink-0 text-vurgu" />}
            <span className="flex-1 py-2">{mesaj.metin}</span>
            {mesaj.eylem && (
              <button type="button" className="min-h-11 px-2 font-semibold text-vurgu" onClick={() => { mesaj.eylem!.yap(); setMesaj(null) }}>
                {mesaj.eylem.ad}
              </button>
            )}
            <button type="button" className="simge-dugme" aria-label="Bildirimi kapat" onClick={() => setMesaj(null)}><X size={18} /></button>
          </>
        )}
      </div>
    </Baglam>
  )
}
