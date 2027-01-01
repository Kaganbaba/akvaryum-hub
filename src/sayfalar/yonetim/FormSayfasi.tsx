import { ArrowLeft, CircleCheck, PencilLine } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { grupGelisi, grupHatalari } from '../../alan/grup'
import { esAdListesi, esIdleri, esTekrari, etiketSecimi, grupMetni, kartAdi, kartHatalari, katilimMetni, kayittakiFotolar, kucuk, saglikKayitlari, turkceSirala, yasBilgisi, yavrulari } from '../../alan/kurallar'
import { FORM_ADI, type FormluTablo } from '../../alan/ogeler'
import { sayimHatasi, sayimHazirla, sayimSorulari, type SayimSorusu } from '../../alan/sayim'
import { bugun, tarihYaz } from '../../alan/tarih'
import { yerEksik, YER_EKSIK } from '../../alan/yer'
import { gorunen, hatSecenekleri, turAyari } from '../../alan/turAyari'
import {
  BITKI_DURUM, CINSIYET, EVRE, GELIS, GUNLUK_TURU, HIZ, ISIK, KONUM, yeniKayit,
  type Bitki, type DisBalik, type Duyuru, type FotoRef, type Grup, type GunlukKaydi, type Kart, type Kayit, type SaglikKaydi, type Tablolar, type Yer,
} from '../../alan/tipler'
import { AkrabaGir, EsGir, YavruGir } from '../../bilesenler/Aile'
import { useCalistir } from '../../bilesenler/Bildirim'
import { BosDurum } from '../../bilesenler/Durumlar'
import { DuyuruAlanlari, GiristeGoster, type DuyuruMetni } from '../../bilesenler/Eylemler'
import { Alan, bosalt, FormBolumu, FotoGir, GaleriGir, KartSec, Kutucuk, MetinGir, SayiGir, Secenekler, TarihGir } from '../../bilesenler/form'
import { AlimGir } from '../../bilesenler/Grup'
import { SayimAlanlari, SayimKararPenceresi } from '../../bilesenler/Sayim'
import { YerGir } from '../../bilesenler/Yer'
import { SaglikAlanlari, SebepGir, yeniSaglik } from '../../bilesenler/Saglik'
import { useVeri } from '../../veri/Baglam'
import type { Yayin } from '../../veri/islemler'
import { useTaslak } from '../../veri/taslak'

interface FormProps<K extends Kayit> {
  ilk: K
  yeni: boolean
}

/** Bütün formların ortak davranışı: taslak, kaydetme, artık kullanılmayan fotoğrafların temizlenmesi. */
function useForm<K extends Kayit>(tablo: FormluTablo, { ilk, yeni }: FormProps<K>, donus: (k: K) => string) {
  type Durum = { kayit: K; yavruIds?: string[]; yeniYerler?: Yer[]; duyuruAcik?: boolean; duyuru?: DuyuruMetni; giristeGoster?: boolean; gunlukAcik?: boolean; esDegisim?: { ekle: string[]; cikar: string[] } }
  const { i } = useVeri()
  const git = useNavigate()
  const calistir = useCalistir()
  const [mesgul, setMesgul] = useState(false)
  const [hata, setHata] = useState('')
  const t = useTaslak<Durum>(`${tablo}.${yeni ? 'yeni' : ilk.id}`, { kayit: ilk }, yeni ? undefined : ilk.guncelleme)
  const { kayit } = t.deger
  const gorulen = useRef(new Set<string>())
  kayittakiFotolar(kayit).forEach((f) => gorulen.current.add(f))
  // Eksik düzeltilmeye başlanınca uyarı kalkar.
  useEffect(() => setHata(''), [t.deger])

  return {
    ...t,
    tablo,
    yeni,
    kayit,
    mesgul,
    hata,
    degis: (p: Partial<K> | ((k: K) => Partial<K>)) =>
      t.setDeger((d) => ({ ...d, kayit: { ...d.kayit, ...(typeof p === 'function' ? p(d.kayit) : p) } })),
    yeniYer: (y: Yer) => t.setDeger((d) => ({ ...d, yeniYerler: [...(d.yeniYerler ?? []), y] })),
    durum: (p: Partial<Durum>) => t.setDeger((d) => ({ ...d, ...p })),
    async kaydet(yap: () => Promise<void>, eksik?: string | false) {
      if (mesgul) return
      setHata(eksik || '')
      if (eksik) return
      setMesgul(true)
      if (await calistir(yap, 'Kaydedildi.')) {
        t.kapat()
        await i.fotolariTemizle([...gorulen.current]).catch(console.warn)
        git(donus(kayit), { replace: true })
      } else setMesgul(false)
    },
    async sifirla() {
      t.bastan()
      const eski = [...gorulen.current]
      gorulen.current.clear()
      await i.fotolariTemizle(eski).catch(console.warn)
    },
  }
}
type Form = Pick<ReturnType<typeof useForm>, 'taslaktan' | 'sakli' | 'sifirla' | 'mesgul' | 'hata' | 'yeni'>

