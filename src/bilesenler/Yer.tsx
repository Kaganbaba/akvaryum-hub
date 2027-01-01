import { Plus, X } from 'lucide-react'
import { useId, useState } from 'react'
import { grupBitti } from '../alan/grup'
import { kartAdi, kucuk } from '../alan/kurallar'
import { yerBalikAdlari, yerBaliklari, yerSirasi, type YerBilgisi } from '../alan/yer'
import { yeniKayit, type Yer } from '../alan/tipler'
import { useVeri } from '../veri/Baglam'
import { BAG, BAG_ANMA } from './bilgi'
import { KartBagi } from './CanliKarti'
import { Anma } from './Etiketler'
import { Pencere } from './Pencere'

/** Alındığı yerin adı; basınca oradan alınan bütün balıklar görünür. Eski yazı bağlanana kadar düz durur. */
export function YerBagi({ kayit, className = BAG }: { kayit: YerBilgisi; className?: string }) {
  const { ham } = useVeri()
  const [acik, setAcik] = useState(false)
  const yer = ham.yerler.find((y) => y.id === kayit.yerId)
  if (!yer) return kayit.nereden
  return (
    <>
      <button type="button" className={className} onClick={() => setAcik(true)}>{yer.ad}</button>
      {acik && <YerPenceresi yer={yer} kapat={() => setAcik(false)} />}
    </>
  )
}

function YerPenceresi({ yer, kapat }: { yer: Yer; kapat: () => void }) {
  const { v } = useVeri()
  return (
    <Pencere baslik={yer.ad} kapat={kapat}>
      <p className="text-base text-yazi2">Buradan alınanlar</p>
      <ul className="mt-2 border-b border-cizgi text-lg">
        {yerBaliklari(v, yer.id).map((o) => {
          if (o.tablo === 'bitkiler') return null
          const oldu = o.tablo === 'gruplar' ? grupBitti(o.kayit) : !!o.kayit.vefat
          return (
            // Açık olan kartın kendisine basılırsa da pencere kapanır.
            <li key={o.kayit.id} className="border-t border-cizgi" onClick={kapat}>
              <KartBagi id={o.kayit.id} className={`${oldu ? BAG_ANMA : BAG} block! min-h-11 py-2.5!`}>{kartAdi(o.kayit, v.turler)}{oldu && <Anma />}</KartBagi>
            </li>
          )
        })}
      </ul>
    </Pencere>
  )
}

/** Yer seçme: yazdıkça kayıtlı yerler çıkar. Aynı adlı yerler, oradan alınan balıklarla ayırt edilir. */
export function YerGir({ deger, degis, yeniYerler = [], yeniYer }: {
  deger: YerBilgisi
  degis: (d: YerBilgisi) => void
  /** Bu formda eklenmiş, henüz kaydedilmemiş yerler. */
  yeniYerler?: Yer[]
  yeniYer: (y: Yer) => void
}) {
  const { v, ham } = useVeri()
  const id = useId()
  const [acik, setAcik] = useState(false)
  const secili = [...ham.yerler, ...yeniYerler].find((y) => y.id === deger.yerId)
  const alt = (y: Yer) => yerBalikAdlari(v, y.id) || (yeniYerler.includes(y) ? 'Yeni yer' : 'Henüz balık yok')
  if (secili)
    return (
      <div role="group" aria-labelledby={id} className="grid min-w-0 gap-2">
        <span id={id} className="font-semibold">Nereden alındı</span>
        <div className="flex items-center justify-between gap-2 rounded-xl border border-kenar py-1.5 pr-1 pl-4">
          <span className="min-w-0"><span className="block">{secili.ad}</span><span className="block text-[0.95rem] text-yazi2">{alt(secili)}</span></span>
          <button type="button" className="simge-dugme shrink-0" aria-label={`${secili.ad}: yeri kaldır`} onClick={() => { setAcik(false); degis({}) }}><X size={18} /></button>
        </div>
      </div>
    )

  const metin = deger.nereden?.trim() ?? ''
  const uyan = [...yeniYerler, ...yerSirasi(v)].filter((y) => kucuk(y.ad).includes(kucuk(metin)))
  return (
    <div className="grid min-w-0 gap-2">
      <label htmlFor={id} className="font-semibold">Nereden alındı</label>
      <input
        id={id}
        className="girdi"
        autoComplete="off"
        maxLength={80}
        placeholder="Akvaryumcunun adı"
        value={deger.nereden ?? ''}
        onFocus={() => setAcik(true)}
        onChange={(e) => { setAcik(true); degis({ nereden: e.target.value || undefined }) }}
        // Yer seçilmeden form kaydedilmesin.
        onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
      />
      {acik && (uyan.length > 0 || metin) && (
        <ul aria-label="Kayıtlı yerler" className="max-h-72 overflow-y-auto rounded-xl border border-cizgi bg-yuzey">
          {uyan.map((y) => (
            <li key={y.id} className="border-b border-cizgi last:border-0">
              <button type="button" className="min-h-12 w-full px-4 py-2 text-left hover:bg-yuzey2" onClick={() => degis({ yerId: y.id })}>
                <span className="block">{y.ad}</span><span className="block text-[0.95rem] text-yazi2">{alt(y)}</span>
              </button>
            </li>
          ))}
          {metin && (
            <li>
              <button type="button" className="flex min-h-12 w-full items-center gap-2 px-4 py-2 text-left font-semibold text-vurgu hover:bg-yuzey2" onClick={() => {
                const y: Yer = { ...yeniKayit(), ad: metin }
                yeniYer(y)
                degis({ yerId: y.id })
              }}><Plus size={18} className="shrink-0" /> Yeni yer olarak ekle</button>
            </li>
          )}
        </ul>
      )}
      <span className="text-[0.95rem] text-yazi2">Adres yazma, mağaza ya da kişi adı yeter. Bilmiyorsan boş bırak.</span>
    </div>
  )
}
