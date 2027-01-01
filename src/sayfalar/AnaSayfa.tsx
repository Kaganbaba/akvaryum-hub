import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { goster, toplamCanli, turSayisi, yetiskinOzeti } from '../alan/kurallar'
import { ekleYolu, type Oge } from '../alan/ogeler'
import { turAyari } from '../alan/turAyari'
import { gunlukSirasi } from '../alan/gunluk'
import { isodan, siraAnahtari, tarihYaz } from '../alan/tarih'
import type { GunlukKaydi, GunlukTuru } from '../alan/tipler'
import { GUNCELLEMELER } from '../ayarlar/guncellemeler'
import { SITE } from '../ayarlar/site'
import { Belir } from '../bilesenler/Belir'
import { KartIzgarasi } from '../bilesenler/CanliKarti'
import { BosDurum } from '../bilesenler/Durumlar'
import { ElYazisi } from '../bilesenler/ElYazisi'
import { Foto } from '../bilesenler/Foto'
import { SurumEtiketi } from '../bilesenler/Guncelleme'
import { GunlukSatiri } from '../bilesenler/GunlukSatiri'
import { Sure } from '../bilesenler/Sure'
import { useOturum } from '../giris/Oturum'
import cizim from '../varlik/lepistes-erkek.webp'
import { useVeri } from '../veri/Baglam'
import { duyuruSirasi } from './Duyurular'

const Tumu = ({ yol, ad }: { yol: string; ad: string }) => (
  <Link to={yol} aria-label={`Tümünü gör: ${ad}`} className="mt-1 inline-flex min-h-11 items-center gap-1.5 font-semibold text-vurgu hover:underline">Tümünü gör <ArrowRight size={16} /></Link>
)

const ANA_TUR = 'lepistes'

function Kapak() {
  const ayar = useVeri().v.ayarlar[0]
  const foto = ayar?.kapakTuru === 'foto' ? ayar.kapakFoto : undefined
  return (
    <section className={`kapak ${foto ? 'fotolu' : ''}`}>
      {foto ? (
        <div className="kapak-foto aspect-[4/3]"><Foto id={foto.fotoId} boy="buyuk" alt="Akvaryumdan bir fotoğraf" /></div>
      ) : (
        <img src={cizim} alt="Mavi kuyruklu bir lepistes çizimi" width="1200" height="900" fetchPriority="high" />
      )}
      <div className="kapak-yazi">
        <h1><ElYazisi yazilsin /></h1>
        <p>{ayar?.kapakCumlesi || SITE.kapakCumlesi}</p>
      </div>
    </section>
  )
}

function Bakim({ tur, ad }: { tur: GunlukTuru; ad: string }) {
  const son = gunlukSirasi(useVeri().v.gunluk.filter((g) => g.tur === tur))[0] as GunlukKaydi | undefined
  return (
    <p className="py-2">
      <span className="block text-lg text-yazi2">{ad}</span>
      <span className="block font-baslik text-3xl font-medium"><Sure tarih={son?.tarih} /></span>
      {son?.litre !== undefined && <span className="block text-yazi2">{son.litre} litre</span>}
    </p>
  )
}

function SonGuncelleme() {
  const g = GUNCELLEMELER[0]
  return (
    <Link to={`/guncellemeler/${g.surum}`} className="group flex items-center gap-4 rounded-2xl border border-cizgi bg-yuzey/60 px-5 py-4 hover:border-vurgu sm:gap-5 sm:px-6">
      <SurumEtiketi surum={g.surum} />
      <span className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-4">
        <span className="block text-lg leading-snug font-semibold transition-colors group-hover:text-vurgu">{g.baslik}</span>
        <span className="block text-[0.95rem] text-yazi2">{tarihYaz(isodan(g.an))}</span>
      </span>
      <ArrowRight size={19} className="shrink-0 text-yazi2 transition-colors group-hover:text-vurgu" />
    </Link>
  )
}

