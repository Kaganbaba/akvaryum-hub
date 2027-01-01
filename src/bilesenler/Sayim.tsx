import { useState } from 'react'
import { bagliParca, grupSayisi, parcaCikar, parcaYaz } from '../alan/grup'
import { goster, kartAdi, kucuk, sayilir } from '../alan/kurallar'
import {
  adetYaz, AKVARYUM, farkGruplari, farkMetni, farkYaz, oncekiSayim, otomatikBaslik, sayilanAdi, sayimAcik, sayimAdedi, sayimFarki, sayimGecmisi, sayimNumarasi, sayimTurleri, sayisiYok, turSayimi,
  type SayimIslemi, type SayimKarari, type SayimKararlari, type SayimSorusu,
} from '../alan/sayim'
import { tarihYaz } from '../alan/tarih'
import { turAyari } from '../alan/turAyari'
import type { Grup, GunlukKaydi, SayimSatiri, SayimSecenegi, TurSayimi, Veri } from '../alan/tipler'
import { useVeri } from '../veri/Baglam'
import { Alan as Bilgi, BAG, Bolum } from './bilgi'
import { Alan, FormBolumu, Kutucuk, MetinGir, SayiGir, Secenekler } from './form'
import { GunlukSatiri } from './GunlukSatiri'
import { Pencere } from './Pencere'

const Nokta = ({ renk }: { renk?: string }) => renk ? <span aria-hidden="true" className="size-3.5 shrink-0 rounded-full border border-yazi2/50" style={{ background: renk }} /> : null

// ---- Günlükte ----

/** Sayım kaydının içi: her türün sayısı, satırları ve önceki sayımla farkı. */
export function SayimIcerigi({ kayit, kisa }: { kayit: GunlukKaydi; kisa?: boolean }) {
  const { v, ham } = useVeri()
  return (
    <ul className="mt-1 grid gap-2.5">
      {(kayit.sayimlar ?? []).map((s) => {
        const tur = ham.turler.find((t) => t.id === s.turId)
        const fark = farkMetni(s, oncekiSayim(v.gunluk, kayit, s.turId))
        return (
          <li key={s.turId}>
            <p>{(kayit.sayimTuru === AKVARYUM || turAyari(tur).yalnizBuyuk) && `${sayilanAdi(tur)}: `}<strong className="font-semibold">{adetYaz(s)} adet</strong></p>
            {!kisa && !!s.satirlar?.length && (
              <p className="flex flex-wrap gap-x-4">
                {s.satirlar.map((x) => <span key={x.id} className="inline-flex items-center gap-1.5"><Nokta renk={x.renk} /> {x.ad} {x.adet}</span>)}
              </p>
            )}
            {!kisa && fark && <p className="text-yazi2">{fark}</p>}
          </li>
        )
      })}
    </ul>
  )
}

// ---- Grup kartında ----

function SayimPenceresi({ id, kapat }: { id: string; kapat: () => void }) {
  const kayit = useVeri().v.gunluk.find((g) => g.id === id)
  if (!kayit) return null
  return (
    <Pencere baslik="Sayım kaydı" kapat={kapat}>
      {/* Açık olan kartın kendi bağlantısına basılırsa da pencere kapanır. */}
      <ul onClick={(e) => (e.target as Element).closest('a') && kapat()}><GunlukSatiri kayit={kayit} /></ul>
    </Pencere>
  )
}

const gorunurMu = (v: Veri, grup: Grup) => sayimAcik(v.turler, grup.turId) && sayilir(grup, v.turler)
const sayimOzeti = (g: GunlukKaydi, s: TurSayimi) => `${tarihYaz(g.tarih)} · ${adetYaz(s)} adet`

/** Günlükteki en yeni sayım. Hiç sayım yoksa eskiden elle yazılmış tarih. */
export function SonSayim({ grup }: { grup: Grup }) {
  const { v } = useVeri()
  const [acik, setAcik] = useState(false)
  if (!gorunurMu(v, grup)) return null
  const son = sayimGecmisi(v.gunluk, grup.turId)[0]
  if (!son) return grup.sonSayim ? <Bilgi ad="Son sayım">{tarihYaz(grup.sonSayim)}</Bilgi> : null
  return (
    <Bilgi ad="Son sayım">
      <button type="button" className={BAG} onClick={() => setAcik(true)}>{sayimOzeti(son, turSayimi(son, grup.turId)!)}</button>
      {acik && <SayimPenceresi id={son.id} kapat={() => setAcik(false)} />}
    </Bilgi>
  )
}

