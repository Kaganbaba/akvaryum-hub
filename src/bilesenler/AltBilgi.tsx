import { Link } from 'react-router'
import { bugun, tarihYaz } from '../alan/tarih'
import { GUNCELLEMELER } from '../ayarlar/guncellemeler'
import { useVeri } from '../veri/Baglam'

/** Ad ve kuruluş tarihi Yönetim > Ana Sayfa'dan girilir, veritabanında durur. */
export function AltBilgi({ className }: { className: string }) {
  const a = useVeri().v.ayarlar[0]
  const yil = bugun().yil
  const ilk = a?.kurulus?.yil ?? yil
  return (
    <footer className={`alt-bilgi kap ${className}`}>
      {a?.sahip && <p>© {ilk < yil ? `${ilk}-${yil}` : yil} {a.sahip}. Tüm hakları saklıdır.</p>}
      {a?.kurulus && <p>Kuruluş: {tarihYaz(a.kurulus)}</p>}
      <Link to="/guncellemeler" className="sure">Sürüm {GUNCELLEMELER[0].surum}</Link>
    </footer>
  )
}
