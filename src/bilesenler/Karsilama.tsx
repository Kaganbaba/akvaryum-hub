import { ArrowRight, Megaphone, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router'
import { kacirilanlar, okunmamislar } from '../alan/okunma'
import { isodan, tarihYaz } from '../alan/tarih'
import type { Duyuru } from '../alan/tipler'
import { GUNCELLEMELER, type Guncelleme } from '../ayarlar/guncellemeler'
import { useOturum } from '../giris/Oturum'
import { oynat } from '../tasarim/gecis'
import { useVeri } from '../veri/Baglam'
import { Foto } from './Foto'
import { kartAc } from './gecis'
import { GuncellemeMaddeleri, SurumEtiketi } from './Guncelleme'
import { Sure } from './Sure'

/** Karşılama penceresinin bir adımı: tek duyuru ya da kaçırılan bütün güncellemeler. */
export type Adim = { duyuru: Pick<Duyuru, 'baslik' | 'metin' | 'kapak' | 'kartId'> & Partial<Duyuru> } | { guncellemeler: Guncelleme[] }

const YENI_GIRIS = 30 * 6e4

/** Siteye girince son girişten beri gelenleri bir kez gösterir. `beklet`: açık bir kartın ya da formun üstüne çıkmaz. */
export function Karsilama({ beklet }: { beklet: boolean }) {
  const { v } = useVeri()
  const { kullanici, okundu } = useOturum()
  const git = useNavigate()
  const hazirla = (): Adim[] => {
    const duyurular = okunmamislar(v.duyurular, kullanici).filter((d) => d.giristeGoster).sort((a, b) => b.olusturma.localeCompare(a.olusturma))
    const guncellemeler = kacirilanlar(GUNCELLEMELER, kullanici)
    return [...duyurular.map((duyuru) => ({ duyuru })), ...(guncellemeler.length ? [{ guncellemeler }] : [])]
  }
  const [adimlar, setAdimlar] = useState(hazirla)
  const guncel = useRef(hazirla)
  guncel.current = hazirla

  // Telefonda sekme günlerce açık kalabilir; uzun aradan sonra dönmek de giriş sayılır.
  useEffect(() => {
    let gizlendi = 0
    let z = 0
    const degisti = () => {
      clearTimeout(z)
      if (document.visibilityState === 'hidden') gizlendi = Date.now()
      // Yeni duyuruların inmesi için kısa bir süre beklenir.
      else if (gizlendi && Date.now() - gizlendi > YENI_GIRIS) z = window.setTimeout(() => setAdimlar((x) => (x.length ? x : guncel.current())), 2500)
    }
    document.addEventListener('visibilitychange', degisti)
    return () => {
      clearTimeout(z)
      document.removeEventListener('visibilitychange', degisti)
    }
  }, [])

  if (beklet || !adimlar.length) return null
  return (
    <KarsilamaPenceresi
      adimlar={adimlar}
      goruldu={(l) => {
        const surum = l.some((a) => 'guncellemeler' in a) ? GUNCELLEMELER[0].surum : undefined
        okundu(l.flatMap((a) => ('duyuru' in a ? (a.duyuru.id ?? []) : [])), surum)
      }}
      ac={(d, kartli) => (kartli ? kartAc(d.kartId!) : void git('/duyurular', { state: { duyuru: d.id } }))}
      kapat={() => setAdimlar([])}
    />
  )
}

export function KarsilamaPenceresi({ adimlar, goruldu, ac, kapat }: {
  adimlar: Adim[]
  goruldu?: (l: Adim[]) => void
  ac?: (d: Partial<Duyuru>, kartli: boolean) => void
  kapat: () => void
}) {
  const [sira, setSira] = useState(0)
  const pencere = useRef<HTMLDialogElement>(null)
  const icerik = useRef<HTMLDivElement>(null)
  const adim = adimlar[sira]
  const coklu = adimlar.length > 1
  const sonda = sira === adimlar.length - 1
  const baslik = 'duyuru' in adim ? adim.duyuru.baslik : 'Yenilikler'

  useLayoutEffect(() => {
    const d = pencere.current!
    d.showModal()
    d.focus()
    return () => d.close()
  }, [])
  useLayoutEffect(() => {
    if (!sira) return
    icerik.current!.scrollTop = 0
    oynat(icerik.current!.firstElementChild!, [{ opacity: 0 }, { opacity: 1 }], 200)
  }, [sira])

  /** Kapatılan, atlananlarla birlikte bir daha çıkmaz. */
  const bitir = () => {
    goruldu?.(adimlar.slice(sira))
    kapat()
  }
  const ileri = () => {
    if (sonda) return bitir()
    goruldu?.([adim])
    setSira(sira + 1)
  }
  return (
    <dialog
      ref={pencere}
      tabIndex={-1}
      aria-label={baslik}
      className="kucuk-pencere karsilama"
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        bitir()
      }}
    >
      <button type="button" className="ustte-dugme absolute top-3 right-3 z-10 w-11" aria-label="Kapat" onClick={bitir}><X size={20} /></button>
      <div ref={icerik} className="karsilama-ic">
        <div>
          {'duyuru' in adim ? (
            <DuyuruAdimi
              d={adim.duyuru}
              onizleme={!goruldu}
              ac={(kartli) => {
                goruldu?.([adim])
                kapat()
                ac?.(adim.duyuru, kartli)
              }}
            />
          ) : (
            <div className="px-5 pt-5 pb-7 sm:px-8 sm:pt-7">
              <h2 className="pr-12 text-[clamp(1.9rem,6vw,2.6rem)]">Yenilikler</h2>
              {adim.guncellemeler.map((g) => (
                <section key={g.surum} className="mt-6 border-t border-cizgi pt-6">
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1"><SurumEtiketi surum={g.surum} /><span className="text-[0.95rem] text-yazi2">{tarihYaz(isodan(g.an))}</span></p>
                  <h3 className="mt-2 text-2xl">{g.baslik}</h3>
                  <p className="mt-1.5 mb-5 text-yazi2">{g.ozet}</p>
                  <GuncellemeMaddeleri g={g} />
                </section>
              ))}
              {!coklu && <button type="button" className="dugme dugme-ana mt-7" onClick={bitir}>Tamam</button>}
            </div>
          )}
        </div>
      </div>
      {coklu && (
        <div className="flex items-center gap-3 border-t border-cizgi px-5 py-3 sm:px-8">
          {!sonda && <button type="button" className="min-h-11 font-semibold text-vurgu" onClick={bitir}>Tümünü geç</button>}
          <span className="ml-auto text-yazi2">{sira + 1} / {adimlar.length}</span>
          <button type="button" className="dugme dugme-cizgi" onClick={ileri}>{sonda ? 'Bitir' : <>İleri <ArrowRight size={18} /></>}</button>
        </div>
      )}
    </dialog>
  )
}

