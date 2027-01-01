import { Link } from 'react-router'
import { bugun, tarihYaz, uzunTarih } from '../alan/tarih'
import { GUNCELLEMELER } from '../ayarlar/guncellemeler'
import { useVeri } from '../veri/Baglam'

/** Ad ve tarih Yönetim > Ana Sayfa'dan girilir, veritabanında durur. `ust`: altta sabit duran düğme (tema.css). */
export function AltBilgi({ ust }: { ust?: 'ekle' | 'gorunum' }) {
  const a = useVeri().v.ayarlar[0]
  const yil = bugun().yil
  const ilk = a?.kurulus?.yil ?? yil
  return (
    <footer className="kap">
      <div className="alt-bilgi" data-ust={ust}>
        {(a?.sahip || a?.kurulus) && <p>
          {a?.sahip && <span>© {ilk < yil ? `${ilk}-${yil}` : yil} {a.sahip}. Tüm hakları saklıdır.</span>}
          {a?.sahip && a.kurulus && <i aria-hidden="true"> · </i>}
          {a?.kurulus && <span>{a.kurulus.gun ? uzunTarih(a.kurulus) : tarihYaz(a.kurulus)}</span>}
        </p>}
        <Link to="/guncellemeler" className="sure">Sürüm {GUNCELLEMELER[0].surum}</Link>
      </div>
    </footer>
  )
}