const ILK = 5
export function SayimGecmisi({ grup }: { grup: Grup }) {
  const { v } = useVeri()
  const [acik, setAcik] = useState<string>()
  const [hepsi, setHepsi] = useState(false)
  const l = gorunurMu(v, grup) ? sayimGecmisi(v.gunluk, grup.turId) : []
  if (!l.length) return null
  return (
    <Bolum baslik="Sayım geçmişi">
      <div className="min-w-0">
        <ul className="border-b border-cizgi text-lg">
          {(hepsi ? l : l.slice(0, ILK)).map((g) => {
            const s = turSayimi(g, grup.turId)!
            const fark = farkMetni(s, oncekiSayim(v.gunluk, g, grup.turId))
            return (
              <li key={g.id} className="border-t border-cizgi py-1.5">
                <button type="button" className={`${BAG} min-h-11`} onClick={() => setAcik(g.id)}>{sayimOzeti(g, s)}</button>
                {fark && <p className="pb-1 text-base text-yazi2">{fark}</p>}
              </li>
            )
          })}
        </ul>
        {l.length > ILK && !hepsi && <button type="button" className="mt-1 min-h-11 font-semibold text-vurgu" onClick={() => setHepsi(true)}>{l.length} sayımın hepsini göster</button>}
      </div>
      {acik && <SayimPenceresi id={acik} kapat={() => setAcik(undefined)} />}
    </Bolum>
  )
}

/** Kayıp bir sayımda fark edildiyse o sayımın bağlantısı. */
export function SayimBagi({ id }: { id: string }) {
  const { v } = useVeri()
  const [acik, setAcik] = useState(false)
  if (!v.gunluk.some((g) => g.id === id)) return <p className="text-yazi2">Sayımda fark edildi</p>
  return (
    <>
      <button type="button" className={`${BAG} min-h-11`} onClick={() => setAcik(true)}>Sayımda fark edildi</button>
      {acik && <SayimPenceresi id={id} kapat={() => setAcik(false)} />}
    </>
  )
}

// ---- Formda ----

export function SayimAlanlari({ kayit: g, degis }: { kayit: GunlukKaydi; degis: (p: Partial<GunlukKaydi> | ((g: GunlukKaydi) => Partial<GunlukKaydi>)) => void }) {
  const { v, ham } = useVeri()
  const acik = sayimTurleri(v.turler).map((t) => t.id)
  const kayitli = (g.sayimlar ?? []).map((s) => s.turId)
  // Sayımı sonradan kapatılan tür, eski kaydı düzenlerken yine görünür.
  const secenekler = [...new Set([...acik, ...(g.sayimTuru && g.sayimTuru !== AKVARYUM ? [g.sayimTuru] : [])])]
  const turAdi = (id: string) => ham.turler.find((t) => t.id === id)?.ad ?? 'Silinmiş tür'
  const turIds = g.sayimTuru === AKVARYUM ? [...new Set([...acik, ...kayitli])] : g.sayimTuru ? [g.sayimTuru] : []
  const otomatik = otomatikBaslik({ sayimTuru: g.sayimTuru, sayimNo: sayimNumarasi(v.gunluk, g.id, g.sayimTuru) }, ham.turler)
  const koy = (turId: string, p: Partial<TurSayimi>) =>
    degis((x) => {
      const l = x.sayimlar ?? []
      return { sayimlar: l.some((s) => s.turId === turId) ? l.map((s) => (s.turId === turId ? { ...s, ...p } : s)) : [...l, { turId, ...p }] }
    })
  return (
    <>
      <FormBolumu baslik="Sayım" aciklama="Saymadığın türü boş bırak. Hiç kalmadıysa 0 yaz.">
        <Alan etiket="Ne sayıldı" grup>
          <Secenekler zorunlu secenekler={{ ...Object.fromEntries(secenekler.map((id) => [id, turAdi(id)])), [AKVARYUM]: 'Akvaryum sayımı' }} deger={g.sayimTuru} degis={(sayimTuru) => degis({ sayimTuru })} />
        </Alan>
        {g.sayimTuru && <Alan etiket="Başlık"><MetinGir deger={g.baslik ?? otomatik} degis={(b) => degis({ baslik: b ?? '' })} maxLength={80} /></Alan>}
        {turIds.map((id) => <TurSayimiGir key={id} turId={id} kayit={g} degis={(p) => koy(id, p)} />)}
      </FormBolumu>
    </>
  )
}