function Kabuk({ baslik, form, kaydet, children }: { baslik: string; form: Form; kaydet: () => void; children: ReactNode }) {
  const git = useNavigate()
  return (
    <form
      className="kap pt-6 sm:pt-10"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        kaydet()
      }}
    >
      <button type="button" className="mb-4 -ml-2 flex min-h-11 items-center gap-2 px-2 text-yazi2 hover:text-yazi" onClick={() => git(-1)}><ArrowLeft size={18} /> Geri dön</button>
      <h1 className="baslik-1 mb-8">{baslik}</h1>
      {form.taslaktan && (
        <p className="mb-8 flex flex-wrap items-center justify-between gap-x-6 rounded-2xl bg-yuzey2 px-5 py-2.5">
          Yarım kalan taslağın açıldı.
          <button type="button" className="min-h-11 font-semibold text-vurgu" onClick={form.sifirla}>Baştan başla</button>
        </p>
      )}
      {children}
      <div className="form-altlik">
        <p role="alert" className="flex-1 text-tehlike empty:hidden">{form.hata}</p>
        {!form.hata && (
          <p className="flex flex-1 items-center gap-2 leading-snug whitespace-nowrap text-yazi2">
            {form.sakli ? <><CircleCheck size={20} strokeWidth={1.75} className="shrink-0 text-vurgu" /> Taslak kaydedildi</> : <><PencilLine size={20} strokeWidth={1.75} className="shrink-0" /> Henüz taslak yok</>}
          </p>
        )}
        <button className="dugme dugme-ana min-w-28 shrink-0" disabled={form.mesgul}>{form.mesgul ? 'Kaydediliyor' : 'Kaydet'}</button>
      </div>
    </form>
  )
}

function TurSec({ deger, degis }: { deger: string; degis: (id: string) => void }) {
  const { v } = useVeri()
  const turler = [...v.turler].sort((a, b) => a.sira - b.sira)
  return (
    <Alan etiket="Türü (zorunlu)" grup>
      <Secenekler zorunlu secenekler={Object.fromEntries(turler.map((t) => [t.id, t.ad]))} deger={deger} degis={(t) => degis(t ?? '')} />
    </Alan>
  )
}

const CESIT_ORNEGI: Record<string, string> = { lepistes: 'Örneğin Elektro Blue', copcu: 'Örneğin Altın, Tül ya da Panda', karides: 'Örneğin Kırmızı' }

/** Türün ayarında açık olan alanlar: kartta ve grupta aynıdır. */
function useTurAlanlari(k: Kart | Grup) {
  const tur = useVeri().v.turler.find((t) => t.id === k.turId)
  const { alanlar, cesitAdi } = turAyari(tur)
  const hatlar = hatSecenekleri(tur, k.hat)
  type Degis = (p: Partial<Pick<Kart, 'cesit' | 'evre' | 'renkDesen' | 'hat'>>) => void
  return {
    alanlar,
    cesit: (degis: Degis) => alanlar.includes('cesit') && (
      <Alan etiket={cesitAdi === 'Çeşidi' && alanlar.includes('hat') ? 'Çeşidi / hattı' : cesitAdi}><MetinGir deger={k.cesit} degis={(cesit) => degis({ cesit })} placeholder={CESIT_ORNEGI[k.turId]} /></Alan>
    ),
    evre: (degis: Degis) => alanlar.includes('evre') && <Alan etiket="Evresi" grup><Secenekler secenekler={EVRE} deger={k.evre} degis={(evre) => degis({ evre })} /></Alan>,
    ozellikler: (degis: Degis) => (alanlar.includes('renkDesen') || alanlar.includes('hat')) && (
      <FormBolumu baslik="Özellikler">
        {alanlar.includes('renkDesen') && <Alan etiket="Renk ve desen"><MetinGir uzun deger={k.renkDesen} degis={(renkDesen) => degis({ renkDesen })} placeholder="Örneğin yılan derisi desenli" /></Alan>}
        {alanlar.includes('hat') && (
          <Alan etiket="Hat türü" ipucu={hatlar.some((h) => h.id === 'ozel') ? `“${hatlar.find((h) => h.id === 'ozel')!.ad}”, kartın kapağında küçük bir yıldızla gösterilir.` : undefined} grup>
            <Secenekler secenekler={Object.fromEntries(hatlar.map((h) => [h.id, h.ad]))} deger={k.hat} degis={(hat) => degis({ hat })} />
          </Alan>
        )}
      </FormBolumu>
    ),
  }
}

