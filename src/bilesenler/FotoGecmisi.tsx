import { Info, Pencil } from 'lucide-react'
import { useId, useState } from 'react'
import { dosyaAdi, goster, kartAdi, tahminYaz } from '../alan/kurallar'
import { isodan, tarihAnahtari, tarihSaatYaz, tarihYaz } from '../alan/tarih'
import type { FotoRef, Kart, Veri } from '../alan/tipler'
import { useOturum } from '../giris/Oturum'
import { useVeri } from '../veri/Baglam'
import { useCalistir } from './Bildirim'
import { useBuyut } from './Buyutme'
import { Alan, bosalt, FotoSec, MetinGir, TarihGir } from './form'
import { Foto } from './Foto'
import { Pencere } from './Pencere'
import { Sure } from './Sure'

interface Kare {
  f: FotoRef
  /** Çekim tarihi girilmediyse yüklendiği an kullanılır. */
  yukleme?: string
}

/** Gerçek çekimler, yeniden eskiye. */
export function gecmisFotolari(kart: Kart, v: Veri): Kare[] {
  const sira = ({ f, yukleme }: Kare) => tarihAnahtari(f.tarih ?? (yukleme ? isodan(yukleme) : undefined))
  return [kart.orijinal, ...(kart.galeri ?? [])]
    .flatMap((f) => (f ? { f, yukleme: v.fotolar.find((x) => x.id === f.fotoId)?.olusturma } : []))
    .sort((a, b) => sira(b).localeCompare(sira(a)) || (b.yukleme ?? '').localeCompare(a.yukleme ?? ''))
}

export function FotoGecmisi({ kart, kapat }: { kart: Kart; kapat: () => void }) {
  const { v, i, fotoEkle } = useVeri()
  const { admin } = useOturum()
  const calistir = useCalistir()
  const buyut = useBuyut()
  const [mesgul, setMesgul] = useState(false)
  const [yeniler, setYeniler] = useState<string[]>([])
  const kareler = gecmisFotolari(kart, v)
  const ad = kartAdi(kart, v.turler)

  const koy = (id: string, yeni?: FotoRef) =>
    calistir(
      () => i.kartKaydet({
        ...kart,
        orijinal: kart.orijinal?.fotoId === id ? yeni : kart.orijinal,
        galeri: bosalt((kart.galeri ?? []).flatMap((f) => (f.fotoId === id ? (yeni ?? []) : f))),
      }),
      yeni ? 'Kaydedildi.' : 'Fotoğraf silindi.',
    )
  const ekle = async (dosyalar: File[]) => {
    setMesgul(true)
    const gelen: FotoRef[] = []
    for (const d of dosyalar) await calistir(async () => void gelen.push(await fotoEkle(d)))
    if (gelen.length) {
      setYeniler(gelen.map((f) => f.fotoId))
      await calistir(() => i.kartKaydet({ ...kart, galeri: [...(kart.galeri ?? []), ...gelen] }), gelen.length > 1 ? `${gelen.length} fotoğraf eklendi.` : 'Fotoğraf eklendi.')
    }
    setMesgul(false)
  }

  return (
    <Pencere baslik="Fotoğraf geçmişi" kapat={kapat}>
      {admin && <div className="mb-6"><FotoSec coklu mesgul={mesgul} sec={ekle} /></div>}
      <ol className="grid gap-8">
        {kareler.map(({ f, yukleme }, n) => (
          <Satir
            key={f.fotoId}
            f={f}
            yukleme={yukleme}
            yeni={yeniler.includes(f.fotoId)}
            koy={admin ? (y) => koy(f.fotoId, y) : undefined}
            buyut={() => buyut(kareler.map((k) => ({ fotoId: k.f.fotoId, alt: ad, dosya: dosyaAdi(ad, k.f.tarih ?? (k.yukleme ? isodan(k.yukleme) : undefined)), yapayZeka: k.f.yapayZeka })), n)}
          />
        ))}
      </ol>
      {!kareler.length && !admin && <p>-</p>}
    </Pencere>
  )
}

function Satir({ f, yukleme, yeni, koy, buyut }: Kare & { yeni: boolean; koy?: (f?: FotoRef) => Promise<boolean>; buyut: () => void }) {
  const id = useId()
  const [acik, setAcik] = useState(yeni)
  const [taslak, setTaslak] = useState<FotoRef | undefined>(yeni ? f : undefined)
  const [siliniyor, setSiliniyor] = useState(false)
  return (
    <li>
      <button type="button" className="gecmis-foto" aria-label="Fotoğrafı büyüt" onClick={buyut}><Foto id={f.fotoId} alt="" /></button>
      <div className="mt-1 flex items-center justify-between gap-4 pl-1">
        <span className="text-yazi2">{f.tarih ? <Sure tarih={f.tarih} /> : <Sure an={yukleme} />}</span>
        <button type="button" className="simge-dugme" aria-label="Açıklama ve tam tarih" aria-expanded={acik} aria-controls={id} onClick={() => setAcik(!acik)}><Info size={20} strokeWidth={1.75} /></button>
      </div>
      <div id={id} className="acilir" data-acik={acik || undefined} inert={!acik}>
        <div>
          <div className="mt-1 rounded-2xl bg-yuzey2 p-4">
            {taslak ? (
              <div className="grid gap-4">
                <Alan etiket="Tarih" grup><TarihGir tahminli deger={taslak.tarih} degis={(tarih) => setTaslak({ ...taslak, tarih })} /></Alan>
                <Alan etiket="Açıklama"><MetinGir uzun deger={taslak.aciklama} degis={(aciklama) => setTaslak({ ...taslak, aciklama })} /></Alan>
                <div className="flex flex-wrap justify-end gap-3">
                  <button type="button" className="dugme dugme-cizgi" onClick={() => setTaslak(undefined)}>Vazgeç</button>
                  <button type="button" className="dugme dugme-ana" onClick={async () => (await koy?.(taslak)) && setTaslak(undefined)}>Kaydet</button>
                </div>
              </div>
            ) : (
              <>
                <p className="whitespace-pre-line">{goster(f.aciklama)}</p>
                <p className="mt-1 text-yazi2">{f.tarih ? tahminYaz(tarihYaz(f.tarih), f.tarih.tahmini) : yukleme ? `Çekim tarihi yok. Yüklendi: ${tarihSaatYaz(yukleme)}` : '-'}</p>
                {koy && (
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    {siliniyor ? (
                      <>
                        <span className="w-full">Fotoğraf kalıcı olarak silinsin mi?</span>
                        <button type="button" className="dugme dugme-cizgi" onClick={() => setSiliniyor(false)}>Vazgeç</button>
                        <button type="button" className="dugme dugme-sil" onClick={() => koy()}>Evet, sil</button>
                      </>
                    ) : (
                      <>
                        <button type="button" className="dugme dugme-cizgi" onClick={() => setTaslak(f)}><Pencil size={17} /> Düzenle</button>
                        <button type="button" className="dugme dugme-sil" onClick={() => setSiliniyor(true)}>Sil</button>
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </li>
  )
}