function TurSayimiGir({ turId, kayit, degis }: { turId: string; kayit: GunlukKaydi; degis: (p: Partial<TurSayimi>) => void }) {
  const { v, ham } = useVeri()
  const tur = ham.turler.find((t) => t.id === turId)
  const s = turSayimi(kayit, turId) ?? { turId }
  const { sayimSatirlari, yalnizBuyuk } = turAyari(tur)
  const onceki = oncekiSayim(v.gunluk, kayit, turId)
  const yazili = s.satirlar ?? []
  // Kayıttaki satır, seçeneği sonradan silinse de formda kalır.
  const ayni = (x: SayimSecenegi, y: SayimSecenegi) => x.id === y.id || kucuk(x.ad) === kucuk(y.ad)
  const satirlar: SayimSatiri[] = [...sayimSatirlari.map((x) => ({ ...x, adet: yazili.find((y) => ayni(x, y))?.adet })), ...yazili.filter((y) => !sayimSatirlari.some((x) => ayni(x, y)))]
  const ad = sayilanAdi(tur)
  return (
    <div role="group" aria-label={ad} className="grid gap-4 rounded-2xl border border-cizgi p-4">
      <div>
        <h3 className="text-xl">{ad}</h3>
        {yalnizBuyuk && <p className="text-yazi2">Küçükleri sayma, hiçbir sayıya katılmazlar.</p>}
      </div>
      <Secenekler zorunlu secenekler={{ tek: 'Tek sayı', satir: 'Satırlara böl' }} deger={s.satirlar ? 'satir' : 'tek'} degis={(x) => (x === 'satir') !== !!s.satirlar && degis(x === 'satir' ? { satirlar: [], adet: undefined } : { satirlar: undefined, adet: sayimAdedi(s) })} />
      {!s.satirlar ? <Alan etiket="Adet"><SayiGir deger={s.adet} degis={(adet) => degis({ adet })} /></Alan> : satirlar.length ? (
        <>
          <div className="grid max-w-sm gap-2">
            {satirlar.map((x) => (
              <label key={x.id} className="grid grid-cols-[minmax(0,1fr)_7rem] items-center gap-3">
                <span className="flex min-w-0 items-center gap-2.5"><Nokta renk={x.renk} /> {x.ad}</span>
                <SayiGir deger={x.adet} degis={(adet) => degis({ satirlar: satirlar.map((y) => (y.id === x.id ? { ...y, adet } : y)) })} />
              </label>
            ))}
          </div>
          <p role="status" className="text-lg">Toplam: <strong className="font-semibold">{goster(sayimAdedi(s))}</strong></p>
        </>
      ) : <p className="text-yazi2">Bu türe henüz satır eklenmemiş. <a href="#/yonetim/gunluk-ayarlari" className="inline-flex min-h-11 items-center font-semibold text-vurgu underline underline-offset-4">Günlük ayarları</a>’ndan ekleyebilirsin, yazdıkların taslakta kalır.</p>}
      <Kutucuk etiket="Yaklaşık" deger={s.yaklasik} degis={(y) => degis({ yaklasik: y || undefined })} />
      {onceki && <p className="text-yazi2">{farkMetni(s, onceki) ?? `Önceki: ${adetYaz(onceki)}`}</p>}
    </div>
  )
}

/** Sayım karttaki sayıdan farklıysa ya da eski bir sayım değiştiyse ne yapılacağını sorar. Seçilmeden kaydedilmez. */
export function SayimKararPenceresi({ kayit, sorular, kaydet, mesgul, kapat }: { kayit: GunlukKaydi; sorular: SayimSorusu[]; kaydet: (k: SayimKararlari) => void; mesgul: boolean; kapat: () => void }) {
  const { v } = useVeri()
  const [kararlar, setKararlar] = useState<SayimKararlari>({})
  const durumlar = sorular.map((soru) => kararDurumu(v, kayit, soru, kararlar[soru.turId] ?? {}))
  return (
    <Pencere baslik="Kaydetmeden önce" kapat={kapat}>
      <div className="grid gap-6">
        {durumlar.map((d) => <SayimSor key={d.soru.turId} durum={d} degis={(p) => setKararlar((x) => ({ ...x, [d.soru.turId]: { ...x[d.soru.turId], ...p } }))} />)}
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" className="dugme dugme-cizgi" onClick={kapat}>Vazgeç</button>
          <button type="button" className="dugme dugme-ana" disabled={mesgul || durumlar.some((d) => !d.tamam)} onClick={() => kaydet(Object.fromEntries(durumlar.map((d) => [d.soru.turId, d.karar])))}>Kaydet</button>
        </div>
      </div>
    </Pencere>
  )
}

