import { Feather, Image, ImagePlus, Images, Pencil, Trash2, Undo2, X } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { grupBitti } from '../alan/grup'
import { dosyaAdi, olumKaydi, olumSebebi, tahminYaz, yasBilgisi } from '../alan/kurallar'
import { duzenleYolu, ogeAdi, ogeGorseli, type Oge } from '../alan/ogeler'
import { isodan, tarihSaatYaz, tarihYaz } from '../alan/tarih'
import { gorunen, hatAdi, turAyari } from '../alan/turAyari'
import { BITKI_DURUM, CINSIYET, EVRE, GELIS, HIZ, ISIK, KONUM, type FotoRef, type Grup, type Kart, type SaglikKaydi } from '../alan/tipler'
import { useOturum } from '../giris/Oturum'
import { useVeri } from '../veri/Baglam'
import { AileBolumu } from './Aile'
import { Alan, Alanlar, BAG, Bolum } from './bilgi'
import { useCalistir } from './Bildirim'
import { useBuyut, type BuyukFoto } from './Buyutme'
import { yasamAraligi } from './CanliKarti'
import { OzelTur } from './Etiketler'
import { useEylem } from './Eylemler'
import { Foto } from './Foto'
import { FotoGecmisi, gecmisFotolari } from './FotoGecmisi'
import { GrupBilgileri } from './Grup'
import { kartKapat as kapat } from './gecis'
import { SaglikBolumu, SaglikPenceresi } from './Saglik'
import { YerBagi } from './Yer'
import { useSimdi } from './Sure'

