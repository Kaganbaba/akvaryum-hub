import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'
import { sayimBasligi } from '../alan/sayim'
import { GUNLUK_TURU, type GunlukKaydi } from '../alan/tipler'
import { useOturum } from '../giris/Oturum'
import { useVeri } from '../veri/Baglam'
import { useCalistir } from './Bildirim'
import { GunlukSatiri } from './GunlukSatiri'

type Yon = 'ust' | 'alt'

/** Bir ayın kayıtları. Admin günü belirsiz olanları bilgisayarda sürükler, telefonda düğmeyle taşır. */
export function GunlukListesi({ kayitlar }: { kayitlar: GunlukKaydi[] }) {
  const { v, i } = useVeri()
  const { admin } = useOturum()
  const calistir = useCalistir()
  const [tasinan, setTasinan] = useState<string>()
  const [hedef, setHedef] = useState<{ id: string; yon: Yon }>()
  const suruyor = useRef(false)

  const tasi = async (id: string, h: { id: string; yon: Yon } | undefined) => {
    if (!h || h.id === id || suruyor.current) return
    suruyor.current = true
    await calistir(() => i.gunlukTasi(id, h.id, h.yon))
    suruyor.current = false
  }
  const birak = () => {
    setTasinan(undefined)
    setHedef(undefined)
  }
  const yeri = (e: DragEvent, id: string) => {
    const k = e.currentTarget.getBoundingClientRect()
    return { id, yon: e.clientY < k.top + k.height / 2 ? 'ust' as const : 'alt' as const }
  }

  return (
    <ul className="min-w-0">
      {kayitlar.map((g, n) => {
        const ad = `${g.tur === 'sayim' ? sayimBasligi(g, v.turler) : GUNLUK_TURU[g.tur]}${g.metin ? `, ${g.metin.slice(0, 40)}` : ''}`
        const yukari = kayitlar[n - 1] && { id: kayitlar[n - 1].id, yon: 'ust' as const }
        const asagi = kayitlar[n + 1] && { id: kayitlar[n + 1].id, yon: 'alt' as const }
        return (
          <GunlukSatiri
            key={g.id}
            kayit={g}
            data-tasiniyor={tasinan === g.id || undefined}
            data-birak={tasinan && tasinan !== g.id && hedef?.id === g.id ? hedef.yon : undefined}
            onDragOver={tasinan ? (e) => {
              e.preventDefault()
              const y = yeri(e, g.id)
              if (y.id !== hedef?.id || y.yon !== hedef.yon) setHedef(y)
            } : undefined}
            onDrop={tasinan ? (e) => {
              e.preventDefault()
              void tasi(tasinan, yeri(e, g.id))
              birak()
            } : undefined}
            tasi={admin && !g.tarih.gun && kayitlar.length > 1 && (
              <>
                <button
                  type="button"
                  draggable
                  className="simge-dugme cursor-grab! pointer-coarse:hidden"
                  aria-label={`${ad}: sürükleyerek taşı`}
                  title="Sürükleyerek taşı (klavyede yukarı ve aşağı okları)"
                  onDragStart={(e) => {
                    const satir = e.currentTarget.closest('li')!
                    const k = satir.getBoundingClientRect()
                    e.dataTransfer.effectAllowed = 'move'
                    e.dataTransfer.setData('text/plain', g.id)
                    e.dataTransfer.setDragImage(satir, e.clientX - k.left, e.clientY - k.top)
                    // Satır hemen solarsa sürüklenen görüntüsü de soluk çıkar.
                    setTimeout(() => setTasinan(g.id))
                  }}
                  onDragEnd={birak}
                  onKeyDown={(e) => {
                    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
                    e.preventDefault()
                    void tasi(g.id, e.key === 'ArrowUp' ? yukari : asagi)
                  }}
                ><GripVertical size={18} /></button>
                <button type="button" className="simge-dugme hidden! disabled:opacity-30 pointer-coarse:inline-grid!" aria-label={`${ad}: yukarı taşı`} disabled={!yukari} onClick={() => tasi(g.id, yukari)}><ArrowUp size={18} /></button>
                <button type="button" className="simge-dugme hidden! disabled:opacity-30 pointer-coarse:inline-grid!" aria-label={`${ad}: aşağı taşı`} disabled={!asagi} onClick={() => tasi(g.id, asagi)}><ArrowDown size={18} /></button>
              </>
            )}
          />
        )
      })}
    </ul>
  )
}
