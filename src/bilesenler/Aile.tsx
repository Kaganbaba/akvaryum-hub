import { Plus, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { ebeveynAlani, esAdListesi, esIdleri, kartAdi, turkceSirala, yavrulari } from '../alan/kurallar'
import { alanVar } from '../alan/turAyari'
import { yeniId, type DisBalik, type Kart, type Tahminli } from '../alan/tipler'
import { useOturum } from '../giris/Oturum'
import { useVeri } from '../veri/Baglam'
import { Alan as Bilgi, Alanlar, BAG, BAG_ANMA, Bolum } from './bilgi'
import { useCalistir } from './Bildirim'
import { KartBagi } from './CanliKarti'
import { Anma } from './Etiketler'
import { Alan, KartSec, Kutucuk, MetinGir } from './form'
import { Pencere } from './Pencere'

type AdAlani = 'esAdlari' | 'anneAd' | 'babaAd' | 'yavruAdlari'

// ---- Bilgi kartında ----

export function AileBolumu({ kart }: { kart: Kart }) {
  const { v } = useVeri()
  const [acik, setAcik] = useState<{ alan: AdAlani; balik: DisBalik }>()
  const yavrular = yavrulari(v.kartlar, kart.id).sort((a, b) => turkceSirala(kartAdi(a, v.turler), kartAdi(b, v.turler)))

  const bag = (id?: string, tahmini?: boolean) => {
    const k = v.kartlar.find((x) => x.id === id)
    if (!k) return null
    return <span key={k.id}><KartBagi id={k.id} className={k.vefat ? BAG_ANMA : BAG}>{kartAdi(k, v.turler)}{k.vefat && <Anma />}</KartBagi>{tahmini && ' (Tahmini)'}</span>
  }
  const ad = (alan: AdAlani, balik?: DisBalik) => balik && (
    <span key={balik.id}><button type="button" className={balik.vefat ? BAG_ANMA : BAG} onClick={() => setAcik({ alan, balik })}>{balik.ad}{balik.vefat && <Anma />}</button>{balik.tahmini && ' (Tahmini)'}</span>
  )
  const anne = bag(kart.anneId?.deger, kart.anneId?.tahmini) ?? ad('anneAd', kart.anneAd)
  const baba = bag(kart.babaId?.deger, kart.babaId?.tahmini) ?? ad('babaAd', kart.babaAd)
  const esler = [...esIdleri(kart).flatMap((id) => bag(id) ?? []), ...esAdListesi(kart).flatMap((e) => ad('esAdlari', e) ?? [])]
  const yavruBaglari = [...yavrular.map((y) => bag(y.id)), ...(kart.yavruAdlari ?? []).map((y) => ad('yavruAdlari', y))]
  return (
    <Bolum baslik="Aile">
      <Alanlar yanYana>
        {anne && <Bilgi ad="Annesi">{anne}</Bilgi>}
        {baba && <Bilgi ad="Babası">{baba}</Bilgi>}
        <Bilgi ad={esler.length > 1 ? 'Eşleri' : 'Eşi'}>{esler.length > 0 && <span className="grid justify-items-start">{esler}</span>}</Bilgi>
        {yavruBaglari.length > 0 && <Bilgi ad="Yavruları"><span className="flex flex-wrap gap-x-5">{yavruBaglari}</span></Bilgi>}
      </Alanlar>
      {acik && <AdPenceresi kart={kart} {...acik} kapat={() => setAcik(undefined)} />}
    </Bolum>
  )
}

/** Kartı olmayan akraba. */
function AdPenceresi({ kart, alan, balik, kapat }: { kart: Kart; alan: AdAlani; balik: DisBalik; kapat: () => void }) {
  const { i } = useVeri()
  const { admin } = useOturum()
  const calistir = useCalistir()
  const [mesgul, setMesgul] = useState(false)
  return (
    <Pencere baslik={balik.ad} kapat={kapat}>
      <Alanlar>
        <Bilgi ad="Durumu">{balik.vefat ? <span className="text-yazi2">Öldü<Anma /></span> : 'Yaşıyor'}</Bilgi>
        <Bilgi ad="Not" genis>{balik.not}</Bilgi>
      </Alanlar>
      {admin && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 flex-[1_1_12rem] text-yazi2">Bu balığın kartı yok.</p>
          <button type="button" className="dugme dugme-ana" disabled={mesgul} onClick={async () => {
            setMesgul(true)
            const tamam = await calistir(() => i.akrabayaKartAc(kart.id, alan, balik.id), 'Kart oluşturuldu.')
            setMesgul(false)
            if (tamam) kapat()
          }}><Plus size={18} /> Kart oluştur</button>
        </div>
      )}
    </Pencere>
  )
}

// ---- Formda ----

const AdAlanlari = ({ deger, degis, children }: { deger: DisBalik; degis: (d: DisBalik) => void; children?: ReactNode }) => (
  <div className="grid gap-4 rounded-2xl border border-cizgi p-4">
    <Alan etiket="Balığın adı"><MetinGir deger={deger.ad} degis={(ad) => degis({ ...deger, ad: ad ?? '' })} maxLength={60} /></Alan>
    <Alan etiket="Kısa not"><MetinGir deger={deger.not} degis={(not) => degis({ ...deger, not })} maxLength={300} /></Alan>
    <div className="flex flex-wrap items-center justify-between gap-x-6">
      <Kutucuk etiket="Öldü" deger={deger.vefat} degis={(d) => degis({ ...deger, vefat: d || undefined })} />
      {children}
    </div>
  </div>
)