/** Verilen yanıta göre bir türde geriye ne sorulacağı. Bağlı kayıplar geri alınırsa fark yeniden hesaplanır. */
function kararDurumu(v: Veri, kayit: GunlukKaydi, soru: SayimSorusu, k: SayimKarari) {
  const geri = k.bagli === 'geri'
  const v2 = geri ? { ...v, gruplar: v.gruplar.map((g) => (soru.bagli.includes(g) ? parcaCikar(g, kayit.id) : g)) } : v
  const bagliBekliyor = soru.bagli.length > 0 && !k.bagli
  const fark = !bagliBekliyor && (soru.farkSor || geri) ? sayimFarki(v2, kayit, soru.turId) : undefined
  const gruplar = fark ? farkGruplari(v2, soru.turId) : []
  const adet = Math.abs(fark?.fark ?? 0)
  const islem: SayimIslemi | undefined = !fark ? undefined : !gruplar.length ? 'dokunma' : (k.islem ?? (turSayimi(kayit, soru.turId)?.yaklasik ? 'dokunma' : undefined))
  const dagilim = gruplar.length === 1 ? { [gruplar[0].id]: adet } : (k.dagilim ?? {})
  const dagitilan = gruplar.reduce((t, g) => t + (dagilim[g.id] ?? 0), 0)
  const tamam = !bagliBekliyor && (!fark || (!!islem && (islem === 'dokunma' || dagitilan === adet)))
  const karar: SayimKarari = { bagli: k.bagli, islem, azaldi: !!fark && fark.fark < 0, dagilim: islem && islem !== 'dokunma' ? Object.fromEntries(gruplar.map((g) => [g.id, dagilim[g.id]])) : undefined }
  return { soru, kayit, fark, gruplar, adet, islem, dagilim, dagitilan, tamam, karar }
}

function SayimSor({ durum: d, degis }: { durum: ReturnType<typeof kararDurumu>; degis: (p: Partial<SayimKarari>) => void }) {
  const { v } = useVeri()
  const tur = v.turler.find((t) => t.id === d.soru.turId)
  const s = turSayimi(d.kayit, d.soru.turId)
  const islemler: Partial<Record<SayimIslemi, string>> = !d.fark ? {}
    : d.fark.kart === undefined ? { duzelt: 'Sayıyı karta yaz' }
      : d.fark.fark < 0 ? { kayip: 'Kayıp olarak işle', duzelt: 'Yalnızca sayıyı düzelt' }
        : { ...(!d.gruplar.every(sayisiYok) && { yavru: turAyari(tur).yalnizBuyuk ? 'Büyüyen yavru olarak ekle' : 'Yavru olarak ekle' }), duzelt: 'Yalnızca sayıyı düzelt' }
  return (
    <section aria-label={sayilanAdi(tur)} className="grid gap-4 border-b border-cizgi pb-6 last-of-type:border-0 last-of-type:pb-0">
      <h3 className="text-xl">{sayilanAdi(tur)}</h3>
      {d.soru.bagli.length > 0 && (
        <Alan etiket="Bu sayımla işlenenler" ipucu="Geri alırsan sayı eski hâline döner. Kalırsa tarihi sayımın tarihi olur." grup>
          <ul>{d.soru.bagli.map((g) => <li key={g.id}>{kartAdi(g, v.turler)}: {parcaYaz(bagliParca(g, d.kayit.id)!)}</li>)}</ul>
          <Secenekler zorunlu secenekler={{ geri: 'Geri al', kalsin: 'Kalsın' }} deger={d.karar.bagli} degis={(bagli) => degis({ bagli, islem: undefined, dagilim: undefined })} />
        </Alan>
      )}
      {d.fark && s && (
        <>
          <p>Kartta {goster(d.fark.kart)}, sayımda {adetYaz(s)}.{d.fark.kart !== undefined && <> Fark: <strong className="font-semibold">{farkYaz(d.fark.fark)}</strong></>}</p>
          {d.gruplar.length ? (
            <Alan etiket="Ne yapılsın" grup>
              <Secenekler zorunlu secenekler={{ ...islemler, dokunma: 'Dokunma' } as Record<SayimIslemi, string>} deger={d.islem} degis={(islem) => degis({ islem })} />
              {d.islem === 'kayip' && <span className="text-[0.95rem] text-yazi2">Ölüm tarihi sayım tarihi, sebebi Bilinmiyor olur ve günlüğe ölüm kaydı düşer.</span>}
            </Alan>
          ) : <p className="text-yazi2">Bu türde yalnızca tekli kart var, bu yüzden sayı kendiliğinden değişmez. Ölen varsa kendi kartındaki “Vefat etti”yi kullan.</p>}
          {d.gruplar.length > 1 && d.islem && d.islem !== 'dokunma' && (
            <div className="grid gap-3">
              <p>Hangi gruba kaç tane? <span className="text-yazi2">{d.dagitilan} / {d.adet}</span></p>
              {d.gruplar.map((g) => (
                <label key={g.id} className="grid grid-cols-[minmax(0,1fr)_7rem] items-center gap-3">
                  <span className="min-w-0">{kartAdi(g, v.turler)} <span className="text-yazi2">({goster(grupSayisi(g))} adet)</span></span>
                  <SayiGir deger={d.dagilim[g.id]} degis={(n) => degis({ dagilim: { ...d.dagilim, [g.id]: n } })} />
                </label>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}