interface YayinDurumu {
  duyuruAcik?: boolean
  duyuru?: DuyuruMetni
  giristeGoster?: boolean
  gunlukAcik?: boolean
}
function YayinBolumu({ form, otomatik, kapak, kartId }: { form: { deger: YayinDurumu; durum: (p: YayinDurumu) => void }; otomatik: DuyuruMetni; kapak?: FotoRef; kartId?: string }) {
  const d = form.deger
  return (
    <FormBolumu baslik="Paylaş" aciklama="İşaretlemezsen hiçbir şey yayınlanmaz.">
      <div className="grid gap-2">
        <Kutucuk etiket="Duyuru yayınla" deger={d.duyuruAcik} degis={(duyuruAcik) => form.durum({ duyuruAcik })} />
        {d.duyuruAcik && <DuyuruAlanlari deger={d.duyuru} otomatik={otomatik} degis={(duyuru) => form.durum({ duyuru })} giriste={d.giristeGoster} giristeDegis={(giristeGoster) => form.durum({ giristeGoster })} kapak={kapak} kartId={kartId} />}
        <Kutucuk etiket="Günlüğe ekle" deger={d.gunlukAcik} degis={(gunlukAcik) => form.durum({ gunlukAcik })} />
      </div>
    </FormBolumu>
  )
}