/** Ya bir kart seçilir ya da kartı olmayan balığın adı yazılır; ikisi birlikte olmaz. */
export function AkrabaGir({ etiket, id, balik, degis, uygun, tahminli, tahminiGelir }: {
  etiket: string
  id?: Tahminli<string>
  balik?: DisBalik
  degis: (id?: Tahminli<string>, balik?: DisBalik) => void
  uygun: (k: Kart) => boolean
  tahminli?: boolean
  tahminiGelir?: boolean
}) {
  const tahmini = id?.tahmini ?? balik?.tahmini ?? (tahminiGelir || undefined)
  return (
    <div className="grid gap-2">
      <Alan etiket={etiket}>
        <KartSec
          deger={id?.deger}
          degis={(d) => degis(d ? { deger: d, tahmini } : undefined)}
          uygun={uygun}
          adla={{ secili: !!balik, sec: () => degis(undefined, { id: yeniId(), ad: '', tahmini }) }}
        />
      </Alan>
      {balik && <AdAlanlari deger={balik} degis={(b) => degis(undefined, b)} />}
      {tahminli && (id || balik) && <Kutucuk etiket="Tahmini" deger={tahmini} degis={(t) => (id ? degis({ ...id, tahmini: t || undefined }) : degis(undefined, { ...balik!, tahmini: t || undefined }))} />}
    </div>
  )
}

interface ListeGirdisi {
  idler: string[]
  idlerDegis: (l: string[]) => void
  adlar?: DisBalik[]
  adlarDegis: (l: DisBalik[]) => void
}

/** Birden fazla akraba: kart seçilir ya da adı yazılır. */
function ListeGir({ etiket, ekle, cikar, idler, idlerDegis, adlar = [], adlarDegis, uygun, not }: ListeGirdisi & { etiket: string; ekle: string; cikar: string; uygun: (k: Kart) => boolean; not?: string | false }) {
  const { v, ham } = useVeri()
  return (
    <Alan etiket={etiket} grup>
      {idler.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {idler.map((id) => {
            const k = ham.kartlar.find((x) => x.id === id)
            const ad = k ? kartAdi(k, v.turler) : 'Silinmiş kart'
            return (
              <li key={id} className="flex items-center rounded-xl border border-cizgi pl-4">
                {ad}{k?.vefat && <Anma />}{k?.silindi && ' (çöp kutusunda)'}
                <button type="button" className="simge-dugme" aria-label={`${ad}: ${cikar}`} onClick={() => idlerDegis(idler.filter((x) => x !== id))}><X size={17} /></button>
              </li>
            )
          })}
        </ul>
      )}
      {adlar.map((b) => (
        <AdAlanlari key={b.id} deger={b} degis={(y) => adlarDegis(adlar.map((x) => (x.id === b.id ? y : x)))}>
          <button type="button" className="min-h-11 font-semibold text-tehlike" onClick={() => adlarDegis(adlar.filter((x) => x.id !== b.id))}>Kaldır</button>
        </AdAlanlari>
      ))}
      <KartSec
        ad={ekle}
        bos={ekle}
        deger={undefined}
        degis={(id) => id && idlerDegis([...idler, id])}
        uygun={(k) => !idler.includes(k.id) && uygun(k)}
        adla={{ secili: false, sec: () => adlarDegis([...adlar, { id: yeniId(), ad: '' }]) }}
      />
      {not && <span className="text-[0.95rem] text-yazi2">{not}</span>}
    </Alan>
  )
}

export const EsGir = ({ uygun, ...p }: ListeGirdisi & { uygun: (k: Kart) => boolean }) => (
  <ListeGir {...p} etiket={p.idler.length + (p.adlar?.length ?? 0) > 1 ? 'Eşleri' : 'Eşi'} ekle="Eş ekle" cikar="eşlerden çıkar" uygun={uygun} />
)

export function YavruGir({ kart, esler, ...p }: ListeGirdisi & { kart: Kart; esler: string[] }) {
  const alan = ebeveynAlani(kart)
  const cinsiyetli = alanVar(useVeri().v.turler, kart.turId, 'cinsiyet')
  return (
    <ListeGir
      {...p}
      etiket="Yavruları"
      ekle="Yavru ekle"
      cikar="yavrulardan çıkar"
      // Başka bir annesi ya da babası yazılı olan balık listede çıkmaz ki üstüne yazılmasın.
      uygun={(k) => !!alan && k.id !== kart.id && k.turId === kart.turId && !k[alan] && ![kart.anneId?.deger, kart.babaId?.deger, ...esler].includes(k.id)}
      not={!alan && (cinsiyetli ? 'Kartı olan bir yavru seçmek için önce yukarıdan cinsiyetini seç.' : 'Kartı olan yavruyu, onun kartındaki Annesi ya da Babası alanından bağla.')}
    />
  )
}
