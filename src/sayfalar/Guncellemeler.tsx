import { ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router'
import { bugun, gunBasligi, isodan, tarihYaz } from '../alan/tarih'
import { GUNCELLEMELER } from '../ayarlar/guncellemeler'
import { Belir } from '../bilesenler/Belir'
import { GuncellemeMaddeleri, SurumEtiketi } from '../bilesenler/Guncelleme'
import { useSimdi } from '../bilesenler/Sure'

export function Guncellemeler() {
  const { surum } = useParams()
  const [acik, setAcik] = useState(() => new Set(surum ? [surum] : []))
  const liste = useRef<HTMLDivElement>(null)
  useSimdi() // Gün değişince başlıklar da değişir.
  const gunler = Map.groupBy(GUNCELLEMELER, (g) => gunBasligi(g.an, bugun()))
  const cevir = (s: string) => setAcik((x) => (x.has(s) ? new Set([...x].filter((y) => y !== s)) : new Set([...x, s])))

  // Adresinde sürüm varsa o güncelleme açık gelir.
  useEffect(() => {
    if (!surum) return
    setAcik((x) => new Set([...x, surum]))
    const e = liste.current?.querySelector(`[data-surum="${CSS.escape(surum)}"]`)
    if (e && e.getBoundingClientRect().bottom > innerHeight * 0.8) e.scrollIntoView({ block: 'start' })
  }, [surum])

  return (
    <div ref={liste} className="kap pt-8 sm:pt-14">
      <h1 className="baslik-1 mb-3">Güncellemeler</h1>
      <p className="mb-10 text-lg text-yazi2">Siteye gelen yenilikler ve düzeltmeler.</p>
      {[...gunler].map(([gun, l]) => (
        <Belir key={gun} className="pb-10">
          <h2 className="mb-4 text-2xl">{gun}</h2>
          <ul className="border-b border-cizgi">
            {l.map((g) => {
              const a = acik.has(g.surum)
              const id = `surum-${g.surum.replaceAll('.', '-')}`
              return (
                <li key={g.surum} data-surum={g.surum} className="border-t border-cizgi">
                  <h3 className="font-metin! tracking-normal!">
                    <button type="button" className="group flex w-full items-start gap-4 py-5 text-left" aria-expanded={a} aria-controls={id} onClick={() => cevir(g.surum)}>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <SurumEtiketi surum={g.surum} />
                          <span className="text-[0.95rem] text-yazi2">{tarihYaz(isodan(g.an))}</span>
                        </span>
                        <span className="mt-2 block font-baslik text-2xl leading-tight font-medium transition-colors group-hover:text-vurgu">{g.baslik}</span>
                        <span className="mt-1.5 block max-w-prose leading-normal font-normal text-yazi2">{g.ozet}</span>
                      </span>
                      <ChevronDown size={22} className={`mt-1 shrink-0 text-yazi2 transition-transform duration-200 ${a ? 'rotate-180' : ''}`} />
                    </button>
                  </h3>
                  <div id={id} className="acilir" data-acik={a || undefined} inert={!a}>
                    <div><div className="pb-7"><GuncellemeMaddeleri g={g} /></div></div>
                  </div>
                </li>
              )
            })}
          </ul>
        </Belir>
      ))}
    </div>
  )
}