function KartFormu(p: FormProps<Kart>) {
  const { v, i } = useVeri()
  const form = useForm('kartlar', p, (k) => `/kart/${k.id}`)
  const { kayit: k, degis, deger: d } = form
  const ozel = useTurAlanlari(k)
  const dogum = k.gelis === 'dogum'
  const ayniTur = (x: Kart) => x.id !== k.id && x.turId === k.turId
  const ad = kartAdi(k, v.turler)
  const otomatik = katilimMetni(k, v.turler)
  const yas = yasBilgisi(k)
  const hastaliklar = saglikKayitlari(k)
  // Eski kısa sağlık notları ilk değişiklikte yeni biçime geçer.
  const hastalikDegis = (f: (l: SaglikKaydi[]) => SaglikKaydi[]) => degis((x) => ({ hastaliklar: f(saglikKayitlari(x)), saglik: undefined }))
  const kayitKoy = (id: string, s?: SaglikKaydi) => hastalikDegis((l) => (!s ? l.filter((x) => x.id !== id) : l.some((x) => x.id === id) ? l.map((x) => (x.id === id ? s : x)) : [...l, s]))
  const hasta = hastaliklar.some((s) => s.suruyor)

  // Form açıkken eş başka karttan eklenmiş olabilir: yalnızca burada eklenen ve çıkarılan değişir.
  const kayitliEsler = esIdleri(v.kartlar.find((x) => x.id === k.id) ?? k)
  const esler = [...new Set([...kayitliEsler, ...(d.esDegisim?.ekle ?? [])])].filter((x) => !d.esDegisim?.cikar.includes(x))

  const kaydet = () => {
    const yayin: Yayin = p.yeni && !k.vefat ? {
      duyuru: d.duyuruAcik ? { ...(d.duyuru ?? otomatik), giristeGoster: d.giristeGoster, kapak: k.gorsel ?? k.orijinal, kartId: k.id } : undefined,
      gunluk: d.gunlukAcik ? { tur: dogum ? 'yavru' : 'yeni', tarih: k.gelisTarihi ?? bugun(), metin: dogum ? `${ad} dünyaya geldi.` : `${ad} akvaryuma katıldı.`, kartIds: [k.id] } : undefined,
    } : {}
    const kart: Kart = {
      ...k, nereden: dogum ? p.ilk.nereden : k.nereden, hastaliklar: bosalt(hastaliklar.filter((s) => s.suruyor || !saglikBos(s))), saglik: undefined,
      esIds: bosalt(esler), esId: undefined, esAdlari: bosalt(esAdListesi(k).flatMap((y) => adliysa(y) ?? [])), esAd: undefined,
      anneAd: adliysa(k.anneAd), babaAd: adliysa(k.babaAd), yavruAdlari: bosalt((k.yavruAdlari ?? []).flatMap((y) => adliysa(y) ?? [])),
    }
    void form.kaydet(() => i.kartKaydet(kart, yayin, d.yavruIds, d.yeniYerler), [...kartHatalari(v.kartlar, kart), esTekrari(v.kartlar, kart), yerEksik(kart, p.ilk) ? YER_EKSIK : ''].join(' ').trim())
  }

  const vefatBolumu = k.vefat && (
    <FormBolumu baslik="Vefat" aciklama={p.yeni ? 'Kart doğrudan Anısına’ya gider, günlüğe yalnızca ölüm kaydı düşer.' : undefined}>
      <Alan etiket="Ölüm tarihi" grup><TarihGir deger={k.vefat.tarih} degis={(tarih) => degis({ vefat: { ...k.vefat, tarih } })} tahminli /></Alan>
      <SebepGir vefat={k.vefat} degis={(s) => degis((x) => ({ vefat: { ...x.vefat, ...s } }))} kayitlar={hastaliklar} kayitKoy={kayitKoy} />
    </FormBolumu>
  )

  return (
    <Kabuk baslik={p.yeni ? 'Kart ekle' : `${ad}: düzenle`} form={form} kaydet={kaydet}>
      <FormBolumu baslik="Kimlik" aciklama="Yalnızca tür zorunlu. Boş bıraktıkların kartta “-” görünür.">
        <TurSec deger={k.turId} degis={(turId) => degis({ turId })} />
        <Alan etiket="Adı"><MetinGir deger={k.ad} degis={(ad) => degis({ ad })} /></Alan>
        {ozel.cesit(degis)}
        {ozel.alanlar.includes('cinsiyet') && <Alan etiket="Cinsiyeti" grup>
          <Secenekler secenekler={CINSIYET} deger={k.cinsiyet?.deger} degis={(c) => degis({ cinsiyet: c && { ...k.cinsiyet, deger: c } })} />
          {k.cinsiyet && <Kutucuk etiket="Tahmini" deger={k.cinsiyet.tahmini} degis={(t) => degis({ cinsiyet: { ...k.cinsiyet!, tahmini: t || undefined } })} />}
        </Alan>}
        {ozel.evre(degis)}
        {p.yeni && (
          <Alan etiket="Durumu" grup>
            <Secenekler zorunlu secenekler={{ yasiyor: 'Yaşıyor', vefat: 'Vefat etti' }} deger={k.vefat ? 'vefat' : 'yasiyor'} degis={(s) => (s === 'vefat') !== !!k.vefat && degis({ vefat: s === 'vefat' ? { tarih: bugun() } : undefined })} />
          </Alan>
        )}
        {!k.vefat && (
          <Alan etiket="Yeni etiketi" ipucu="Otomatik: ilk 7 gün görünür. “Göster” 7 gün sonra kendiliğinden Otomatik’e döner." grup>
            <Secenekler zorunlu secenekler={{ otomatik: 'Otomatik', goster: 'Göster', gizle: 'Gizle' }} deger={etiketSecimi(k) ?? 'otomatik'} degis={(s) => s !== (etiketSecimi(k) ?? 'otomatik') && degis({ yeniEtiketi: s === 'goster' || s === 'gizle' ? { secim: s } : undefined })} />
          </Alan>
        )}
        {!(p.yeni && k.vefat) && <Kutucuk etiket="Ana Sayfa'da öne çıkar" deger={k.yildiz} degis={(y) => degis({ yildiz: y || undefined })} />}
      </FormBolumu>
      {p.yeni && vefatBolumu}

      <FormBolumu baslik="Fotoğraflar" aciklama="Konum dahil gizli bilgiler yüklerken silinir.">
        <Alan etiket="Kart görseli" ipucu="Kapakta görünen düzenlenmiş görsel, 4:3." grup><FotoGir deger={k.gorsel} degis={(gorsel) => degis({ gorsel })} oran43 yapayZeka /></Alan>
        <Alan etiket="Orijinal fotoğraf" ipucu="Gerçek çekim. Kartta “Orijinal fotoğraf” düğmesiyle açılır." grup><FotoGir deger={k.orijinal} degis={(orijinal) => degis({ orijinal })} tarihli /></Alan>
        <Alan etiket="Diğer fotoğraflar" grup>
          <GaleriGir deger={k.galeri} tarihli yapayZeka degis={(f) => degis((x) => ({ galeri: bosalt(f(x.galeri ?? [])) }))} />
        </Alan>
      </FormBolumu>

      <FormBolumu baslik="Geliş">
        <Alan etiket="Nasıl geldi" grup><Secenekler secenekler={GELIS} deger={k.gelis} degis={(gelis) => degis({ gelis })} /></Alan>
        <Alan etiket={dogum ? 'Doğum tarihi' : 'Alınma tarihi'} ipucu={k.gelisTarihi && k.gelis ? `${yas.ad}: ${yas.deger}` : 'Yalnızca ay ya da yıl da girebilirsin.'} grup>
          <TarihGir deger={k.gelisTarihi} degis={(gelisTarihi) => degis({ gelisTarihi })} tahminli />
          {!k.gelisTarihi && k.orijinal?.tarih && (
            <button type="button" className="min-h-11 w-fit text-left font-semibold text-vurgu" onClick={() => degis({ gelisTarihi: k.orijinal!.tarih })}>Fotoğrafın çekim tarihini kullan: {tarihYaz(k.orijinal.tarih)}</button>
          )}
        </Alan>
        {!dogum && <YerGir deger={k} degis={({ yerId, nereden }) => degis({ yerId, nereden })} yeniYerler={d.yeniYerler} yeniYer={form.yeniYer} />}
      </FormBolumu>

      {ozel.alanlar.includes('aile') && <FormBolumu baslik="Aile" aciklama={k.turId ? 'Kartı olan balığı seç ya da yalnızca adını yaz. Seçtiğin kartlar da kendiliğinden güncellenir.' : 'Önce türünü seç.'}>
        {(['anne', 'baba'] as const).map((kim) => (
          <AkrabaGir
            key={kim}
            etiket={`${dogum ? 'Tahmini ebeveyn: ' : ''}${kim === 'anne' ? 'Annesi' : 'Babası'}`}
            id={k[`${kim}Id`]}
            balik={k[`${kim}Ad`]}
            degis={(id, balik) => degis({ [`${kim}Id`]: id, [`${kim}Ad`]: balik })}
            uygun={(x) => ayniTur(x) && x.cinsiyet?.deger !== (kim === 'anne' ? 'erkek' : 'disi')}
            tahminli
            tahminiGelir={dogum}
          />
        ))}
        <EsGir
          idler={esler}
          idlerDegis={(l) => form.durum({ esDegisim: { ekle: l.filter((x) => !kayitliEsler.includes(x)), cikar: kayitliEsler.filter((x) => !l.includes(x)) } })}
          adlar={esAdListesi(k)}
          adlarDegis={(l) => degis({ esAdlari: bosalt(l), esAd: undefined })}
          uygun={ayniTur}
        />
        <YavruGir
          kart={k}
          esler={esler}
          idler={d.yavruIds ?? yavrulari(v.kartlar, k.id).map((x) => x.id)}
          idlerDegis={(yavruIds) => form.durum({ yavruIds })}
          adlar={k.yavruAdlari}
          adlarDegis={(l) => degis({ yavruAdlari: bosalt(l) })}
        />
      </FormBolumu>}

      {ozel.ozellikler(degis)}

      <FormBolumu baslik="Sağlık" aciklama="İyileşme tarihi girince balık yeniden “Sağlıklı” görünür.">
        {!k.vefat && (
          <Alan etiket="Sağlık durumu" grup>
            <Secenekler
              zorunlu
              secenekler={{ saglikli: 'Sağlıklı', hasta: 'Hasta' }}
              deger={hasta ? 'hasta' : 'saglikli'}
              degis={(s) => (s === 'hasta') !== hasta && hastalikDegis((l) =>
                s === 'hasta' ? [...l, yeniSaglik({ suruyor: true })]
                  : l.flatMap((x) => (!x.suruyor ? x : saglikBos(x) ? [] : { ...x, suruyor: undefined, iyilesme: bugun() })))}
            />
          </Alan>
        )}
        {hastaliklar.map((s) => (
          <details key={s.id} className="saglik-kaydi" open={!p.ilk.hastaliklar?.some((x) => x.id === s.id) && !s.id.startsWith('eski-')}>
            <summary>{s.baslik || 'Yeni kayıt'}{s.suruyor && !k.vefat && <span className="text-yazi2">Sürüyor</span>}</summary>
            <div className="grid gap-4 p-4">
              <SaglikAlanlari vefatla={k.vefat?.saglikId === s.id} deger={s} degis={(y) => hastalikDegis((l) => l.map((x) => (x.id === s.id ? { ...x, ...(typeof y === 'function' ? y(x) : y) } : x)))} />
              <button type="button" className="min-h-11 w-fit font-semibold text-tehlike" onClick={() => kayitKoy(s.id)}>Kaydı kaldır</button>
            </div>
          </details>
        ))}
        <button type="button" className="dugme dugme-cizgi w-fit" onClick={() => kayitKoy('', yeniSaglik())}>Geçmiş hastalık ekle</button>
      </FormBolumu>

      {!p.yeni && vefatBolumu}
      {p.yeni && !k.vefat && <YayinBolumu form={form} otomatik={otomatik} kapak={k.gorsel ?? k.orijinal} kartId={k.id} />}
    </Kabuk>
  )
}

