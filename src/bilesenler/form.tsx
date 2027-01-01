import { ArrowLeft, ArrowRight, Camera, Crop, ImagePlus, LoaderCircle, Trash2 } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { kartAdi, turkceSirala } from '../alan/kurallar'
import { ayAdi, bugun, type EsnekTarih } from '../alan/tarih'
import type { FotoRef, Kart } from '../alan/tipler'
import { useVeri } from '../veri/Baglam'
import type { Kirpma } from '../veri/fotoIsle'
import { useCalistir } from './Bildirim'
import { Foto } from './Foto'
import { Kirpici } from './Kirpici'

export function FormBolumu({ baslik, aciklama, children }: { baslik: string; aciklama?: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-5 border-t border-cizgi py-8 md:grid-cols-[13rem_1fr]">
      <div>
        <h2 className="text-2xl">{baslik}</h2>
        {aciklama && <p className="mt-1.5 text-yazi2">{aciklama}</p>}
      </div>
      <div className="grid min-w-0 content-start gap-6">{children}</div>
    </section>
  )
}

/** Tek girdili alanda etiket girdiye bağlanır; birden çok düğme ya da seçim içeren alan grup olur. */
export function Alan({ etiket, ipucu, grup, children }: { etiket: string; ipucu?: string; grup?: boolean; children: ReactNode }) {
  const id = useId()
  const ic = (
    <>
      <span id={id} className="font-semibold">{etiket}</span>
      {children}
      {ipucu && <span className="text-[0.95rem] text-yazi2">{ipucu}</span>}
    </>
  )
  return grup ? <div role="group" aria-labelledby={id} className="grid min-w-0 gap-2">{ic}</div> : <label className="grid min-w-0 gap-2">{ic}</label>
}

export const bosalt = <T,>(l: T[]) => (l.length ? l : undefined)

interface Girdi<T> {
  deger: T | undefined
  degis: (d: T | undefined) => void
}

export const MetinGir = ({ deger, degis, uzun, ...ek }: Girdi<string> & { uzun?: boolean; placeholder?: string; maxLength?: number; required?: boolean; 'aria-label'?: string }) =>
  uzun ? (
    <textarea className="girdi" rows={3} value={deger ?? ''} onChange={(e) => degis(e.target.value || undefined)} {...ek} />
  ) : (
    <input className="girdi" value={deger ?? ''} onChange={(e) => degis(e.target.value || undefined)} {...ek} />
  )

export const SayiGir = ({ deger, degis, birim }: Girdi<number> & { birim?: string }) => (
  <span className="flex items-center gap-3">
    <input
      className="girdi max-w-36"
      inputMode="numeric"
      value={deger ?? ''}
      onChange={(e) => {
        const s = e.target.value.replace(/\D/g, '').slice(0, 6)
        degis(s ? +s : undefined)
      }}
    />
    {birim}
  </span>
)

/** Tek seçimlik düğmeler; seçili olana yeniden basınca boşalır. */
export function Secenekler<T extends string>({ secenekler, deger, degis, zorunlu }: Girdi<T> & { secenekler: Record<T, string>; zorunlu?: boolean }) {
  return (
    <span className="flex flex-wrap gap-2">
      {(Object.entries(secenekler) as [T, string][]).map(([k, ad]) => (
        <button key={k} type="button" aria-pressed={deger === k} className="secenek" onClick={() => degis(deger === k && !zorunlu ? undefined : k)}>{ad}</button>
      ))}
    </span>
  )
}

/** Kayıt sürerken de basıldığı an değişir; kayıt başarısız olursa eski haline döner. */
export function Kutucuk({ etiket, deger, degis }: { etiket: string; deger?: boolean; degis: (d: boolean) => unknown }) {
  const [anlik, setAnlik] = useState<boolean>()
  return (
    <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3">
      <input
        type="checkbox"
        className="kutucuk"
        checked={anlik ?? !!deger}
        onChange={async (e) => {
          setAnlik(e.target.checked)
          try { await degis(e.target.checked) } finally { setAnlik(undefined) }
        }}
      />
      {etiket}
    </label>
  )
}

