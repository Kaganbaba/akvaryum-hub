import { Feather, Pencil, Star, Trash2 } from 'lucide-react'
import { memo } from 'react'
import { grupBitti, grupSayisi, kayipSayisi } from '../alan/grup'
import { gelisYazisi, goster } from '../alan/kurallar'
import { duzenleYolu, ogeAdi, ogeGorseli, type FormluTablo, type Oge } from '../alan/ogeler'
import { tarihYaz } from '../alan/tarih'
import { alanVar } from '../alan/turAyari'
import { CINSIYET, KONUM, type Kart, type Tablolar, type Veri } from '../alan/tipler'
import { useOturum } from '../giris/Oturum'
import { useVeri } from '../veri/Baglam'
import { useCalistir } from './Bildirim'
import { KartEtiketleri } from './Etiketler'
import { useEylem } from './Eylemler'
import { Foto } from './Foto'
import { kartAc } from './gecis'
import { useSimdi } from './Sure'

export const yasamAraligi = (g?: string, b?: string) => `${goster(g)} – ${goster(b)}`

function altYazi(o: Oge, v: Veri, ad: string, anisina?: boolean) {
  if (o.tablo === 'bitkiler') return o.kayit.bilimselAd || (o.kayit.konum ? KONUM[o.kayit.konum] : '-')
  const tur = v.turler.find((t) => t.id === o.kayit.turId)?.ad
  if (o.tablo === 'gruplar') return [anisina ? `${kayipSayisi(o.kayit)} kayıp` : `${goster(grupSayisi(o.kayit))} adet`, tur !== ad && tur].filter(Boolean).join(', ')
  const yazi = [alanVar(v.turler, o.kayit.turId, 'cinsiyet') && o.kayit.cinsiyet && CINSIYET[o.kayit.cinsiyet.deger], tur].filter(Boolean).join(', ')
  return yazi === ad ? '' : yazi
}

/** Ne zaman geldiği; ölen balıkta yaşadığı aralık. */
function Zaman({ kart }: { kart: Kart }) {
  useSimdi() // Açık sayfada gün değişince yenilenir.
  const yazi = kart.vefat ? yasamAraligi(tarihYaz(kart.gelisTarihi), tarihYaz(kart.vefat.tarih)) : gelisYazisi(kart)
  return yazi && <span className="mt-0.5 block text-[0.95rem] text-yazi2" title={tarihYaz(kart.gelisTarihi)}>{yazi}</span>
}

/** Kartın bağlantısı: normal basışta yumuşak açılır, yeni sekmede de çalışır. */
export function KartBagi({ id, className, children }: { id: string; className?: string; children: React.ReactNode }) {
  return (
    <a
      href={`#/kart/${id}`}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
        e.preventDefault()
        kartAc(id)
      }}
    >
      {children}
    </a>
  )
}

export function DuzenleSil<T extends FormluTablo>({ tablo, kayit, ad }: { tablo: T; kayit: Tablolar[T]; ad: string }) {
  const { sil } = useEylem()
  return (
    <>
      <a href={`#${duzenleYolu(tablo, kayit.id)}`} className="simge-dugme" aria-label={`${ad}: düzenle`} title="Düzenle"><Pencil size={18} /></a>
      <button type="button" className="simge-dugme hover:text-tehlike" aria-label={`${ad}: sil`} title="Sil" onClick={() => sil({ tablo, kayit } as Parameters<typeof sil>[0])}><Trash2 size={18} /></button>
    </>
  )
}

/** Kaydı değişmeyen kart, sayfa ya da tür değişince yeniden çizilmez. `anisina`: Anısına bölümünde duran kart. */
export const CanliKarti = memo(function CanliKarti({ oge, anisina }: { oge: Oge; anisina?: boolean }) {
  const { v, i } = useVeri()
  const { admin } = useOturum()
  const calistir = useCalistir()
  const ad = ogeAdi(oge, v)
  const vefat = oge.tablo === 'kartlar' ? !!oge.kayit.vefat : oge.tablo === 'gruplar' && (anisina || grupBitti(oge.kayit))
  const yildiz = oge.tablo === 'kartlar' && !!oge.kayit.yildiz
  const alt = altYazi(oge, v, ad, anisina)
  return (
    <article className="min-w-0">
      <KartBagi id={oge.kayit.id} className={`canli-kart block ${vefat ? 'anisina' : ''}`}>
        <span className="eser">
          <span className="eser-ic block">
            <Foto id={ogeGorseli(oge)?.fotoId} alt={ad} />
          </span>
          {vefat && <Feather size={18} strokeWidth={1.5} className="anma" aria-label="Anısına" />}
          {oge.tablo === 'kartlar' && <KartEtiketleri kart={oge.kayit} />}
        </span>
        <span className="kart-yazi mt-3 block px-1">
          <span className="block font-baslik text-xl leading-tight font-medium">{ad}</span>
          {alt && <span className="mt-0.5 block text-yazi2">{alt}</span>}
          {oge.tablo === 'kartlar' && <Zaman kart={oge.kayit} />}
        </span>
      </KartBagi>
      {admin && (
        <div className="kart-yazi mt-1 -ml-1.5 flex">
          {oge.tablo === 'kartlar' && !vefat && (
            <button
              type="button"
              className={`simge-dugme ${yildiz ? 'text-vurgu!' : ''}`}
              aria-pressed={yildiz}
              aria-label={`${ad}: öne çıkar`}
              title="Öne çıkar"
              onClick={() => calistir(() => i.kartKaydet({ ...oge.kayit, yildiz: !yildiz || undefined }))}
            >
              <Star size={18} fill={yildiz ? 'currentColor' : 'none'} />
            </button>
          )}
          <DuzenleSil tablo={oge.tablo} kayit={oge.kayit} ad={ad} />
        </div>
      )}
    </article>
  )
}, (a, b) => a.oge.kayit === b.oge.kayit && a.anisina === b.anisina)

export const KartIzgarasi = ({ ogeler, anisina }: { ogeler: Oge[]; anisina?: boolean }) => (
  <div className="kart-izgara grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
    {ogeler.map((o) => <CanliKarti key={o.kayit.id} oge={o} anisina={anisina} />)}
  </div>
)