const adliysa = (b?: DisBalik) => (b?.ad.trim() ? { ...b, ad: b.ad.trim() } : undefined)
const saglikBos = (s: SaglikKaydi) => !s.baslik.trim() && !s.aciklama && !s.belirtiler && !s.tedavi && !s.fotolar?.length

function GrupFormu(p: FormProps<Grup>) {
  const { v, i } = useVeri()
  const form = useForm('gruplar', p, (k) => `/kart/${k.id}`)
  const { kayit: g, degis, deger: d } = form
  const tekli = v.kartlar.filter((k) => k.turId === g.turId && !k.vefat).length
  const ozel = useTurAlanlari(g)
  const otomatik = grupMetni(g, v.turler)
  const kaydet = () =>
    form.kaydet(
      () => i.grupKaydet(g, p.yeni ? {
        duyuru: d.duyuruAcik ? { ...(d.duyuru ?? otomatik), giristeGoster: d.giristeGoster, kapak: g.gorsel, kartId: g.id } : undefined,
        gunluk: d.gunlukAcik ? { tur: g.evre === 'yavru' ? 'yavru' : 'yeni', tarih: grupGelisi(g) ?? bugun(), metin: `${otomatik.baslik}.` } : undefined,
      } : {}, d.yeniYerler),
      [...grupHatalari(g, v.yerler), (g.alimlar ?? []).some((a) => yerEksik(a, p.ilk.alimlar?.find((x) => x.id === a.id))) ? YER_EKSIK : ''].join(' ').trim(),
    )
  return (
    <Kabuk baslik={p.yeni ? 'Grup ekle' : `${kartAdi(g, v.turler)}: düzenle`} form={form} kaydet={kaydet}>
      <FormBolumu baslik="Grup" aciklama="Neon ve karides gibi tek tek izlemediğin canlılar için.">
        <TurSec deger={g.turId} degis={(turId) => degis({ turId })} />
        <Alan etiket="Adı"><MetinGir deger={g.ad} degis={(ad) => degis({ ad })} /></Alan>
        {ozel.cesit(degis)}
        {ozel.evre(degis)}
      </FormBolumu>
      <FormBolumu baslik="Nereden alındı" aciklama={tekli ? `Toplam kendiliğinden hesaplanır. Bu türde ${tekli} tekli kart var, onları adetlere katma.` : 'Toplam kendiliğinden hesaplanır. Ölenleri buradan düşme, karttaki “Vefat etti”yi kullan.'}>
        <AlimGir grup={g} degis={(alimlar) => degis({ alimlar })} duzeltmeKaldir={() => degis({ duzeltmeler: undefined })} yeniYerler={d.yeniYerler} yeniYer={form.yeniYer} />
      </FormBolumu>
      {ozel.ozellikler(degis)}
      <FormBolumu baslik="Ayrıntılar">
        <Alan etiket="Fotoğraf" grup><FotoGir deger={g.gorsel} degis={(gorsel) => degis({ gorsel })} oran43 yapayZeka /></Alan>
        <Alan etiket="Not"><MetinGir uzun deger={g.not} degis={(not) => degis({ not })} /></Alan>
      </FormBolumu>
      {p.yeni && <YayinBolumu form={form} otomatik={otomatik} kapak={g.gorsel} kartId={g.id} />}
    </Kabuk>
  )
}

