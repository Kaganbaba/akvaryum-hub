import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { ayrilisMetni, kartAdi, saglikKayitlari } from '../alan/kurallar'
import { bugun } from '../alan/tarih'
import type { Duyuru, Kart, Kayit, SaglikKaydi, Tablolar, Vefat } from '../alan/tipler'
import type { FormluTablo } from '../alan/ogeler'
import { useVeri } from '../veri/Baglam'
import { useCalistir } from './Bildirim'
import { Alan, Kutucuk, MetinGir, TarihGir } from './form'
import { kartIdBul, kartKapat } from './gecis'
import { Pencere } from './Pencere'
import { SebepGir } from './Saglik'

type Silinen = { [T in FormluTablo]: { tablo: T; kayit: Tablolar[T] } }[FormluTablo]
interface Eylem {
  sil(s: Silinen): void
  vefat(k: Kart): void
}
const Baglam = createContext<Eylem>(null!)
/** Silme ve vefat pencerelerini açar. */
export const useEylem = () => useContext(Baglam)

export function EylemSaglayici({ children }: { children: ReactNode }) {
  const [silinen, sil] = useState<Silinen | null>(null)
  const [olen, vefat] = useState<Kart | null>(null)
  // Geri tuşuyla sayfa değişirse pencere açık kalmaz.
  const { pathname } = useLocation()
  useEffect(() => {
    sil(null)
    vefat(null)
  }, [pathname])
  return (
    <Baglam value={{ sil, vefat }}>
      {children}
      {silinen && <SilPenceresi {...silinen} kapat={() => sil(null)} vefat={(k) => { sil(null); vefat(k) }} />}
      {olen && <VefatPenceresi kart={olen} kapat={() => vefat(null)} />}
    </Baglam>
  )
}

export type DuyuruMetni = Pick<Duyuru, 'baslik' | 'metin'>

/** Otomatik yazılan duyuru; yayınlanmadan önce düzenlenebilir. */
export function DuyuruAlanlari({ deger, otomatik, degis }: { deger?: DuyuruMetni; otomatik: DuyuruMetni; degis: (d?: DuyuruMetni) => void }) {
  const d = deger ?? otomatik
  return (
    <div className="grid gap-4 rounded-2xl border border-cizgi p-4">
      <Alan etiket="Duyuru başlığı"><MetinGir deger={d.baslik} degis={(b) => degis({ ...d, baslik: b ?? '' })} /></Alan>
      <Alan etiket="Duyuru metni"><MetinGir uzun deger={d.metin} degis={(metin) => degis({ ...d, metin })} /></Alan>
      {deger && <button type="button" className="min-h-11 w-fit font-semibold text-vurgu" onClick={() => degis(undefined)}>Otomatik metne dön</button>}
    </div>
  )
}

const SIL_ADI = { kartlar: 'Kartı', gruplar: 'Grubu', bitkiler: 'Bitkiyi', gunluk: 'Günlük kaydını', duyurular: 'Duyuruyu' }

function SilPenceresi({ tablo, kayit, kapat, vefat }: Silinen & { kapat: () => void; vefat: (k: Kart) => void }) {
  const { v, i } = useVeri()
  const calistir = useCalistir()
  const konum = useLocation()
  const [duyuru, setDuyuru] = useState(false)
  const [metin, setMetin] = useState<DuyuruMetni>()
  const [gunluk, setGunluk] = useState(false)
  const canli = tablo === 'kartlar' || tablo === 'gruplar'
  const ad = canli ? kartAdi(kayit, v.turler) : tablo === 'bitkiler' ? kayit.ad : ''
  const otomatik = ayrilisMetni(ad)

  const sil = async () => {
    const tamam = await calistir(
      () =>
        i.sil(tablo, kayit.id, {
          duyuru: duyuru ? { ...(metin ?? otomatik), kapak: canli ? kayit.gorsel : undefined } : undefined,
          gunluk: gunluk ? { tur: tablo === 'bitkiler' ? 'bitki' : 'not', tarih: bugun(), metin: `${ad} akvaryumdan ayrıldı.` } : undefined,
        }),
      'Çöp kutusuna taşındı.',
      { ad: 'Geri al', yap: () => void calistir(() => i.geriAl(tablo, (kayit as Kayit).id), 'Geri alındı.') },
    )
    if (!tamam) return
    kapat()
    if (kartIdBul(konum) === kayit.id) kartKapat()
  }

  return (
    <Pencere baslik={`${SIL_ADI[tablo]} sil`} kapat={kapat}>
      <div className="grid gap-4">
        <p>
          {ad && <strong className="font-semibold">{ad}</strong>} {ad ? 'ç' : 'Ç'}öp kutusuna taşınacak. 30 gün içinde geri alabilirsin.
        </p>
        {tablo === 'kartlar' && !kayit.vefat && (
          <div className="grid justify-items-start gap-3 rounded-2xl bg-yuzey2 p-4">
            <p>Balık öldüyse silmek yerine “Vefat etti”yi kullan. Kartı Anısına bölümünde kalır.</p>
            <button type="button" className="dugme dugme-cizgi" onClick={() => vefat(kayit)}>Vefat etti</button>
          </div>
        )}
        {(canli || tablo === 'bitkiler') && (
          <div>
            <Kutucuk etiket="Duyuru yayınla" deger={duyuru} degis={setDuyuru} />
            {duyuru && <DuyuruAlanlari deger={metin} otomatik={otomatik} degis={setMetin} />}
            <Kutucuk etiket="Günlüğe ekle" deger={gunluk} degis={setGunluk} />
          </div>
        )}
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" className="dugme dugme-cizgi" onClick={kapat}>Vazgeç</button>
          <button type="button" className="dugme dugme-sil" onClick={sil}>Sil</button>
        </div>
      </div>
    </Pencere>
  )
}

function VefatPenceresi({ kart, kapat }: { kart: Kart; kapat: () => void }) {
  const { v, i } = useVeri()
  const calistir = useCalistir()
  const [vefat, setVefat] = useState<Vefat>({ tarih: bugun() })
  const [yeni, setYeni] = useState<SaglikKaydi>()
  const kaydet = async () => {
    const tamam = await calistir(
      () => i.vefatEt(kart.id, { ...vefat, sebep: vefat.saglikId || vefat.sebep?.deger.trim() ? vefat.sebep : undefined }, yeni?.id === vefat.saglikId ? yeni : undefined),
      'Anısına bölümüne taşındı.',
      { ad: 'Geri al', yap: () => void calistir(() => i.vefatiGeriAl(kart.id), 'Geri alındı.') },
    )
    if (tamam) kapat()
  }
  return (
    <Pencere baslik="Vefat etti" kapat={kapat}>
      <div className="grid gap-5">
        <p><strong className="font-semibold">{kartAdi(kart, v.turler)}</strong> Anısına bölümüne taşınacak ve günlüğe bir kayıt eklenecek. Eş ve aile bağlantıları kalır.</p>
        <Alan etiket="Ölüm tarihi" grup><TarihGir deger={vefat.tarih} degis={(tarih) => setVefat((x) => ({ ...x, tarih }))} tahminli /></Alan>
        <SebepGir vefat={vefat} degis={(p) => setVefat((x) => ({ ...x, ...p }))} kayitlar={[...saglikKayitlari(kart), ...(yeni ? [yeni] : [])]} kayitKoy={(_, s) => setYeni(s)} />
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" className="dugme dugme-cizgi" onClick={kapat}>Vazgeç</button>
          <button type="button" className="dugme dugme-ana" onClick={kaydet}>Kaydet</button>
        </div>
      </div>
    </Pencere>
  )
}
