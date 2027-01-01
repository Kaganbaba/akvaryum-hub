import { HashRouter, Navigate, Route, Routes, useParams, type Location } from 'react-router'
import { ogeBul } from './alan/ogeler'
import { BildirimSaglayici } from './bilesenler/Bildirim'
import { BilgiKarti } from './bilesenler/BilgiKarti'
import { Karsilama } from './bilesenler/Karsilama'
import { BuyutmeSaglayici } from './bilesenler/Buyutme'
import { BosDurum } from './bilesenler/Durumlar'
import { EylemSaglayici } from './bilesenler/Eylemler'
import { kartIdBul, useGecisliKonum, type KartDurumu } from './bilesenler/gecis'
import { SurumSeridi } from './bilesenler/Yukleme'
import { Yerlesim } from './bilesenler/Yerlesim'
import { OturumSaglayici, useOturum } from './giris/Oturum'
import { AnaSayfa } from './sayfalar/AnaSayfa'
import { Ayarlar } from './sayfalar/Ayarlar'
import { Baliklar } from './sayfalar/Baliklar'
import { Bitkiler } from './sayfalar/Bitkiler'
import { Duyurular } from './sayfalar/Duyurular'
import { Guncellemeler } from './sayfalar/Guncellemeler'
import { Gunluk } from './sayfalar/Gunluk'
import { Yonetim } from './sayfalar/yonetim/Yonetim'
import { useVeri, VeriSaglayici } from './veri/Baglam'

const sayfa = (pathname: string) => ({ pathname, search: '', hash: '', state: null, key: pathname }) as Location

/** Sayfanın önceki adresi; eski bağlantılar çalışmaya devam eder. */
function EskiAdres() {
  const { turId } = useParams()
  return <Navigate replace to={`/baliklar${turId ? `/${turId}` : ''}`} />
}

function Sayfalar() {
  const konum = useGecisliKonum()
  const { v } = useVeri()
  const { admin } = useOturum()
  const kartId = kartIdBul(konum)
  const oge = ogeBul(v, kartId)
  // Kart, geldiği sayfanın üstünde açılır. Silinmiş kartta da o sayfa görünmeye devam eder.
  const arka = (konum.state as KartDurumu | null)?.arka
  const gorunen = kartId ? (arka ?? (oge ? sayfa(oge.tablo === 'bitkiler' ? '/bitkiler' : `/baliklar/${oge.kayit.turId}`) : konum)) : konum

  return (
    <EylemSaglayici>
      <Yerlesim konum={gorunen}>
        <Routes location={gorunen}>
          <Route path="/" element={<AnaSayfa />} />
          <Route path="/baliklar/:turId?" element={<Baliklar />} />
          <Route path="/nufus/:turId?" element={<EskiAdres />} />
          <Route path="/bitkiler" element={<Bitkiler />} />
          <Route path="/gunluk" element={<Gunluk />} />
          <Route path="/duyurular" element={<Duyurular />} />
          <Route path="/guncellemeler/:surum?" element={<Guncellemeler />} />
          <Route path="/ayarlar" element={<Ayarlar />} />
          {admin && <Route path="/yonetim/*" element={<Yonetim />} />}
          <Route
            path="*"
            element={
              <div className="kap pt-14">
                <BosDurum baslik="Bu sayfa bulunamadı" metin="Bağlantı eskimiş ya da kayıt silinmiş olabilir.">
                  <a href="#/" className="dugme dugme-cizgi mt-2">Ana sayfaya dön</a>
                </BosDurum>
              </div>
            }
          />
        </Routes>
      </Yerlesim>
      {oge && <BilgiKarti key={oge.kayit.id} oge={oge} />}
      <Karsilama beklet={!!kartId || konum.pathname.startsWith('/yonetim/')} />
    </EylemSaglayici>
  )
}

export function Uygulama() {
  return (
    // Geçişler ertelenmeden, tek seferde çizilir.
    <HashRouter useTransitions={false}>
      <SurumSeridi />
      <OturumSaglayici>
        <BildirimSaglayici>
          <VeriSaglayici>
            <BuyutmeSaglayici>
              <Sayfalar />
            </BuyutmeSaglayici>
          </VeriSaglayici>
        </BildirimSaglayici>
      </OturumSaglayici>
    </HashRouter>
  )
}