function BitkiFormu(p: FormProps<Bitki>) {
  const { i } = useVeri()
  const form = useForm('bitkiler', p, (k) => `/kart/${k.id}`)
  const { kayit: b, degis, deger: d } = form
  const otomatik = { baslik: `Akvaryuma yeni bir bitki dikildi: ${b.ad || 'yeni bitki'}`, metin: b.bilimselAd ?? '' }
  const kaydet = () =>
    form.kaydet(
      () => i.kaydet('bitkiler', { ...b, ad: b.ad.trim() }, p.yeni ? {
        duyuru: d.duyuruAcik ? { ...(d.duyuru ?? otomatik), giristeGoster: d.giristeGoster, kapak: b.gorsel } : undefined,
        gunluk: d.gunlukAcik ? { tur: 'bitki', tarih: b.eklenme ?? bugun(), metin: `${b.ad} eklendi.` } : undefined,
      } : {}),
      !b.ad.trim() && 'Bitkinin adını yazmalısın.',
    )
  return (
    <Kabuk baslik={p.yeni ? 'Bitki ekle' : `${b.ad || 'Bitki'}: düzenle`} form={form} kaydet={kaydet}>
      <FormBolumu baslik="Bitki">
        <Alan etiket="Adı (zorunlu)"><MetinGir deger={b.ad} degis={(ad) => degis({ ad: ad ?? '' })} required /></Alan>
        <Alan etiket="Bilimsel adı"><MetinGir deger={b.bilimselAd} degis={(bilimselAd) => degis({ bilimselAd })} /></Alan>
        <Alan etiket="Fotoğraf" grup><FotoGir deger={b.gorsel} degis={(gorsel) => degis({ gorsel })} oran43 yapayZeka /></Alan>
        <Alan etiket="Eklenme tarihi" grup><TarihGir deger={b.eklenme} degis={(eklenme) => degis({ eklenme })} tahminli /></Alan>
      </FormBolumu>
      <FormBolumu baslik="Bakım">
        <Alan etiket="Konumu" grup><Secenekler secenekler={KONUM} deger={b.konum} degis={(konum) => degis({ konum })} /></Alan>
        <Alan etiket="Işık ihtiyacı" grup><Secenekler secenekler={ISIK} deger={b.isik} degis={(isik) => degis({ isik })} /></Alan>
        <Alan etiket="Büyüme hızı" grup><Secenekler secenekler={HIZ} deger={b.hiz} degis={(hiz) => degis({ hiz })} /></Alan>
        <Alan etiket="Durumu" grup><Secenekler secenekler={BITKI_DURUM} deger={b.durum} degis={(durum) => degis({ durum })} /></Alan>
        <Alan etiket="Bakım notu"><MetinGir uzun deger={b.bakim} degis={(bakim) => degis({ bakim })} /></Alan>
      </FormBolumu>
      {p.yeni && <YayinBolumu form={form} otomatik={otomatik} kapak={b.gorsel} />}
    </Kabuk>
  )
}

