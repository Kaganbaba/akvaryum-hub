import { ArrowDown, ArrowUp, ChevronRight, Download, Plus, Search, Undo2, Upload, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, Route, Routes, useParams } from 'react-router'
import { kisiAdi, yeniRenk } from '../../alan/kisi'
import { ALAN_SINIRI, alanYaz, cogulYap, copKalanGun, goster, kucuk, kullanilanAlan, toplamCanli, turkceSirala, turSayisi } from '../../alan/kurallar'
import { grupSayisi, kayipSayisi } from '../../alan/grup'
import { gunlukSirasi } from '../../alan/gunluk'
import { ekleYolu, ogeAdi, ogeGorseli, type FormluTablo, type Oge } from '../../alan/ogeler'
import { sayimBasligi } from '../../alan/sayim'
import { bugun, denBeri, isodan, siraAnahtari, tarihAnahtari, tarihSaatYaz, tarihYaz, type EsnekTarih } from '../../alan/tarih'
import { TUR_ALANLARI, turAyari } from '../../alan/turAyari'
import { GUNLUK_TURU, yeniId, yeniKayit, type FotoRef, type GunlukKaydi, type HatSecenegi, type Kayit, type Olay, type SiteAyarlari, type TabloAdi, type Tur, type TurAlani, type Veri } from '../../alan/tipler'
import { SITE } from '../../ayarlar/site'
import { giris } from '../../baglanti'
import { useCalistir } from '../../bilesenler/Bildirim'
import { DuzenleSil } from '../../bilesenler/CanliKarti'
import { BuyukSayi } from '../../bilesenler/BuyukSayi'
import { BosDurum } from '../../bilesenler/Durumlar'
import { EKLENEBILIR } from '../../bilesenler/EkleDugmesi'
import { Alan, FormBolumu, FotoGir, Kutucuk, MetinGir, Secenekler, TarihGir } from '../../bilesenler/form'
import { Foto } from '../../bilesenler/Foto'
import { KisiOnayi, KisiResmi, RolAdi, SonGiris, useKisiler, type Onay } from '../../bilesenler/Kisiler'
import { Pencere } from '../../bilesenler/Pencere'
import { useOturum } from '../../giris/Oturum'
import cizim from '../../varlik/lepistes-erkek.webp'
import { useVeri } from '../../veri/Baglam'
import { EN_FAZLA, kucult } from '../../veri/fotoIsle'
import { yedekCoz, yedekOlustur, yedekYukle, type CozulmusYedek } from '../../veri/yedek'
import { duyuruSirasi } from '../Duyurular'
import { bekleyenYerler } from '../../alan/yer'
import { FormSayfasi } from './FormSayfasi'
import { GunlukAyarlari } from './GunlukAyarlari'
import { Sayfa } from './Sayfa'
import { Yerler } from './Yerler'

const LISTELER: { yol: string; tablo: FormluTablo; ad: string }[] = [
  { yol: 'kartlar', tablo: 'kartlar', ad: 'Kartlar' },
  { yol: 'gruplar', tablo: 'gruplar', ad: 'Gruplar' },
  { yol: 'bitkiler', tablo: 'bitkiler', ad: 'Bitkiler' },
  { yol: 'gunluk', tablo: 'gunluk', ad: 'Günlük' },
  { yol: 'duyurular', tablo: 'duyurular', ad: 'Duyurular' },
]