function DuyuruAdimi({ d, onizleme, ac }: { d: Extract<Adim, { duyuru: unknown }>['duyuru']; onizleme: boolean; ac: (kartli: boolean) => void }) {
  const { v } = useVeri()
  const foto = d.kapak && v.fotolar.find((f) => f.id === d.kapak!.fotoId)
  const kartli = !!d.kartId && (onizleme || [v.kartlar, v.gruplar].some((l) => l.some((k) => k.id === d.kartId)))
  return (
    <>
      {d.kapak ? (
        <div className="karsilama-kapak" style={{ '--oran': foto ? foto.genislik / foto.yukseklik : 4 / 3 } as CSSProperties}><Foto id={d.kapak.fotoId} boy="buyuk" alt="" /></div>
      ) : (
        <div className="karsilama-sade"><span><Megaphone size={30} strokeWidth={1.6} aria-hidden="true" /></span></div>
      )}
      <div className={`px-5 pb-7 sm:px-8 sm:pb-8 ${d.kapak ? 'pt-4' : 'text-center'}`}>
        <p className="text-[0.95rem] text-yazi2">Duyuru{d.olusturma && <> · <Sure an={d.olusturma} sabit /></>}</p>
        <h2 className="mt-1.5 text-[clamp(1.9rem,6vw,2.7rem)]">{d.baslik}</h2>
        {d.metin && <p className="mt-3 text-lg leading-relaxed whitespace-pre-line">{d.metin}</p>}
        <button type="button" className="dugme dugme-ana mt-6" onClick={() => ac(kartli)}>{kartli ? 'Kartı gör' : 'Duyuruyu aç'}</button>
      </div>
    </>
  )
}
