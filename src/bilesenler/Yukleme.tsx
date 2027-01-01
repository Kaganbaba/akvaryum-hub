import { Download, Ellipsis, Plus, RefreshCw, Share, SquarePlus, X, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { SITE } from '../ayarlar/site'
import { oneriyiKapat, telefonda, useOneriKapali, useYukleme, yuklemePenceresi } from '../pwa/kurulum'
import { surumeGec, useYeniSurum } from '../pwa/surum'
import { Pencere } from './Pencere'

/** Yükleme düğmesinin işi: Android ve bilgisayarda tarayıcının penceresi, iPhone'da adımlar. */
export function useYukle() {
  const yol = useYukleme()
  const [acik, setAcik] = useState(false)
  return {
    yuklenebilir: !!yol,
    yukle: () => (yol === 'adimlar' ? setAcik(true) : void yuklemePenceresi()),
    pencere: acik && <IphoneAdimlari kapat={() => setAcik(false)} />,
  }
}

const SIMGE = { size: 20, strokeWidth: 1.75, 'aria-hidden': true }
const Satir = ({ ad, Simge, secili }: { ad: string; Simge: LucideIcon; secili?: boolean }) => (
  <span className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 ${secili ? 'bg-vurgu font-semibold text-vurguustu' : 'text-yazi2'}`}>{ad} <Simge {...SIMGE} /></span>
)

function IphoneAdimlari({ kapat }: { kapat: () => void }) {
  const adimlar: [ReactNode, ReactNode][] = [
    [<><strong>Paylaş</strong> simgesine bas. Görünmüyorsa önce <strong>•••</strong> düğmesine bas.</>,
      <span className="flex items-center justify-around px-3 py-2.5 text-yazi2"><Ellipsis {...SIMGE} /><span className="grid size-10 place-items-center rounded-lg bg-vurgu text-vurguustu"><Share {...SIMGE} /></span><Plus {...SIMGE} /></span>],
    [<>Listeyi aşağı kaydır, <strong>Ana Ekrana Ekle</strong>’ye bas.</>, <span className="grid gap-0.5 p-1.5"><Satir ad="Ana Ekrana Ekle" Simge={SquarePlus} secili /></span>],
    [<>Sağ üstteki <strong>Ekle</strong>’ye bas.</>,
      <span className="flex items-center gap-3 p-3"><img src="./simge/uygulama-192.png" alt="" className="size-10 rounded-[10px]" /><span className="flex-1 text-[0.95rem] whitespace-nowrap">{SITE.ad}</span><span className="rounded-lg bg-vurgu px-3 py-1.5 font-semibold text-vurguustu">Ekle</span></span>],
  ]
  return (
    <Pencere baslik="iPhone’a yükle" kapat={kapat}>
      <ol className="grid gap-5">
        {adimlar.map(([yazi, resim], n) => (
          <li key={n} className="grid grid-cols-[2rem_1fr] gap-x-3 gap-y-2.5">
            <span className="grid size-8 place-items-center rounded-full bg-yuzey2 font-semibold text-vurgu" aria-hidden="true">{n + 1}</span>
            <p className="pt-0.5">{yazi}</p>
            <div className="col-start-2 max-w-72 overflow-hidden rounded-2xl border border-cizgi bg-zemin" aria-hidden="true">{resim}</div>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-yazi2">Uygulamayı ilk açışında bir kez daha giriş yaparsın.</p>
    </Pencere>
  )
}

/** Telefondan girene bir kez çıkan öneri. Açık bir pencere varken gizlenir (tema.css). */
export function YuklemeOnerisi() {
  const kapali = useOneriKapali()
  const { yuklenebilir, yukle, pencere } = useYukle()
  if ((kapali || !yuklenebilir || !telefonda()) && !pencere) return null
  return (
    <>
      {!kapali && (
        <aside className="yukleme-onerisi" aria-label="Uygulama önerisi">
          <img src="./simge/uygulama-192.png" alt="" className="size-10 shrink-0 rounded-[10px]" />
          <button type="button" className="flex min-h-11 flex-1 items-center gap-2 text-left font-semibold text-vurgu" onClick={yukle}><Download size={18} className="shrink-0" /> Uygulama olarak yükle</button>
          <button type="button" className="simge-dugme shrink-0" aria-label="Öneriyi kapat" onClick={oneriyiKapat}><X size={20} /></button>
        </aside>
      )}
      {pencere}
    </>
  )
}

/** Sayfanın en üstünde durur, hiçbir şeyin üstünü kapatmaz. Yenilemek kişiye kalır. */
export function SurumSeridi() {
  if (!useYeniSurum()) return null
  return (
    <div role="status" className="surum-seridi">
      Yeni sürüm hazır <span aria-hidden="true">·</span>
      <button type="button" className="inline-flex min-h-11 items-center gap-1.5 px-1 font-semibold text-vurgu" onClick={surumeGec}><RefreshCw size={16} /> Yenile</button>
    </div>
  )
}

/**
 * Siteye ulaşılamıyor mu? Tarayıcı, interneti olmayan bir Wi-Fi'da da "bağlı" der; bu yüzden sunucuya sorulur.
 * `izle` kapalıyken (kişi içerideyken) hiç bakılmaz. Bağlantı yokken birkaç saniyede bir yeniden denenir.
 */
export function useCevrimdisi(izle: boolean) {
  const [yok, setYok] = useState(!navigator.onLine)
  useEffect(() => {
    if (!izle) return
    let z = 0
    let bitti = false
    const bak = async () => {
      clearTimeout(z)
      const var_ = navigator.onLine && (await fetch(location.pathname, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(8000) }).then(() => true, () => false))
      if (bitti) return
      setYok(!var_)
      if (!var_) z = window.setTimeout(bak, 4000)
    }
    void bak()
    addEventListener('online', bak)
    addEventListener('offline', bak)
    return () => {
      bitti = true
      clearTimeout(z)
      removeEventListener('online', bak)
      removeEventListener('offline', bak)
    }
  }, [izle])
  return izle && yok
}