export function AnaSayfa() {
  const { v } = useVeri()
  const { admin } = useOturum()
  const turler = [...v.turler].sort((a, b) => a.sira - b.sira)
  const lepistes = turler.find((t) => t.id === ANA_TUR)
  const { alanlar } = turAyari(lepistes)
  const ozet = yetiskinOzeti(v, ANA_TUR)
  const yildizli = v.kartlar.filter((k) => k.yildiz && !k.vefat).map((kayit): Oge => ({ tablo: 'kartlar', kayit }))
  const duyurular = duyuruSirasi(v.duyurular).slice(0, 3)
  const gunluk = gunlukSirasi(v.gunluk).slice(0, 3)
  const olaylar = [...v.olaylar].sort((a, b) => siraAnahtari(a.tarih).localeCompare(siraAnahtari(b.tarih)))
  const hikaye = v.ayarlar[0]?.hikaye

  return (
    <div className="space-y-20 sm:space-y-28">
      <Kapak />

      <Belir className="kap">
        <h2 className="baslik-2 mb-6">Balıklar</h2>
        <div className="grid border-y border-cizgi md:grid-cols-[2fr_3fr]">
          {lepistes && (
            <Link to={`/baliklar/${lepistes.id}`} className="group block py-6 md:border-r md:border-cizgi md:pr-8">
              <span className="block font-baslik text-7xl leading-none font-medium sm:text-8xl">{goster(ozet.yetiskin)}</span>
              <span className="mt-3 block text-xl transition-colors duration-250 group-hover:text-vurgu">{lepistes.ad}</span>
              <span className="block text-yazi2">
                {alanlar.includes('evre') && 'Yetişkin. '}
                {[
                  ...(alanlar.includes('cinsiyet') ? [`erkek ${goster(ozet.erkek)}`, `dişi ${goster(ozet.disi)}`] : []),
                  ...(alanlar.includes('evre') ? [ozet.genc && `genç ${ozet.genc}`, `yavru ${goster(ozet.yavru)}`] : []),
                ].filter(Boolean).join(', ').replace(/^./, (h) => h.toLocaleUpperCase('tr'))}
              </span>
            </Link>
          )}
          <ul className="grid grid-cols-2 border-t border-cizgi sm:grid-cols-3 md:border-t-0">
            {turler.filter((t) => t !== lepistes).map((t) => (
              <li key={t.id} className="min-w-0">
                <Link to={`/baliklar/${t.id}`} className="group block py-5 md:pl-6 lg:pl-8">
                  <span className="block font-baslik text-4xl leading-none font-medium">{goster(turSayisi(v, t.id))}</span>
                  <span className="mt-2 block text-lg transition-colors duration-250 group-hover:text-vurgu">{t.ad}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        {admin && toplamCanli(v) === undefined && (
          <Link to={ekleYolu('kartlar')} className="dugme dugme-ana mt-6">İlk balığını ekle</Link>
        )}
      </Belir>

      <Belir className="kap">
        <h2 className="baslik-2 mb-6">Öne çıkan balıklar</h2>
        {yildizli.length ? <KartIzgarasi ogeler={yildizli} /> : (
          <BosDurum baslik="Henüz öne çıkan balık yok" metin={admin ? 'Bir kartın yıldızına basınca burada görünür.' : undefined} />
        )}
      </Belir>

      <Belir className="kap grid gap-x-16 gap-y-14 lg:grid-cols-2">
        <div>
          <h2 className="baslik-2 mb-6">Son duyurular</h2>
          {duyurular.length ? (
            <ul>
              {duyurular.map((d) => (
                <li key={d.id} className="border-t border-cizgi">
                  <Link to="/duyurular" className="group flex gap-4 py-5">
                    {d.kapak && <span className="kucuk-foto w-24 shrink-0 self-start"><Foto id={d.kapak.fotoId} alt="" /></span>}
                    <span className="min-w-0">
                      <span className="block text-lg leading-snug font-semibold transition-colors duration-250 group-hover:text-vurgu">{d.baslik}</span>
                      <span className="mt-0.5 block text-[0.95rem] text-yazi2"><Sure an={d.olusturma} sabit /></span>
                      {d.metin && <span className="mt-1 line-clamp-2 text-yazi2">{d.metin}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <BosDurum baslik="Henüz duyuru yok" />}
          {duyurular.length > 0 && <Tumu yol="/duyurular" ad="duyurular" />}
        </div>
        <div>
          <h2 className="baslik-2 mb-6">Son olaylar</h2>
          {gunluk.length ? <ul>{gunluk.map((g) => <GunlukSatiri key={g.id} kayit={g} kisa />)}</ul> : <BosDurum baslik="Günlük henüz boş" />}
          {gunluk.length > 0 && <Tumu yol="/gunluk" ad="olaylar" />}
        </div>
      </Belir>

      <Belir className="kap">
        <h2 className="baslik-2 mb-6">Bakım durumu</h2>
        <div className="grid gap-x-10 border-y border-cizgi py-4 sm:grid-cols-2">
          <Bakim tur="su" ad="Son su değişimi" />
          <Bakim tur="temizlik" ad="Son temizlik" />
        </div>
      </Belir>

      <Belir className="kap">
        <h2 className="baslik-2 mb-6">Son güncelleme</h2>
        <SonGuncelleme />
      </Belir>

      <Belir className="kap">
        <h2 className="baslik-2 mb-6">Akvaryumun hikâyesi</h2>
        {hikaye && <p className="mb-10 max-w-prose text-xl leading-relaxed whitespace-pre-line">{hikaye}</p>}
        {olaylar.length > 0 && (
          <ol className="hikaye">
            {olaylar.map((o) => (
              <li key={o.id}>
                <p className="text-yazi2">{tarihYaz(o.tarih)}{o.tarih.tahmini && ' (Tahmini)'}</p>
                <h3 className="mt-0.5 text-xl">{o.baslik}</h3>
                {o.metin && <p className="mt-1 max-w-prose whitespace-pre-line">{o.metin}</p>}
              </li>
            ))}
          </ol>
        )}
        {!hikaye && !olaylar.length && (
          <BosDurum baslik="Hikâye henüz yazılmadı" metin="Kurulduğu gün, ilk balıklar ve önemli tarihler burada bir zaman çizgisinde duracak.">
            {admin && <Link to="/yonetim/ana-sayfa" className="dugme dugme-cizgi mt-2">Hikâyeyi yaz</Link>}
          </BosDurum>
        )}
      </Belir>
    </div>
  )
}