/** Yalnızca yıl, ay ve yıl ya da tam tarih girilebilir. */
export function TarihGir({ deger, degis, tahminli, zorunlu }: Girdi<EsnekTarih> & { tahminli?: boolean; zorunlu?: boolean }) {
  const simdi = bugun()
  const koy = (p: Partial<EsnekTarih>) => {
    const t: EsnekTarih = { ...(deger ?? { yil: simdi.yil }), ...p }
    if (!t.yil) return degis(undefined)
    if (!t.ay) t.ay = t.gun = undefined
    if (t.gun && t.ay) t.gun = Math.min(t.gun, new Date(t.yil, t.ay, 0).getDate())
    degis(t)
  }
  const yillar = Array.from({ length: 25 }, (_, i) => simdi.yil - i)
  if (deger && !yillar.includes(deger.yil)) yillar.push(deger.yil)
  const gunSayisi = deger?.ay ? new Date(deger.yil, deger.ay, 0).getDate() : 0
  return (
    <span className="grid gap-1">
      <span className="flex flex-wrap items-center gap-2">
        <select className="girdi w-auto" aria-label="Gün" value={deger?.gun ?? ''} disabled={!gunSayisi} onChange={(e) => koy({ gun: +e.target.value || undefined })}>
          <option value="">Gün</option>
          {Array.from({ length: gunSayisi }, (_, i) => <option key={i}>{i + 1}</option>)}
        </select>
        <select className="girdi w-auto" aria-label="Ay" value={deger?.ay ?? ''} onChange={(e) => koy({ ay: +e.target.value || undefined })}>
          <option value="">Ay</option>
          {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{ayAdi(i + 1)}</option>)}
        </select>
        <select className="girdi w-auto" aria-label="Yıl" value={deger?.yil ?? ''} onChange={(e) => koy({ yil: +e.target.value })}>
          {!(zorunlu && deger) && <option value="">Yıl</option>}
          {yillar.map((y) => <option key={y}>{y}</option>)}
        </select>
        <button type="button" className="min-h-11 px-2 font-semibold text-vurgu" onClick={() => degis({ ...simdi, tahmini: deger?.tahmini })}>Bugün</button>
      </span>
      {tahminli && <Kutucuk etiket="Tahmini" deger={deger?.tahmini} degis={(tahmini) => deger && degis({ ...deger, tahmini: tahmini || undefined })} />}
    </span>
  )
}

const ADLA = 'adla'
/** `adla`: kartı olmayan bir balığın yalnızca adını yazma seçeneği. */
export function KartSec({ deger, degis, uygun, adla, ad, bos = 'Seçilmedi' }: Girdi<string> & { uygun: (k: Kart) => boolean; adla?: { secili: boolean; sec: () => void }; ad?: string; bos?: string }) {
  const { v, ham } = useVeri()
  const liste = v.kartlar.filter((k) => k.id === deger || uygun(k)).sort((a, b) => turkceSirala(kartAdi(a, v.turler), kartAdi(b, v.turler)))
  const silinmis = deger && !liste.some((k) => k.id === deger) ? ham.kartlar.find((k) => k.id === deger) : undefined
  return (
    <select className="girdi" aria-label={ad} value={adla?.secili ? ADLA : (deger ?? '')} onChange={(e) => (e.target.value === ADLA ? adla?.sec() : degis(e.target.value || undefined))}>
      <option value="">{bos}</option>
      {adla && <option value={ADLA}>Kartı yok, yalnızca adını yazacağım</option>}
      {silinmis && <option value={silinmis.id}>{kartAdi(silinmis, ham.turler)} (çöp kutusunda)</option>}
      {liste.map((k) => <option key={k.id} value={k.id}>{kartAdi(k, v.turler)}{k.ad && k.cesit ? `, ${k.cesit}` : ''}{k.vefat ? ' (vefat etti)' : ''}</option>)}
    </select>
  )
}

