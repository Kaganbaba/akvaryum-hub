import { useState } from 'react'
import { Link } from 'react-router'
import { gunlukSirasi } from '../alan/gunluk'
import { ekleYolu } from '../alan/ogeler'
import { tarihAnahtari, tarihYaz } from '../alan/tarih'
import { GUNLUK_TURU, type GunlukKaydi, type GunlukTuru } from '../alan/tipler'
import { Belir } from '../bilesenler/Belir'
import { BosDurum } from '../bilesenler/Durumlar'
import { GunlukListesi } from '../bilesenler/GunlukListesi'
import { GUNLUK_SIMGE } from '../bilesenler/GunlukSatiri'
import { useOturum } from '../giris/Oturum'
import { useVeri } from '../veri/Baglam'

export function Gunluk() {
  const { v } = useVeri()
  const { admin } = useOturum()
  const [turler, setTurler] = useState<GunlukTuru[]>([])
  const [bas, setBas] = useState('')
  const [son, setSon] = useState('')

  // Günü bilinmeyen kayıt, ayı aralığa giriyorsa gösterilir.
  const aralikta = (g: GunlukKaydi) => {
    const k = tarihAnahtari(g.tarih).replace(/(-00)+$/, '')
    return (!bas || k >= bas.slice(0, k.length)) && (!son || k <= son.slice(0, k.length))
  }
  const liste = gunlukSirasi(v.gunluk.filter((g) => (!turler.length || turler.includes(g.tur)) && aralikta(g)))
  const aylar = Map.groupBy(liste, (g) => tarihYaz({ yil: g.tarih.yil, ay: g.tarih.ay })!)
  const temizle = () => { setTurler([]); setBas(''); setSon('') }

  return (
    <div className="kap pt-8 sm:pt-14">
      <h1 className="baslik-1 mb-8">Günlük</h1>
      {v.gunluk.length > 0 && (
        <div className="mb-10 grid gap-4">
          <div role="group" aria-label="Türe göre süz" className="flex flex-wrap gap-2">
            {(Object.entries(GUNLUK_TURU) as [GunlukTuru, string][]).map(([t, ad]) => {
              const { Simge } = GUNLUK_SIMGE[t]
              const secili = turler.includes(t)
              return (
                <button key={t} type="button" className="secenek" aria-pressed={secili} onClick={() => setTurler(secili ? turler.filter((x) => x !== t) : [...turler, t])}>
                  <Simge size={17} strokeWidth={1.75} /> {ad}
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1">Başlangıç<input type="date" className="girdi w-auto" value={bas} max={son || undefined} onChange={(e) => setBas(e.target.value)} /></label>
            <label className="grid gap-1">Bitiş<input type="date" className="girdi w-auto" value={son} min={bas || undefined} onChange={(e) => setSon(e.target.value)} /></label>
            {(turler.length > 0 || bas || son) && <button type="button" className="dugme dugme-cizgi" onClick={temizle}>Süzgeci temizle</button>}
          </div>
        </div>
      )}
      {[...aylar].map(([ay, kayitlar]) => (
        <Belir key={ay} className="grid gap-x-10 pb-12 md:grid-cols-[13rem_1fr]">
          <h2 className="mb-4 text-2xl md:sticky md:top-6 md:self-start md:pt-5">{ay}</h2>
          <GunlukListesi kayitlar={kayitlar} />
        </Belir>
      ))}
      {!liste.length && (v.gunluk.length ? <BosDurum baslik="Bu seçime uyan kayıt yok" /> : (
        <BosDurum baslik="Günlük henüz boş" metin="Su değişimleri, yeni gelenler ve diğer olaylar burada aylara göre sıralanır.">
          {admin && <Link to={ekleYolu('gunluk')} className="dugme dugme-ana mt-2">İlk kaydı ekle</Link>}
        </BosDurum>
      ))}
    </div>
  )
}
