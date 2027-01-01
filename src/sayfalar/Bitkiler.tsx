import { Link } from 'react-router'
import { turkceSirala } from '../alan/kurallar'
import { ekleYolu, type Oge } from '../alan/ogeler'
import { KartIzgarasi } from '../bilesenler/CanliKarti'
import { BosDurum } from '../bilesenler/Durumlar'
import { useOturum } from '../giris/Oturum'
import { useVeri } from '../veri/Baglam'

export function Bitkiler() {
  const { v } = useVeri()
  const { admin } = useOturum()
  const liste = [...v.bitkiler].sort((a, b) => turkceSirala(a.ad, b.ad)).map((kayit): Oge => ({ tablo: 'bitkiler', kayit }))
  return (
    <div className="kap pt-8 sm:pt-14">
      <h1 className="baslik-1 mb-10">Bitkiler</h1>
      {liste.length ? <KartIzgarasi ogeler={liste} /> : (
        <BosDurum baslik="Henüz bitki yok" metin="Eklenen bitkiler, konumları ve bakım notlarıyla burada görünür.">
          {admin && <Link to={ekleYolu('bitkiler')} className="dugme dugme-ana mt-2">İlk bitkiyi ekle</Link>}
        </BosDurum>
      )}
    </div>
  )
}
