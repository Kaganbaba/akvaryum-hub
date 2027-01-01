import { Pin } from 'lucide-react'
import { useEffect, useLayoutEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ekleYolu } from '../alan/ogeler'
import { okunmamislar } from '../alan/okunma'
import { gunBasligi } from '../alan/tarih'
import type { Duyuru } from '../alan/tipler'
import { Belir } from '../bilesenler/Belir'
import { DuzenleSil, KartBagi } from '../bilesenler/CanliKarti'
import { BosDurum } from '../bilesenler/Durumlar'
import { Foto } from '../bilesenler/Foto'
import { Sure, useSimdi } from '../bilesenler/Sure'
import { useOturum } from '../giris/Oturum'
import { useVeri } from '../veri/Baglam'

/** Sabitlenen en üstte, sonra en yeni. */
export const duyuruSirasi = (l: Duyuru[]) =>
  [...l].sort((a, b) => Number(!!b.sabit) - Number(!!a.sabit) || b.olusturma.localeCompare(a.olusturma))

export function Duyurular() {
  const { v } = useVeri()
  const { admin, kullanici, okundu } = useOturum()
  const hedef = (useLocation().state as { duyuru?: string } | null)?.duyuru
  useSimdi() // Gün değişince başlıklar da değişir.
  // Sayfa açılınca hepsi okunmuş sayılır; yeni gelenler sayfadan çıkana kadar "Yeni" etiketini korur.
  const [yeniler, setYeniler] = useState<string[]>([])
  const okunmamis = okunmamislar(v.duyurular, kullanici).map((d) => d.id).join()
  useLayoutEffect(() => {
    if (!okunmamis) return
    setYeniler((x) => [...x, ...okunmamis.split(',')])
    okundu(okunmamis.split(','))
  }, [okunmamis, okundu])
  useEffect(() => {
    if (hedef) document.getElementById(`duyuru-${hedef}`)?.scrollIntoView({ block: 'center' })
  }, [hedef])
  const liste = duyuruSirasi(v.duyurular)
  const gunler = Map.groupBy(liste, (d) => (d.sabit ? 'Sabitlenenler' : gunBasligi(d.olusturma)))

  return (
    <div className="kap pt-8 sm:pt-14">
      <h1 className="baslik-1 mb-10">Duyurular</h1>
      {[...gunler].map(([gun, l]) => (
        <section key={gun} className="pb-8">
          <h2 className="mb-4 text-2xl">{gun}</h2>
          {l.map((d) => (
        <Belir key={d.id}>
          <article id={`duyuru-${d.id}`} className={`grid items-start gap-x-10 gap-y-5 border-t border-cizgi py-9 ${d.kapak ? 'md:grid-cols-[minmax(0,22rem)_1fr]' : ''}`}>
            {d.kapak && <div className="eser"><div className="eser-ic"><Foto id={d.kapak.fotoId} alt="" /></div></div>}
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-yazi2">
                <Sure an={d.olusturma} />
                {d.sabit && <span className="inline-flex items-center gap-1.5"><Pin size={16} /> Sabit</span>}
                {yeniler.includes(d.id) && <span className="rounded-lg bg-vurgu px-2 text-sm font-bold text-vurguustu">Yeni</span>}
              </p>
              <h3 className="mt-2 text-[clamp(1.5rem,3vw,2.1rem)]">{d.baslik}</h3>
              {d.metin && <p className="mt-3 max-w-prose text-lg whitespace-pre-line">{d.metin}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-x-3">
                {v.kartlar.some((k) => k.id === d.kartId) || v.gruplar.some((k) => k.id === d.kartId) ? (
                  <KartBagi id={d.kartId!} className="flex min-h-11 items-center font-semibold text-vurgu underline decoration-vurgu/40 underline-offset-4 hover:decoration-vurgu">Karta git</KartBagi>
                ) : null}
                {admin && <span className="-ml-2 flex"><DuzenleSil tablo="duyurular" kayit={d} ad={d.baslik} /></span>}
              </div>
            </div>
          </article>
        </Belir>
      ))}
        </section>
      ))}
      {!liste.length && (
        <BosDurum baslik="Henüz duyuru yok" metin="Yayınlanan duyurular burada görünür.">
          {admin && <Link to={ekleYolu('duyurular')} className="dugme dugme-ana mt-2">İlk duyuruyu yaz</Link>}
        </BosDurum>
      )}
    </div>
  )
}
