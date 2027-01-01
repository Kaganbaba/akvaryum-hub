import { Baby, Droplets, Feather, Fish, HeartPulse, Leaf, Mountain, NotebookPen, Paintbrush, Plug, type LucideIcon } from 'lucide-react'
import { dosyaAdi, kartAdi } from '../alan/kurallar'
import { tarihYaz } from '../alan/tarih'
import { GUNLUK_TURU, type GunlukKaydi, type GunlukTuru } from '../alan/tipler'
import { useOturum } from '../giris/Oturum'
import { useVeri } from '../veri/Baglam'
import { useBuyut } from './Buyutme'
import { DuzenleSil, KartBagi } from './CanliKarti'
import { Foto } from './Foto'
import { Sure } from './Sure'

export const GUNLUK_SIMGE: Record<GunlukTuru, { Simge: LucideIcon; renk: string }> = {
  su: { Simge: Droplets, renk: 'light-dark(#0b5f9e, #7cc4f5)' },
  temizlik: { Simge: Paintbrush, renk: 'light-dark(#0b6b62, #57d3c3)' },
  olum: { Simge: Feather, renk: 'light-dark(#565d66, #b9c1ca)' },
  yeni: { Simge: Fish, renk: 'light-dark(#a3420f, #ff9f73)' },
  yavru: { Simge: Baby, renk: 'light-dark(#a02a68, #f59ac6)' },
  dekor: { Simge: Mountain, renk: 'light-dark(#7a5418, #d9b27a)' },
  ekipman: { Simge: Plug, renk: 'light-dark(#5a4ba6, #b8aef5)' },
  bitki: { Simge: Leaf, renk: 'light-dark(#2d6e2f, #7fd58a)' },
  saglik: { Simge: HeartPulse, renk: 'light-dark(#8a6100, #f2c14e)' },
  not: { Simge: NotebookPen, renk: 'light-dark(#3c5068, #a8bdd3)' },
}

export function GunlukSatiri({ kayit, kisa }: { kayit: GunlukKaydi; kisa?: boolean }) {
  const { v } = useVeri()
  const { admin } = useOturum()
  const buyut = useBuyut()
  const { Simge, renk } = GUNLUK_SIMGE[kayit.tur]
  const ad = GUNLUK_TURU[kayit.tur]
  const kartlar = v.kartlar.filter((k) => kayit.kartIds?.includes(k.id))
  return (
    <li className="grid grid-cols-[2.75rem_1fr] gap-4 border-t border-cizgi py-5">
      <span className="grid size-11 place-items-center rounded-xl" style={{ color: renk, background: `color-mix(in srgb, ${renk} 15%, transparent)` }}>
        <Simge size={21} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-metin! text-lg font-semibold! tracking-normal!">{ad}{kayit.litre !== undefined && `, ${kayit.litre} litre`}</h3>
            <p className="text-yazi2"><Sure tarih={kayit.tarih} /></p>
          </div>
          {admin && !kisa && <span className="-mt-1.5 flex shrink-0"><DuzenleSil tablo="gunluk" kayit={kayit} ad={ad} /></span>}
        </div>
        {kayit.metin && <p className={`mt-1 max-w-prose whitespace-pre-line ${kisa ? 'line-clamp-2' : ''}`}>{kayit.metin}</p>}
        {!kisa && kartlar.length > 0 && (
          <p className="mt-1 flex flex-wrap gap-x-5">
            {kartlar.map((k) => <KartBagi key={k.id} id={k.id} className="flex min-h-11 min-w-11 items-center font-semibold text-vurgu underline decoration-vurgu/40 underline-offset-4 hover:decoration-vurgu">{kartAdi(k, v.turler)}</KartBagi>)}
          </p>
        )}
        {!kisa && !!kayit.fotolar?.length && (
          <ul className="mt-3 flex flex-wrap gap-3">
            {kayit.fotolar.map((f, n) => (
              <li key={f.fotoId}>
                <button
                  type="button"
                  className="kucuk-foto w-32"
                  aria-label={`${n + 1}. fotoğrafı büyüt`}
                  onClick={() => buyut(kayit.fotolar!.map((x, s) => ({ fotoId: x.fotoId, alt: `${ad}, ${tarihYaz(kayit.tarih)}`, dosya: dosyaAdi(ad, x.tarih ?? kayit.tarih, kayit.fotolar!.length > 1 ? String(s + 1) : ''), yapayZeka: x.yapayZeka })), n)}
                >
                  <Foto id={f.fotoId} alt="" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}

export const sonGunluk = (l: GunlukKaydi[], anahtar: (g: GunlukKaydi) => string) =>
  [...l].sort((a, b) => anahtar(b).localeCompare(anahtar(a)) || b.olusturma.localeCompare(a.olusturma))