function GunlukFormu(p: FormProps<GunlukKaydi>) {
  const { v, i } = useVeri()
  const form = useForm('gunluk', p, () => '/gunluk')
  const { kayit: g, degis } = form
  const [ara, setAra] = useState('')
  const [sorulan, setSorulan] = useState<{ kayit: GunlukKaydi; sorular: SayimSorusu[] }>()
  const sayim = g.tur === 'sayim'
  const secili = g.kartIds ?? []
  const hepsi: (Kart | Grup)[] = [...v.kartlar, ...v.gruplar]
  const kartlar = hepsi
    .filter((k) => secili.includes(k.id) || kucuk(`${k.ad ?? ''} ${gorunen(k, v.turler).cesit ?? ''} ${kartAdi(k, v.turler)}`).includes(kucuk(ara.trim())))
    .sort((a, b) => Number(secili.includes(b.id)) - Number(secili.includes(a.id)) || turkceSirala(kartAdi(a, v.turler), kartAdi(b, v.turler)))
  return (
    <Kabuk baslik={p.yeni ? 'Günlük ekle' : 'Günlük kaydını düzenle'} form={form}
      kaydet={() => {
        const kayit = sayimHazirla({ ...g, litre: g.tur === 'su' ? g.litre : undefined }, v)
        const hata = sayimHatasi(kayit)
        const sorular = hata ? [] : sayimSorulari(v, kayit, v.gunluk.find((x) => x.id === g.id))
        if (sorular.length) setSorulan({ kayit, sorular })
        else void form.kaydet(() => i.sayimKaydet(kayit), hata)
      }}>
      <FormBolumu baslik="Kayıt">
        <Alan etiket="Türü" grup><Secenekler zorunlu secenekler={GUNLUK_TURU} deger={g.tur} degis={(tur) => tur && degis({ tur })} /></Alan>
        {g.tur === 'olum' && p.yeni && <p className="rounded-2xl bg-yuzey2 p-4">Kartı ya da grubu olan bir balık öldüyse kartındaki “Vefat etti” düğmesini kullan. Bu kayıt o zaman kendiliğinden eklenir.</p>}
        <Alan etiket="Tarih" grup><TarihGir zorunlu deger={g.tarih} degis={(tarih) => tarih && degis({ tarih })} tahminli /></Alan>
        {g.tur === 'su' && <Alan etiket="Değişen su"><SayiGir birim="litre" deger={g.litre} degis={(litre) => degis({ litre })} /></Alan>}
        <Alan etiket={sayim ? 'Not' : 'Açıklama'}><MetinGir uzun deger={g.metin} degis={(metin) => degis({ metin })} /></Alan>
      </FormBolumu>
      {sayim && <SayimAlanlari kayit={g} degis={degis} />}
      <FormBolumu baslik="Fotoğraflar"><GaleriGir deger={g.fotolar} degis={(f) => degis((x) => ({ fotolar: bosalt(f(x.fotolar ?? [])) }))} /></FormBolumu>
      {!sayim && hepsi.length > 0 && (
        <FormBolumu baslik="İlgili balıklar">
          {hepsi.length > 8 && <input type="search" className="girdi" placeholder="Balık ara" aria-label="Balık ara" value={ara} onChange={(e) => setAra(e.target.value)} />}
          <div className="flex max-h-80 flex-wrap gap-2 overflow-y-auto p-0.5">
            {kartlar.map((k) => {
              const s = secili.includes(k.id)
              return <button key={k.id} type="button" className="secenek" aria-pressed={s} onClick={() => degis({ kartIds: bosalt(s ? secili.filter((x) => x !== k.id) : [...secili, k.id]) })}>{kartAdi(k, v.turler)}</button>
            })}
          </div>
        </FormBolumu>
      )}
      {sorulan && <SayimKararPenceresi {...sorulan} mesgul={form.mesgul} kapat={() => setSorulan(undefined)} kaydet={(kararlar) => form.kaydet(() => i.sayimKaydet(sorulan.kayit, kararlar))} />}
    </Kabuk>
  )
}