function Ozet() {
  const { v, ham } = useVeri()
  const cop = copListesi(ham).length
  const soru = bekleyenYerler(v).length
  const satirlar: [string, string, string][] = [
    ...LISTELER.map((l): [string, string, string] => [`liste/${l.yol}`, l.ad, `${v[l.tablo].length} kayıt`]),
    ['turler', 'Türler', `${v.turler.length} tür`],
    ['gunluk-ayarlari', 'Günlük ayarları', 'Sayım satırları ve renkleri'],
    ['yerler', 'Yerler', `${v.yerler.length} yer${soru ? `, ${soru} eski yazı onayını bekliyor` : ''}`],
    ['ana-sayfa', 'Ana Sayfa', 'Kapak, hikâye, alt bilgi ve fotoğraf indirme'],
    ['kullanicilar', 'Kullanıcılar', 'Kişi ekle, çıkar ve rol ver'],
    ['cop', 'Çöp kutusu', cop ? `${cop} kayıt` : 'Boş'],
    ['yedek', 'Yedekleme', `Kullanılan alan: ${alanYaz(kullanilanAlan(ham))}`],
  ]
  return (
    <div className="kap pt-8 sm:pt-14">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h1 className="baslik-1">Yönetim</h1>
        <BuyukSayi sayi={toplamCanli(v)} ad="toplam canlı" />
      </div>
      <div className="mt-8 mb-12 flex flex-wrap gap-3">
        {EKLENEBILIR.map(({ tablo, ad, Simge }, n) => <Link key={tablo} to={ekleYolu(tablo)} className={`dugme ${n ? 'dugme-cizgi' : 'dugme-ana'}`}><Simge size={18} /> {ad}</Link>)}
      </div>
      <ul className="grid gap-x-12 border-b border-cizgi md:grid-cols-2">
        {satirlar.map(([yol, ad, alt]) => (
          <li key={yol} className="border-t border-cizgi">
            <Link to={`/yonetim/${yol}`} className="group flex min-h-18 items-center justify-between gap-4 py-4">
              <span><span className="block font-baslik text-xl font-medium transition-colors duration-250 group-hover:text-vurgu">{ad}</span><span className="text-yazi2">{alt}</span></span>
              <ChevronRight size={20} className="shrink-0 text-yazi2" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Her tür kaydın listede görünen adı, alt yazısı ve görseli. */
function satirBilgisi(tablo: TabloAdi, k: Kayit, v: Veri): { ad: string; alt: string; foto?: FotoRef; gorselli: boolean } {
  if (tablo === 'kartlar' || tablo === 'gruplar' || tablo === 'bitkiler') {
    const o = { tablo, kayit: k } as Oge
    const tur = o.tablo === 'bitkiler' ? 'Bitki' : (v.turler.find((t) => t.id === o.kayit.turId)?.ad ?? '-')
    const ek = o.tablo === 'kartlar' && o.kayit.vefat ? ', vefat etti' : o.tablo === 'gruplar' ? `, ${goster(grupSayisi(o.kayit))} adet${kayipSayisi(o.kayit) ? `, ${kayipSayisi(o.kayit)} kayıp` : ''}` : ''
    return { ad: ogeAdi(o, v), alt: tur + ek, foto: ogeGorseli(o), gorselli: true }
  }
  const x = k as Partial<{ tur: keyof typeof GUNLUK_TURU; tarih: EsnekTarih; metin: string; baslik: string; kapak: FotoRef; ad: string; fotolar: FotoRef[] }>
  const g = k as GunlukKaydi
  if (tablo === 'gunluk') return { ad: g.tur === 'sayim' ? sayimBasligi(g, v.turler) : GUNLUK_TURU[x.tur!], alt: [tarihYaz(x.tarih), x.metin].filter(Boolean).join(', '), foto: x.fotolar?.[0], gorselli: !!x.fotolar }
  if (tablo === 'duyurular') return { ad: x.baslik!, alt: tarihYaz(isodan(k.olusturma))!, foto: x.kapak, gorselli: !!x.kapak }
  return { ad: x.baslik ?? x.ad ?? '-', alt: tablo === 'olaylar' ? `Hikâye, ${tarihYaz(x.tarih)}` : 'Tür', gorselli: false }
}

function Satir({ tablo, kayit, alt, ek, children }: { tablo: TabloAdi; kayit: Kayit; alt?: string; ek?: string; children: ReactNode }) {
  const { ham } = useVeri()
  const b = satirBilgisi(tablo, kayit, ham)
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-cizgi py-3">
      {b.gorselli && <span className="kucuk-foto w-18 shrink-0"><Foto id={b.foto?.fotoId} alt="" /></span>}
      <span className="min-w-0 flex-[1_1_9rem]"><span className="line-clamp-2 text-lg font-semibold">{b.ad}</span><span className="line-clamp-1 text-yazi2">{alt ?? b.alt}</span>{ek && <span className="block text-[0.95rem] text-yazi2">{ek}</span>}</span>
      <span className="flex items-center gap-1">{children}</span>
    </li>
  )
}

const KART_SIRASI = { ad: 'Ada göre', yeni: 'En yeni eklenen', eski: 'En eski eklenen' }

function Liste() {
  const { yol } = useParams()
  const { v } = useVeri()
  const { ana } = useOturum()
  const [sira, setSira] = useState<keyof typeof KART_SIRASI>('ad')
  const [ara, setAra] = useState('')
  const l = LISTELER.find((x) => x.yol === yol)
  if (!l) return <Bulunamadi />
  const { tablo, ad } = l
  const kartli = ana && ['kartlar', 'gruplar', 'bitkiler'].includes(tablo)
  const hepsi: Kayit[] =
    tablo === 'gunluk' ? gunlukSirasi(v.gunluk)
      : tablo === 'duyurular' ? duyuruSirasi(v.duyurular)
        : [...(v[tablo] as Kayit[])].sort((a, b) => turkceSirala(satirBilgisi(tablo, a, v).ad, satirBilgisi(tablo, b, v).ad))
  if (kartli && sira !== 'ad') hepsi.sort((a, b) => (sira === 'yeni' ? -1 : 1) * (a.olusturma ?? '').localeCompare(b.olusturma ?? ''))
  const liste = hepsi.filter((k) => {
    const b = satirBilgisi(tablo, k, v)
    return kucuk(`${b.ad} ${b.alt}`).includes(kucuk(ara.trim()))
  })
  const ekle = EKLENEBILIR.find((e) => e.tablo === tablo)!
  return (
    <Sayfa baslik={ad} sag={<Link to={ekleYolu(tablo)} className="dugme dugme-ana"><Plus size={18} /> {ekle.ad}</Link>}>
      {(hepsi.length > 6 || (kartli && hepsi.length > 1)) && <div className="mb-6 flex flex-wrap gap-3">
      {hepsi.length > 6 && (
        <label className="relative block max-w-md flex-[1_1_14rem]">
          <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-yazi2" />
          <input type="search" className="girdi pl-10.5!" placeholder="Ara" aria-label={`${ad} içinde ara`} value={ara} onChange={(e) => setAra(e.target.value)} />
        </label>
      )}
      {kartli && hepsi.length > 1 && (
        <select className="girdi w-auto!" aria-label="Sıralama" value={sira} onChange={(e) => setSira(e.target.value as typeof sira)}>
          {Object.entries(KART_SIRASI).map(([k, a]) => <option key={k} value={k}>{a}</option>)}
        </select>
      )}
      </div>}
      {liste.length ? (
        <ul className="border-b border-cizgi">
          {liste.map((k) => <Satir key={k.id} tablo={tablo} kayit={k} ek={kartli ? `Eklendi: ${k.olusturma ? tarihSaatYaz(k.olusturma) : '-'}` : undefined}><DuzenleSil tablo={tablo} kayit={k as never} ad={satirBilgisi(tablo, k, v).ad} /></Satir>)}
        </ul>
      ) : <BosDurum baslik={ara ? 'Aramana uyan kayıt yok' : 'Henüz kayıt yok'} />}
    </Sayfa>
  )
}

/** Türün formda ve kartta göstereceği alanlar. */
function TurAlanlari({ tur, degis }: { tur: Tur; degis: (p: Partial<Tur>) => void }) {
  const { ham } = useVeri()
  const calistir = useCalistir()
  const { alanlar, sayim } = turAyari(tur)
  const hatlar = tur.hatlar ?? []
  const koy = (h: HatSecenegi) => degis({ hatlar: hatlar.map((x) => (x.id === h.id ? h : x)) })
  const cikar = (h: HatSecenegi) => calistir(async () => {
    const sayi = [...ham.kartlar, ...ham.gruplar].filter((k) => k.turId === tur.id && k.hat === h.id).length
    if (sayi) throw new Error(`“${h.ad}” ${sayi} kartta seçili (çöp kutusu dahil). Önce o kartlarda değiştir.`)
    degis({ hatlar: hatlar.filter((x) => x.id !== h.id) })
  })
  return (
    <>
      <Alan etiket="Görünecek alanlar" ipucu="Kapattığın alan formda ve kartta görünmez, yazılmış bilgi silinmez." grup>
        <div className="grid sm:grid-cols-2">
          {(Object.entries(TUR_ALANLARI) as [TurAlani, string][]).map(([a, ad]) => (
            <Kutucuk key={a} etiket={ad} deger={alanlar.includes(a)} degis={(acik) => degis({ alanlar: acik ? [...alanlar, a] : alanlar.filter((x) => x !== a) })} />
          ))}
        </div>
      </Alan>
      <Alan etiket="Sayım" ipucu="Açıksa günlükte bu türün sayımını yapabilirsin." grup><Kutucuk etiket="Sayım yapılır" deger={sayim} degis={(sayim) => degis({ sayim })} /></Alan>
      {alanlar.includes('cesit') && <Alan etiket="“Çeşidi” alanının adı" ipucu="Örneğin karideste “Renk”."><MetinGir deger={tur.cesitAdi} degis={(cesitAdi) => degis({ cesitAdi })} placeholder={TUR_ALANLARI.cesit} maxLength={30} /></Alan>}
      {alanlar.includes('hat') && (
        <Alan etiket="Hat türü seçenekleri" grup>
          {hatlar.map((h, n) => (
            <div key={h.id} className="flex items-center gap-1">
              <MetinGir aria-label={`${n + 1}. seçenek`} deger={h.ad} degis={(ad) => koy({ ...h, ad: ad ?? '' })} maxLength={30} />
              <button type="button" className="simge-dugme shrink-0" aria-label={`${h.ad || `${n + 1}. seçenek`}: kaldır`} onClick={() => cikar(h)}><X size={18} /></button>
            </div>
          ))}
          <button type="button" className="dugme dugme-cizgi w-fit" onClick={() => degis({ hatlar: [...hatlar, { id: yeniId(), ad: '' }] })}><Plus size={18} /> Seçenek ekle</button>
        </Alan>
      )}
    </>
  )
}

/** Sabit kurallar (yalnizBuyuk) türün kaydına yazılmaz. */
const kayitliAyar = (t: Tur) => {
  const { yalnizBuyuk: _, ...ayar } = turAyari(t)
  return ayar
}

function Turler() {
  const { v, ham, i } = useVeri()
  const calistir = useCalistir()
  const [duzenlenen, setDuzenlenen] = useState<Tur | null>(null)
  const turler = [...v.turler].sort((a, b) => a.sira - b.sira)
  const kullaniliyor = (t: Tur) => ham.kartlar.some((k) => k.turId === t.id) || ham.gruplar.some((g) => g.turId === t.id) || ham.gunluk.some((g) => g.sayimlar?.some((s) => s.turId === t.id))
  const tasi = (n: number, yon: number) =>
    calistir(async () => {
      const y = [...turler]
      ;[y[n], y[n + yon]] = [y[n + yon], y[n]]
      for (const [sira, t] of y.entries()) if (t.sira !== sira) await i.kaydet('turler', { ...t, sira })
    })
  const kaydet = async () => {
    const t = duzenlenen!
    const ad = t.ad.trim()
    const tamam = await calistir(async () => {
      if (!ad) throw new Error('Türün adını yazmalısın.')
      if (v.turler.some((x) => x.id !== t.id && kucuk(x.ad) === kucuk(ad))) throw new Error('Bu tür zaten var.')
      const hatlar = (t.hatlar ?? []).map((h) => ({ ...h, ad: h.ad.trim() })).filter((h) => h.ad)
      const silinenHat = turAyari(v.turler.find((x) => x.id === t.id)).hatlar.find((h) => !hatlar.some((y) => y.id === h.id) && [...ham.kartlar, ...ham.gruplar].some((k) => k.turId === t.id && k.hat === h.id))
      if (silinenHat) throw new Error(`“${silinenHat.ad}” bazı kartlarda seçili, adı boş bırakılamaz.`)
      if (new Set(hatlar.map((h) => kucuk(h.ad))).size < hatlar.length) throw new Error('Aynı hat türü iki kez yazılmış.')
      if (t.alanlar?.includes('hat') && !hatlar.length) throw new Error('Hat türü için en az bir seçenek yazmalısın.')
      await i.kaydet('turler', { ...t, ad, cogul: t.cogul.trim() || cogulYap(ad), cesitAdi: t.cesitAdi?.trim() || undefined, hatlar })
    }, 'Kaydedildi.')
    if (tamam) setDuzenlenen(null)
  }
  return (
    <Sayfa baslik="Türler" sag={<button type="button" className="dugme dugme-ana" onClick={() => setDuzenlenen({ ...yeniKayit(), ad: '', cogul: '', sira: Math.max(-1, ...turler.map((t) => t.sira)) + 1, alanlar: ['cesit', 'cinsiyet', 'evre', 'renkDesen'], hatlar: [] })}><Plus size={18} /> Tür ekle</button>}>
      <ul className="border-b border-cizgi">
        {turler.map((t, n) => (
          <Satir key={t.id} tablo="turler" kayit={t} alt={`Sayı: ${goster(turSayisi(v, t.id))}`}>
            <button type="button" className="simge-dugme disabled:opacity-30" aria-label={`${t.ad}: yukarı taşı`} disabled={!n} onClick={() => tasi(n, -1)}><ArrowUp size={18} /></button>
            <button type="button" className="simge-dugme disabled:opacity-30" aria-label={`${t.ad}: aşağı taşı`} disabled={n === turler.length - 1} onClick={() => tasi(n, 1)}><ArrowDown size={18} /></button>
            <button type="button" className="min-h-11 min-w-11 px-3 font-semibold text-vurgu" onClick={() => setDuzenlenen({ ...t, ...kayitliAyar(t) })}>Düzenle</button>
            <button
              type="button"
              className="min-h-11 min-w-11 px-3 font-semibold text-tehlike"
              onClick={() => calistir(async () => {
                if (kullaniliyor(t)) throw new Error(`${t.ad} türünde kart, grup ya da sayım var (çöp kutusu dahil). Önce onları kaldır.`)
                await i.sil('turler', t.id)
              }, 'Çöp kutusuna taşındı.', { ad: 'Geri al', yap: () => void calistir(() => i.geriAl('turler', t.id)) })}
            >Sil</button>
          </Satir>
        ))}
      </ul>
      {duzenlenen && (
        <Pencere baslik={v.turler.some((t) => t.id === duzenlenen.id) ? 'Türü düzenle' : 'Tür ekle'} kapat={() => setDuzenlenen(null)}>
          <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); void kaydet() }}>
            <Alan etiket="Adı"><MetinGir deger={duzenlenen.ad} degis={(ad) => setDuzenlenen({ ...duzenlenen, ad: ad ?? '' })} /></Alan>
            <Alan etiket="Çoğulu" ipucu="Boş bırakırsan kendiliğinden yazılır."><MetinGir deger={duzenlenen.cogul} degis={(c) => setDuzenlenen({ ...duzenlenen, cogul: c ?? '' })} placeholder={duzenlenen.ad && cogulYap(duzenlenen.ad)} /></Alan>
            <TurAlanlari tur={duzenlenen} degis={(p) => setDuzenlenen((t) => t && { ...t, ...p })} />
            <button className="dugme dugme-ana justify-self-end">Kaydet</button>
          </form>
        </Pencere>
      )}
    </Sayfa>
  )
}

function AnaSayfaAyari() {
  const { v, i } = useVeri()
  const calistir = useCalistir()
  const a = v.ayarlar[0]
  const [cumle, setCumle] = useState(a?.kapakCumlesi)
  const [hikaye, setHikaye] = useState(a?.hikaye)
  const [olay, setOlay] = useState<Olay | null>(null)
  const { kullanici } = useOturum()
  const [sahip, setSahip] = useState(a?.sahip ?? kullanici.ad)
  const [kurulus, setKurulus] = useState(a?.kurulus)
  const koy = (p: Partial<SiteAyarlari>, mesaj = 'Kaydedildi.') => calistir(() => i.kaydet('ayarlar', { ...(a ?? { ...yeniKayit(), id: 'site' }), ...p }), mesaj)
  const kapakTuru = a?.kapakTuru ?? 'cizim'
  const olaylar = [...v.olaylar].sort((x, y) => siraAnahtari(x.tarih).localeCompare(siraAnahtari(y.tarih)))
  return (
    <Sayfa baslik="Ana Sayfa">
      <FormBolumu baslik="Kapak" aciklama="Balık çizimi hep durur. Fotoğrafına yalnızca sen seçersen geçilir.">
        <Alan etiket="Kapak görseli" grup>
          <Secenekler zorunlu secenekler={{ cizim: 'Çizim', foto: 'Kendi fotoğrafım' }} deger={kapakTuru} degis={(kapakTuru) => koy({ kapakTuru })} />
        </Alan>
        {kapakTuru === 'cizim' ? (
          <div className="foto-kutu max-w-64"><img src={cizim} alt="Kapaktaki lepistes çizimi" /></div>
        ) : (
          <Alan etiket="Fotoğrafım" ipucu={a?.kapakFoto ? 'Çizime dönsen de fotoğrafın burada kalır.' : 'Fotoğraf seçene kadar kapakta çizim görünür. Siyah zeminli, 4:3 bir fotoğraf en iyi sonucu verir.'} grup>
            <FotoGir oran43 deger={a?.kapakFoto} degis={(kapakFoto) => koy({ kapakFoto })} />
          </Alan>
        )}
        <Alan etiket="Kapaktaki cümle"><MetinGir deger={cumle} degis={setCumle} placeholder={SITE.kapakCumlesi} maxLength={120} /></Alan>
        <button type="button" className="dugme dugme-ana w-fit" disabled={cumle === a?.kapakCumlesi} onClick={() => koy({ kapakCumlesi: cumle })}>Cümleyi kaydet</button>
      </FormBolumu>
      <FormBolumu baslik="Hikâye" aciklama="Akvaryumun kısa tarihçesi.">
        <Alan etiket="Metin"><MetinGir uzun deger={hikaye} degis={setHikaye} /></Alan>
        <button type="button" className="dugme dugme-ana w-fit" disabled={hikaye === a?.hikaye} onClick={() => koy({ hikaye })}>Hikâyeyi kaydet</button>
      </FormBolumu>
      <FormBolumu baslik="Önemli tarihler" aciklama="Hikâyenin altındaki zaman çizgisi.">
        {olaylar.length > 0 && (
          <ul className="border-b border-cizgi">
            {olaylar.map((o) => (
              <Satir key={o.id} tablo="olaylar" kayit={o} alt={tarihYaz(o.tarih)}>
                <button type="button" className="min-h-11 min-w-11 px-3 font-semibold text-vurgu" onClick={() => setOlay(o)}>Düzenle</button>
                <button type="button" className="min-h-11 min-w-11 px-3 font-semibold text-tehlike" onClick={() => calistir(() => i.sil('olaylar', o.id), 'Çöp kutusuna taşındı.', { ad: 'Geri al', yap: () => void calistir(() => i.geriAl('olaylar', o.id)) })}>Sil</button>
              </Satir>
            ))}
          </ul>
        )}
        <button type="button" className="dugme dugme-cizgi w-fit" onClick={() => setOlay({ ...yeniKayit(), tarih: bugun(), baslik: '' })}><Plus size={18} /> Tarih ekle</button>
      </FormBolumu>
      <FormBolumu baslik="Alt bilgi" aciklama="Bütün sayfaların en altında görünür. Giriş ekranında görünmez.">
        <Alan etiket="Ad soyad"><MetinGir deger={sahip} degis={setSahip} maxLength={80} /></Alan>
        <Alan etiket="Kuruluş" grup><TarihGir deger={kurulus} degis={setKurulus} /></Alan>
        <button type="button" className="dugme dugme-ana w-fit" disabled={sahip === a?.sahip && JSON.stringify(kurulus) === JSON.stringify(a?.kurulus)} onClick={() => koy({ sahip: sahip?.trim() || undefined, kurulus })}>Alt bilgiyi kaydet</button>
      </FormBolumu>
      <FormBolumu baslik="Fotoğraf indirme">
        <Kutucuk etiket="Kullanıcılar fotoğrafları indirebilsin" deger={!a?.indirmeKapali} degis={(acik) => koy({ indirmeKapali: !acik || undefined })} />
      </FormBolumu>
      {olay && (
        <Pencere baslik="Önemli tarih" kapat={() => setOlay(null)}>
          <form
            className="grid gap-5"
            onSubmit={async (e) => {
              e.preventDefault()
              const tamam = await calistir(async () => {
                if (!olay.baslik.trim()) throw new Error('Bir başlık yazmalısın.')
                await i.kaydet('olaylar', olay)
              }, 'Kaydedildi.')
              if (tamam) setOlay(null)
            }}
          >
            <Alan etiket="Tarih" grup><TarihGir zorunlu tahminli deger={olay.tarih} degis={(tarih) => tarih && setOlay({ ...olay, tarih })} /></Alan>
            <Alan etiket="Başlık"><MetinGir deger={olay.baslik} degis={(b) => setOlay({ ...olay, baslik: b ?? '' })} /></Alan>
            <Alan etiket="Açıklama"><MetinGir uzun deger={olay.metin} degis={(metin) => setOlay({ ...olay, metin })} /></Alan>
            <button className="dugme dugme-ana justify-self-end">Kaydet</button>
          </form>
        </Pencere>
      )}
    </Sayfa>
  )
}

const SIRALAR = { giris: 'Son giriş', ad: 'Ad' }

function Kullanicilar() {
  const { kullanici } = useOturum()
  const calistir = useCalistir()
  const { kisiler, hata } = useKisiler()
  const [sira, setSira] = useState<keyof typeof SIRALAR>('giris')
  const [yeni, setYeni] = useState('')
  const [mesgul, setMesgul] = useState(false)
  const [onay, setOnay] = useState<Onay | null>(null)

  // Hiç girmemiş olanlar en sonda durur.
  const liste = [...(kisiler ?? [])].sort((a, b) =>
    (sira === 'giris' ? (b.sonGiris ?? '').localeCompare(a.sonGiris ?? '') : 0) || turkceSirala(kisiAdi(a), kisiAdi(b)))
  return (
    <Sayfa baslik="Kullanıcılar">
      <FormBolumu baslik="Kişi ekle" aciklama="Siteye yalnızca bu listedekiler girebilir. Yeni eklenen herkes üyedir.">
        <form
          className="flex flex-wrap gap-3"
          onSubmit={async (e) => {
            e.preventDefault()
            setMesgul(true)
            if (await calistir(() => giris.kisiEkle(yeni, yeniRenk(kisiler!)), 'Kişi eklendi. Artık Google ile girebilir.')) setYeni('')
            setMesgul(false)
          }}
        >
          <input type="email" required className="girdi flex-[1_1_12rem]" aria-label="E-posta" placeholder="Google hesabının e-postası" autoComplete="off" value={yeni} onChange={(e) => setYeni(e.target.value)} />
          <button className="dugme dugme-ana" disabled={mesgul || !kisiler}>Ekle</button>
        </form>
      </FormBolumu>
      <FormBolumu baslik="İzinli kişiler" aciklama={kisiler && `${kisiler.length} kişi`}>
        {hata ? <p role="alert" className="text-tehlike">Liste açılamadı. Sayfayı yenile.</p> : !kisiler ? <p role="status" className="text-yazi2">Yükleniyor</p> : (
          <>
            <Alan etiket="Sıralama" grup><Secenekler zorunlu secenekler={SIRALAR} deger={sira} degis={(s) => s && setSira(s)} /></Alan>
            <ul className="border-b border-cizgi">
              {liste.map((k) => (
                <li key={k.eposta} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-cizgi py-4">
                  <div className="flex min-w-0 flex-[1_1_16rem] gap-4">
                    <KisiResmi kisi={k} />
                    <div className="min-w-0">
                    <p className="text-lg font-semibold wrap-anywhere">{kisiAdi(k)}{k.eposta === kullanici.eposta && ' (sen)'}</p>
                    {k.ad && <p className="text-yazi2 wrap-anywhere">{k.eposta}</p>}
                    <p className="text-yazi2"><RolAdi kisi={k} />{k.uyelik && `, ${denBeri(k.uyelik)}`}</p>
                    <p className="text-yazi2"><SonGiris kisi={k} /></p>
                    </div>
                  </div>
                  {!k.ana && k.eposta !== kullanici.eposta && (
                    <span className="-ml-3 flex items-center gap-1 sm:ml-0">
                      <button type="button" className="min-h-11 px-3 font-semibold text-vurgu" aria-label={`${kisiAdi(k)}: ${k.rol === 'admin' ? 'üye yap' : 'admin yap'}`} onClick={() => setOnay({ kisi: k, is: k.rol === 'admin' ? 'uye' : 'admin' })}>{k.rol === 'admin' ? 'Üye yap' : 'Admin yap'}</button>
                      <button type="button" className="min-h-11 px-3 font-semibold text-tehlike" aria-label={`${kisiAdi(k)}: çıkar`} onClick={() => setOnay({ kisi: k, is: 'cikar' })}>Çıkar</button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </FormBolumu>
      {onay && <KisiOnayi onay={onay} kapat={() => setOnay(null)} />}
    </Sayfa>
  )
}

const COP_ADI: Partial<Record<TabloAdi, string>> = { kartlar: 'Kart', gruplar: 'Grup', bitkiler: 'Bitki', gunluk: 'Günlük', duyurular: 'Duyuru', olaylar: 'Önemli tarih', turler: 'Tür', yerler: 'Yer' }
const copListesi = (ham: Veri) =>
  (Object.keys(COP_ADI) as TabloAdi[]).flatMap((tablo) => (ham[tablo] as Kayit[]).filter((k) => k.silindi).map((kayit) => ({ tablo, kayit }))).sort((a, b) => b.kayit.silindi!.localeCompare(a.kayit.silindi!))

function CopKutusu() {
  const { ham, i } = useVeri()
  const calistir = useCalistir()
  const [silinecek, setSilinecek] = useState<{ tablo: TabloAdi; kayit: Kayit } | null>(null)
  const liste = copListesi(ham)
  return (
    <Sayfa baslik="Çöp kutusu">
      <p className="mb-6 text-yazi2">Silinenler 30 gün burada durur, sonra tamamen kaldırılır.</p>
      {liste.length ? (
        <ul className="border-b border-cizgi">
          {liste.map(({ tablo, kayit }) => (
            <Satir key={kayit.id} tablo={tablo} kayit={kayit} alt={`${COP_ADI[tablo]}, ${Math.max(1, copKalanGun(kayit.silindi!))} gün kaldı`}>
              <button type="button" className="dugme dugme-cizgi" onClick={() => calistir(() => i.geriAl(tablo, kayit.id), 'Geri alındı.')}><Undo2 size={17} /> Geri al</button>
              <button type="button" className="min-h-11 min-w-11 px-3 font-semibold text-tehlike" onClick={() => setSilinecek({ tablo, kayit })}>Kalıcı sil</button>
            </Satir>
          ))}
        </ul>
      ) : <BosDurum baslik="Çöp kutusu boş" />}
      {silinecek && (
        <Pencere baslik="Kalıcı olarak sil" kapat={() => setSilinecek(null)}>
          <p className="mb-6">Bu kayıt ve yalnızca onun kullandığı fotoğraflar tamamen silinecek. Bu işlem geri alınamaz.</p>
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" className="dugme dugme-cizgi" onClick={() => setSilinecek(null)}>Vazgeç</button>
            <button type="button" className="dugme dugme-sil" onClick={async () => (await calistir(() => i.kaliciSil(silinecek.tablo, silinecek.kayit.id), 'Kalıcı olarak silindi.')) && setSilinecek(null)}>Kalıcı sil</button>
          </div>
        </Pencere>
      )}
    </Sayfa>
  )
}

function Yedekleme() {
  const { ham, depo, yenile } = useVeri()
  const calistir = useCalistir()
  const [mesgul, setMesgul] = useState('')
  const [yedek, setYedek] = useState<CozulmusYedek | null>(null)
  const [biten, setBiten] = useState('')
  const is = async (ad: string, yap: () => Promise<unknown>, tamam?: string) => {
    setMesgul(ad)
    const s = await calistir(yap, tamam)
    setMesgul('')
    return s
  }
  const indir = () =>
    is('indir', async () => {
      const b = await yedekOlustur(depo, ham)
      const a = document.createElement('a')
      a.href = URL.createObjectURL(b)
      a.download = `akvaryum-yedek-${tarihAnahtari(bugun())}.zip`
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
    }, 'Yedek indirildi.')
  const ozet = (v: Veri) => `${v.kartlar.length} kart, ${v.gruplar.length} grup, ${v.bitkiler.length} bitki, ${v.gunluk.length} günlük kaydı, ${v.duyurular.length} duyuru ve ${v.fotolar.length} fotoğraf`
  return (
    <Sayfa baslik="Yedekleme">
      <FormBolumu baslik="Yedek al" aciklama="Bütün kayıtlar ve fotoğraflar tek dosyada.">
        <p>Şu an {ozet(ham)} var. Ayda bir yedek al ve dosyayı güvenli bir yerde sakla.</p>
        <p>Kullanılan alan: {alanYaz(kullanilanAlan(ham))} / 1 GB (%{Math.max(1, Math.ceil((kullanilanAlan(ham) / ALAN_SINIRI) * 100))})</p>
        <button type="button" className="dugme dugme-ana w-fit" disabled={!!mesgul} onClick={indir}><Download size={18} /> {mesgul === 'indir' ? 'Hazırlanıyor' : 'Yedeği indir'}</button>
      </FormBolumu>
      <FormBolumu baslik="Geri yükle" aciklama="Şimdiki kayıtların yerine yedektekiler gelir.">
        <label className={`dugme dugme-cizgi w-fit cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-vurgu ${mesgul ? 'pointer-events-none opacity-55' : ''}`}>
          <Upload size={18} /> {mesgul === 'oku' ? 'Okunuyor' : 'Yedek dosyası seç'}
          <input type="file" accept=".zip,application/zip" className="sr-only" disabled={!!mesgul} onChange={(e) => {
            const d = e.target.files?.[0]
            e.target.value = ''
            if (d) void is('oku', async () => setYedek(await yedekCoz(d)))
          }} />
        </label>
      </FormBolumu>
      {yedek && (
        <Pencere baslik="Yedeği geri yükle" kapat={() => mesgul !== 'yukle' && setYedek(null)}>
          <div className="grid gap-4">
            <p>{tarihYaz(isodan(yedek.tarih))} tarihli yedekte {ozet(yedek.veri)} var.</p>
            <p><strong className="font-semibold">Şimdiki bütün kayıtların bununla değişecek</strong> ve bu geri alınamaz. Emin değilsen önce şimdiki hâlin yedeğini indir.</p>
            <div className="flex flex-wrap justify-end gap-3">
              <button type="button" className="dugme dugme-cizgi" disabled={!!mesgul} onClick={indir}><Download size={18} /> Önce yedek al</button>
              <button type="button" className="dugme dugme-sil" disabled={!!mesgul} onClick={async () => {
                if (await is('yukle', async () => { await yedekYukle(depo, yedek, { kucult, sinir: EN_FAZLA, ilerleme: (n, t) => setBiten(t ? ` (${n} / ${t} fotoğraf)` : '') }); await yenile() }, 'Yedek geri yüklendi.')) setYedek(null)
              }}>{mesgul === 'yukle' ? `Yükleniyor${biten}` : 'Değiştir ve yükle'}</button>
            </div>
          </div>
        </Pencere>
      )}
    </Sayfa>
  )
}

const Bulunamadi = () => <div className="kap pt-14"><BosDurum baslik="Bu sayfa bulunamadı" /></div>

export const Yonetim = () => (
  <Routes>
    <Route index element={<Ozet />} />
    <Route path="liste/:yol" element={<Liste />} />
    <Route path="ekle/:ad" element={<FormSayfasi />} />
    <Route path="duzenle/:ad/:id" element={<FormSayfasi />} />
    <Route path="turler" element={<Turler />} />
    <Route path="gunluk-ayarlari" element={<GunlukAyarlari />} />
    <Route path="yerler" element={<Yerler />} />
    <Route path="ana-sayfa" element={<AnaSayfaAyari />} />
    <Route path="kullanicilar" element={<Kullanicilar />} />
    <Route path="cop" element={<CopKutusu />} />
    <Route path="yedek" element={<Yedekleme />} />
    <Route path="*" element={<Bulunamadi />} />
  </Routes>
)
