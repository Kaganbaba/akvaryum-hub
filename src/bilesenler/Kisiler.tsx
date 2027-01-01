import { useEffect, useState } from 'react'
import { basHarfler, kisiAdi, kisiRengi, rolAdi } from '../alan/kisi'
import { giris } from '../baglanti'
import type { Kisi, Rol } from '../giris/katman'
import { useCalistir } from './Bildirim'
import { Pencere } from './Pencere'
import { Sure } from './Sure'

/** Kişinin baş harfleri, kendine ait renkte. Ad hemen yanında yazdığı için ekran okuyucuya okunmaz. */
export const KisiResmi = ({ kisi, buyuk }: { kisi: { ad?: string; eposta: string; renk?: number }; buyuk?: boolean }) => (
  <span aria-hidden="true" className={`kisi-resmi ${buyuk ? 'buyuk' : ''}`} data-renk={kisiRengi(kisi)}>{basHarfler(kisi)}</span>
)

/** Adminler yeşil, üyeler mavi yazılır. */
export const RolAdi = ({ kisi }: { kisi: Kisi }) => <span className="rol" data-rol={kisi.rol}>{rolAdi(kisi)}</span>
export const SonGiris = ({ kisi }: { kisi: Kisi }) => (kisi.sonGiris ? <>Son giriş: <Sure an={kisi.sonGiris} /></> : 'Davet edildi · Henüz girmedi')

/** İzinli kişileri yalnızca gerektiğinde dinler. */
export function useKisiler(acik = true) {
  const [kisiler, setKisiler] = useState<Kisi[]>()
  const [hata, setHata] = useState(false)
  useEffect(() => {
    if (!acik) return
    setHata(false)
    return giris.kisileriDinle(setKisiler, () => setHata(true))
  }, [acik])
  return { kisiler, hata }
}

export type Onay = { kisi: Kisi; is: 'cikar' | Rol }

/** Rol değiştirmeden ve kişi çıkarmadan önce sorulan soru. */
export function KisiOnayi({ onay: { kisi, is }, kapat }: { onay: Onay; kapat: () => void }) {
  const calistir = useCalistir()
  const [mesgul, setMesgul] = useState(false)
  const ad = { cikar: 'Çıkar', admin: 'Admin yap', uye: 'Üye yap' }[is]
  const yap = async () => {
    setMesgul(true)
    const tamam = await (is === 'cikar'
      ? calistir(() => giris.kisiCikar(kisi.eposta), 'Kişi çıkarıldı.')
      : calistir(() => giris.rolDegistir(kisi.eposta, is), 'Rol değiştirildi.'))
    setMesgul(false)
    if (tamam) kapat()
  }
  return (
    <Pencere baslik={is === 'cikar' ? 'Kişiyi çıkar' : ad} kapat={kapat}>
      <div className="mb-6 flex items-start gap-3">
        <KisiResmi kisi={kisi} />
        <p className="min-w-0 wrap-anywhere">
          <strong className="font-semibold">{kisiAdi(kisi)}</strong>{' '}
          {{
            cikar: 'siteye artık giremeyecek. Site açıksa hemen kapanacak.',
            admin: 'bütün içeriği değiştirip silebilecek, kişi ekleyip çıkarabilecek.',
            uye: 'siteyi yalnızca izleyebilecek, hiçbir şeyi değiştiremeyecek.',
          }[is]}
        </p>
      </div>
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" className="dugme dugme-cizgi" onClick={kapat}>Vazgeç</button>
        <button type="button" className={`dugme ${is === 'cikar' ? 'dugme-sil' : 'dugme-ana'}`} disabled={mesgul} onClick={yap}>{ad}</button>
      </div>
    </Pencere>
  )
}