function DuyuruFormu(p: FormProps<Duyuru>) {
  const { i } = useVeri()
  const form = useForm('duyurular', p, () => '/duyurular')
  const { kayit: d, degis } = form
  return (
    <Kabuk baslik={p.yeni ? 'Duyuru yaz' : 'Duyuruyu düzenle'} form={form}
      kaydet={() => form.kaydet(() => i.kaydet('duyurular', d), !d.baslik.trim() && 'Bir başlık yazmalısın.')}>
      <FormBolumu baslik="Duyuru">
        <Alan etiket="Başlık (zorunlu)"><MetinGir deger={d.baslik} degis={(b) => degis({ baslik: b ?? '' })} required /></Alan>
        <Alan etiket="Metin"><MetinGir uzun deger={d.metin} degis={(metin) => degis({ metin })} /></Alan>
        <Alan etiket="Kapak görseli" grup><FotoGir deger={d.kapak} degis={(kapak?: FotoRef) => degis({ kapak })} oran43 /></Alan>
        <Alan etiket="İlgili kart"><KartSec deger={d.kartId} degis={(kartId) => degis({ kartId })} uygun={() => true} /></Alan>
        <div>
          <Kutucuk etiket="En üste sabitle" deger={d.sabit} degis={(s) => degis({ sabit: s || undefined })} />
          <GiristeGoster deger={d.giristeGoster} degis={(g) => degis({ giristeGoster: g || undefined })} duyuru={d} />
        </div>
      </FormBolumu>
    </Kabuk>
  )
}

export function FormSayfasi() {
  const { ad, id } = useParams()
  const [arama] = useSearchParams()
  const { v } = useVeri()
  const [bos] = useState(yeniKayit)
  const tablo = (Object.keys(FORM_ADI) as FormluTablo[]).find((t) => FORM_ADI[t] === ad)
  const mevcut = tablo && id ? (v[tablo] as Kayit[]).find((k) => k.id === id) : undefined
  // Kaydederken veri değişse de form ilk açıldığı kayıtla kalır.
  const [ilkMevcut] = useState(mevcut)
  if (!tablo || (id && !ilkMevcut)) return <div className="kap pt-14"><BosDurum baslik="Bu kayıt bulunamadı" metin="Silinmiş olabilir. Çöp kutusuna bakabilirsin." /></div>

  const yeni = !id
  const ilk = <T extends FormluTablo>(ek: Omit<Tablolar[T], keyof Kayit>) => (ilkMevcut ?? { ...bos, ...ek }) as Tablolar[T]
  const turId = v.turler.find((t) => t.id === arama.get('tur'))?.id ?? ''
  switch (tablo) {
    case 'kartlar': return <KartFormu yeni={yeni} ilk={ilk<'kartlar'>({ turId })} />
    case 'gruplar': return <GrupFormu yeni={yeni} ilk={ilk<'gruplar'>({ turId })} />
    case 'bitkiler': return <BitkiFormu yeni={yeni} ilk={ilk<'bitkiler'>({ ad: '' })} />
    case 'gunluk': return <GunlukFormu yeni={yeni} ilk={ilk<'gunluk'>({ tur: 'su', tarih: bugun() })} />
    case 'duyurular': return <DuyuruFormu yeni={yeni} ilk={ilk<'duyurular'>({ baslik: '' })} />
  }
}