/** Dosya seçme, sürükleyip bırakma ve telefonda kamera. */
export function FotoSec({ coklu, sec, mesgul }: { coklu?: boolean; sec: (d: File[]) => void; mesgul: boolean }) {
  const [ustunde, setUstunde] = useState(false)
  const degisti = (e: React.ChangeEvent<HTMLInputElement>) => {
    const d = [...(e.target.files ?? [])]
    e.target.value = ''
    if (d.length) sec(d)
  }
  return (
    <span
      className={`foto-birak ${ustunde ? 'ustunde' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setUstunde(true) }}
      onDragLeave={() => setUstunde(false)}
      onDrop={(e) => {
        e.preventDefault()
        setUstunde(false)
        const d = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name))
        if (d.length && !mesgul) sec(coklu ? d : d.slice(0, 1))
      }}
    >
      {mesgul ? (
        <span className="flex min-h-11 items-center gap-2" role="status"><LoaderCircle size={20} className="animate-spin" /> Hazırlanıyor</span>
      ) : (
        <>
          <label className="dugme dugme-cizgi cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-vurgu">
            <ImagePlus size={18} /> {coklu ? 'Fotoğraf ekle' : 'Fotoğraf seç'}
            <input type="file" accept="image/*" multiple={coklu} className="sr-only" onChange={degisti} />
          </label>
          <label className="dugme dugme-cizgi hidden cursor-pointer pointer-coarse:inline-flex">
            <Camera size={18} /> Kamera
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={degisti} />
          </label>
          <span className="hidden text-yazi2 pointer-fine:inline">ya da buraya sürükle</span>
        </>
      )}
    </span>
  )
}

interface FotoAyari {
  /** 4:3 olmayan fotoğrafta kırpma penceresi açılır. */
  oran43?: boolean
  yapayZeka?: boolean
  /** Saydam ve boş yerler siyah değil beyaz kalır. */
  acikZemin?: boolean
  /** Fotoğrafın çekim tarihi alanı gösterilsin mi. */
  tarihli?: boolean
}

function FotoSatiri({ foto, degis, ayar, sira }: { foto: FotoRef; degis: (f: FotoRef | undefined) => void; ayar: FotoAyari; sira?: ReactNode }) {
  const { depo, fotoEkle } = useVeri()
  const calistir = useCalistir()
  const [kirp, setKirp] = useState<Blob>()
  return (
    <div className="grid gap-4 sm:grid-cols-[13rem_1fr]">
      <div className={`foto-kutu ${ayar.acikZemin ? 'bg-white!' : ''}`}><Foto id={foto.fotoId} alt="Seçilen fotoğraf" /></div>
      <div className="grid content-start gap-3">
        <div className="flex flex-wrap gap-2">
          {sira}
          <button type="button" className="dugme dugme-cizgi" onClick={async () => setKirp(await depo.fotoOku(foto.fotoId, 'buyuk'))}><Crop size={18} /> Kırp</button>
          <button type="button" className="dugme dugme-cizgi" onClick={() => degis(undefined)}><Trash2 size={18} /> Kaldır</button>
        </div>
        {ayar.tarihli && <Alan etiket="Çekim tarihi" grup><TarihGir deger={foto.tarih} degis={(tarih) => degis({ ...foto, tarih })} /></Alan>}
        {ayar.yapayZeka && <Kutucuk etiket="Yapay zekayla düzenlendi" deger={foto.yapayZeka} degis={(y) => degis({ ...foto, yapayZeka: y || undefined })} />}
      </div>
      {kirp && (
        <Kirpici
          dosya={kirp}
          acik={ayar.acikZemin}
          kapat={() => setKirp(undefined)}
          tamam={(k) => {
            setKirp(undefined)
            void calistir(async () => degis({ ...foto, fotoId: (await fotoEkle(kirp, k, ayar.acikZemin ? '#fff' : undefined)).fotoId }))
          }}
        />
      )}
    </div>
  )
}

export function FotoGir({ deger, degis, ...ayar }: Girdi<FotoRef> & FotoAyari) {
  const { fotoEkle } = useVeri()
  const calistir = useCalistir()
  const [mesgul, setMesgul] = useState(false)
  const [kirp, setKirp] = useState<File>()
  const ekle = async (d: File, k?: Kirpma) => {
    setMesgul(true)
    await calistir(async () => degis(await fotoEkle(d, k, ayar.acikZemin ? '#fff' : undefined)))
    setMesgul(false)
  }
  const sec = async ([d]: File[]) => {
    if (ayar.oran43) {
      const b = await createImageBitmap(d).catch(() => null)
      const uygun = !b || Math.abs(b.width / b.height - 4 / 3) < 0.02
      b?.close()
      if (!uygun) return setKirp(d)
    }
    void ekle(d)
  }
  return (
    <>
      {deger && !mesgul ? <FotoSatiri foto={deger} degis={degis} ayar={ayar} /> : <FotoSec sec={sec} mesgul={mesgul} />}
      {kirp && <Kirpici dosya={kirp} acik={ayar.acikZemin} kapat={() => setKirp(undefined)} tamam={(k) => { setKirp(undefined); void ekle(kirp, k) }} />}
    </>
  )
}

/** `degis` güncelleme fonksiyonu alır; fotoğraflar arka arkaya yüklenirken hiçbiri kaybolmaz. */
export function GaleriGir({ deger = [], degis, ...ayar }: { deger?: FotoRef[]; degis: (f: (eski: FotoRef[]) => FotoRef[]) => void } & FotoAyari) {
  const { fotoEkle } = useVeri()
  const calistir = useCalistir()
  const [mesgul, setMesgul] = useState(false)
  const tasi = (i: number, yon: number) =>
    degis((l) => {
      const y = [...l]
      ;[y[i], y[i + yon]] = [y[i + yon], y[i]]
      return y
    })
  return (
    <div className="grid gap-6">
      {deger.map((f, i) => (
        <FotoSatiri
          key={f.fotoId}
          foto={f}
          ayar={ayar}
          degis={(y) => degis((l) => l.flatMap((x) => (x.fotoId === f.fotoId ? (y ?? []) : x)))}
          sira={deger.length > 1 && (
            <>
              <button type="button" className="simge-dugme" aria-label="Öne al" disabled={!i} onClick={() => tasi(i, -1)}><ArrowLeft size={18} /></button>
              <button type="button" className="simge-dugme" aria-label="Arkaya al" disabled={i === deger.length - 1} onClick={() => tasi(i, 1)}><ArrowRight size={18} /></button>
            </>
          )}
        />
      ))}
      <FotoSec
        coklu
        mesgul={mesgul}
        sec={async (dosyalar) => {
          setMesgul(true)
          for (const d of dosyalar)
            await calistir(async () => {
              const f = await fotoEkle(d)
              degis((l) => [...l, f])
            })
          setMesgul(false)
        }}
      />
    </div>
  )
}