export function BilgiKarti({ oge }: { oge: Oge }) {
  const { v, i } = useVeri()
  const { admin, ana: anaAdmin } = useOturum()
  const eylem = useEylem()
  const calistir = useCalistir()
  const buyut = useBuyut()
  const pencere = useRef<HTMLDialogElement>(null)
  const [orijinalAcik, setOrijinal] = useState(false)
  const [secili, setSecili] = useState<string>()

  useLayoutEffect(() => {
    const d = pencere.current
    d?.showModal()
    d?.focus()
    return () => d?.close()
  }, [])

  const ad = ogeAdi(oge, v)
  const kart = oge.tablo === 'kartlar' ? oge.kayit : undefined
  const tur = oge.tablo === 'bitkiler' ? undefined : v.turler.find((t) => t.id === oge.kayit.turId)?.ad
  const gorunenKart = oge.tablo === 'bitkiler' ? undefined : gorunen<Kart | Grup>(oge.kayit, v.turler)
  const kapak = ogeGorseli(oge)
  const orijinal = kart?.gorsel ? kart.orijinal : undefined
  const galeri = [kapak, ...(kart?.galeri ?? [])].filter((f, n, l): f is FotoRef => !!f && l.findIndex((x) => x?.fotoId === f.fotoId) === n)
  const ana = galeri.find((f) => f.fotoId === secili) ?? kapak
  const orijinalde = orijinalAcik && !!orijinal && ana === kapak

  const hepsi = [kapak, orijinal, ...galeri.slice(1)].filter((f): f is FotoRef => !!f)
  const buyukler = (l: FotoRef[]): BuyukFoto[] =>
    l.map((f) => {
      const bilgi = v.fotolar.find((x) => x.id === f.fotoId)
      return {
        fotoId: f.fotoId,
        alt: f === orijinal ? `${ad}, orijinal fotoğraf` : ad,
        dosya: dosyaAdi(ad, f.tarih ?? (bilgi && isodan(bilgi.olusturma)), f === orijinal ? 'orijinal' : ''),
        yapayZeka: f.yapayZeka,
      }
    })
  return (
    <dialog
      ref={pencere}
      tabIndex={-1}
      className="pencere"
      aria-labelledby="kart-adi"
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        kapat()
      }}
      onClick={(e) => e.target === e.currentTarget && kapat()}
    >
      <div>
        <div className="sticky top-0 z-10 h-0">
          <button type="button" aria-label="Kapat" onClick={kapat} className="ustte-dugme absolute top-5 right-5 w-11"><X size={22} /></button>
        </div>

        <div className="sahne">
          <div className="sahne-ic">
            <Foto key={ana?.fotoId} id={ana?.fotoId} boy="buyuk" alt={ad} className={kart?.vefat ? 'vefat-renklen' : ''} />
            {orijinal && (
              <div className={`absolute inset-0 bg-black transition-opacity duration-200 ${orijinalde ? 'opacity-100' : 'opacity-0'}`} aria-hidden={!orijinalde}>
                <Foto id={orijinal.fotoId} boy="buyuk" alt={`${ad}, orijinal fotoğraf`} />
              </div>
            )}
          </div>
          {ana && (
            <button
              type="button"
              className="absolute inset-0 cursor-zoom-in"
              aria-label="Fotoğrafı büyüt"
              onClick={() => buyut(buyukler(hepsi), hepsi.findIndex((f) => f === (orijinalde ? orijinal : ana)))}
            />
          )}
          {ana?.yapayZeka && !orijinalde && <span className="pointer-events-none absolute right-4 bottom-2.5 text-sm text-[#a9b3bd]">Yapay zekayla düzenlendi</span>}
        </div>

        <div className="px-5 pt-6 pb-10 sm:px-10">
          {galeri.length > 1 && (
            <ul className="mb-6 flex flex-wrap gap-2.5">
              {galeri.map((f, n) => (
                <li key={f.fotoId}>
                  <button
                    type="button"
                    aria-label={`${n + 1}. fotoğrafı göster`}
                    aria-pressed={f === ana}
                    onClick={() => setSecili(f.fotoId)}
                    className="kucuk-foto w-20"
                  >
                    <Foto id={f.fotoId} alt="" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pb-6">
            <div className="min-w-0">
              <h2 id="kart-adi" className="text-[clamp(2.1rem,6vw,3.5rem)]">{ad}</h2>
              <p className="mt-2 text-lg text-yazi2">
                {kart?.vefat
                  ? yasamAraligi(tarihYaz(kart.gelisTarihi), tarihYaz(kart.vefat.tarih))
                  : oge.tablo === 'bitkiler' ? oge.kayit.bilimselAd : [tur !== ad && tur, gorunenKart?.cesit !== ad && gorunenKart?.cesit].filter(Boolean).join(', ')}
              </p>
              {kart && gorunenKart?.hat === 'ozel' && <p className="mt-2.5"><OzelTur kart={kart} /></p>}
            </div>
            {orijinal && ana === kapak && (
              <button type="button" className="dugme dugme-cizgi" aria-pressed={orijinalde} onClick={() => setOrijinal(!orijinalde)}>
                <Image size={18} /> {orijinalde ? 'Kart görseli' : 'Orijinal fotoğraf'}
              </button>
            )}
          </div>

          {admin && (
            <div className="flex flex-wrap gap-2.5 pb-8">
              <Link to={duzenleYolu(oge.tablo, oge.kayit.id)} className="dugme dugme-cizgi"><Pencil size={17} /> Düzenle</Link>
              {kart && !kart.vefat && <button type="button" className="dugme dugme-cizgi" onClick={() => eylem.vefat(kart)}><Feather size={17} /> Vefat etti</button>}
              {oge.tablo === 'gruplar' && !grupBitti(oge.kayit) && <button type="button" className="dugme dugme-cizgi" onClick={() => eylem.grupVefat(oge.kayit)}><Feather size={17} /> Vefat etti</button>}
              {kart?.vefat && (
                <button type="button" className="dugme dugme-cizgi" onClick={() => calistir(() => i.vefatiGeriAl(kart.id), 'Yaşayanlara geri alındı.')}>
                  <Undo2 size={17} /> Vefatı geri al
                </button>
              )}
              <button type="button" className="dugme dugme-sil" onClick={() => eylem.sil(oge)}><Trash2 size={17} /> Sil</button>
            </div>
          )}

          {kart && <KartBilgileri kart={kart} tur={tur} />}
          {oge.tablo === 'gruplar' && <GrupBilgileri grup={oge.kayit} />}
          {oge.tablo === 'bitkiler' && (
            <Bolum baslik="Bitki">
              <Alanlar>
                <Alan ad="Adı">{oge.kayit.ad}</Alan>
                <Alan ad="Bilimsel adı">{oge.kayit.bilimselAd}</Alan>
                <Alan ad="Eklenme tarihi">{tahminYaz(tarihYaz(oge.kayit.eklenme), oge.kayit.eklenme?.tahmini)}</Alan>
                <Alan ad="Konumu">{oge.kayit.konum && KONUM[oge.kayit.konum]}</Alan>
                <Alan ad="Işık ihtiyacı">{oge.kayit.isik && ISIK[oge.kayit.isik]}</Alan>
                <Alan ad="Büyüme hızı">{oge.kayit.hiz && HIZ[oge.kayit.hiz]}</Alan>
                <Alan ad="Durumu">{oge.kayit.durum && BITKI_DURUM[oge.kayit.durum]}</Alan>
                <Alan ad="Bakım notu" genis>{oge.kayit.bakim}</Alan>
              </Alanlar>
            </Bolum>
          )}
          {anaAdmin && <KayitBilgisi {...oge.kayit} />}
        </div>
      </div>
    </dialog>
  )
}

/** Yalnızca ana admine: kartın ne zaman eklendiği ve son düzenlendiği. */
const KayitBilgisi = ({ olusturma, guncelleme }: { olusturma?: string; guncelleme?: string }) => (
  <p className="kayit-bilgisi">
    Karta eklendi: {olusturma ? tarihSaatYaz(olusturma) : '-'}
    {guncelleme && guncelleme !== olusturma && ` · Son düzenleme: ${tarihSaatYaz(guncelleme)}`}
  </p>
)

function KartBilgileri({ kart, tur }: { kart: Kart; tur?: string }) {
  const { v } = useVeri()
  const { admin } = useOturum()
  useSimdi() // Yaş, açık sayfada gün değişince yenilenir.
  const [kayit, setKayit] = useState<SaglikKaydi>()
  const [gecmisAcik, setGecmis] = useState(false)
  const { alanlar, cesitAdi } = turAyari(v.turler.find((t) => t.id === kart.turId))
  const dogum = kart.gelis === 'dogum'
  const yas = yasBilgisi(kart)
  const sebep = olumKaydi(kart)
  const fotolar = gecmisFotolari(kart, v).length
  return (
    <>
      <Bolum baslik="Kimlik">
        <Alanlar>
          <Alan ad="Türü">{tur}</Alan>
          {alanlar.includes('cesit') && <Alan ad={cesitAdi}>{kart.cesit}</Alan>}
          <Alan ad="Adı">{kart.ad}</Alan>
          {alanlar.includes('cinsiyet') && <Alan ad="Cinsiyeti">{tahminYaz(kart.cinsiyet && CINSIYET[kart.cinsiyet.deger], kart.cinsiyet?.tahmini)}</Alan>}
          {alanlar.includes('evre') && <Alan ad="Evresi">{kart.evre && EVRE[kart.evre]}</Alan>}
          <Alan ad="Durumu">{kart.vefat ? 'Vefat etti' : 'Yaşıyor'}</Alan>
        </Alanlar>
      </Bolum>
      <Bolum baslik="Geliş">
        <Alanlar>
          <Alan ad="Nasıl geldi">{kart.gelis && GELIS[kart.gelis]}</Alan>
          <Alan ad={dogum ? 'Doğum tarihi' : 'Alınma tarihi'}>{tahminYaz(tarihYaz(kart.gelisTarihi), kart.gelisTarihi?.tahmini)}</Alan>
          {!dogum && <Alan ad="Nereden alındı">{(kart.yerId || kart.nereden) && <YerBagi kayit={kart} />}</Alan>}
          <Alan ad={yas.ad}>{yas.deger}</Alan>
        </Alanlar>
      </Bolum>
      {alanlar.includes('aile') && <AileBolumu kart={kart} />}
      {(alanlar.includes('renkDesen') || alanlar.includes('hat')) && (
        <Bolum baslik="Özellikler">
          <Alanlar>
            {alanlar.includes('renkDesen') && <Alan ad="Renk ve desen">{kart.renkDesen}</Alan>}
            {alanlar.includes('hat') && <Alan ad="Hat türü">{hatAdi(v.turler, kart)}</Alan>}
          </Alanlar>
        </Bolum>
      )}
      <SaglikBolumu kart={kart} ac={setKayit} />
      <Bolum baslik="Fotoğraf geçmişi">
        {fotolar || admin ? (
          <button type="button" className="dugme dugme-cizgi w-fit" onClick={() => setGecmis(true)}>
            {fotolar ? <><Images size={18} /> {fotolar} fotoğrafı göster</> : <><ImagePlus size={18} /> Fotoğraf ekle</>}
          </button>
        ) : <p className="text-lg">-</p>}
      </Bolum>
      {kart.vefat && (
        <Bolum baslik="Vefat">
          <Alanlar>
            <Alan ad="Ölüm tarihi">{tahminYaz(tarihYaz(kart.vefat.tarih), kart.vefat.tarih?.tahmini)}</Alan>
            <Alan ad="Ölüm sebebi">
              {sebep ? <><button type="button" className={BAG} onClick={() => setKayit(sebep)}>{sebep.baslik}</button>{kart.vefat.sebep?.tahmini && ' (Tahmini)'}</> : olumSebebi(kart)}
            </Alan>
          </Alanlar>
        </Bolum>
      )}
      {kayit && <SaglikPenceresi key={kayit.id} kart={kart} kayit={kayit} kapat={() => setKayit(undefined)} />}
      {gecmisAcik && <FotoGecmisi kart={kart} kapat={() => setGecmis(false)} />}
    </>
  )
}
