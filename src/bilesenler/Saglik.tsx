import { ChevronRight, Pencil, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { dosyaAdi, goster, kartAdi, olumKaydi, saglikDurumu, saglikKayitlari, saglikSirasi, surenHastalik, tahminYaz } from '../alan/kurallar'
import { bugun, tarihYaz, type EsnekTarih } from '../alan/tarih'
import { yeniId, type Kart, type SaglikKaydi, type Vefat } from '../alan/tipler'
import { useOturum } from '../giris/Oturum'
import { useVeri } from '../veri/Baglam'
import { Alan as Bilgi, Alanlar, BAG, Bolum } from './bilgi'
import { useCalistir } from './Bildirim'
import { useBuyut } from './Buyutme'
import { Alan, bosalt, GaleriGir, Kutucuk, MetinGir, Secenekler, TarihGir } from './form'
import { Foto } from './Foto'
import { Pencere } from './Pencere'
import { Sure } from './Sure'

export const yeniSaglik = (ek: Partial<SaglikKaydi> = {}): SaglikKaydi => ({ id: yeniId(), baslik: '', baslangic: bugun(), ...ek })
const tamTarih = (t?: EsnekTarih) => tahminYaz(tarihYaz(t), t?.tahmini)

type Degis = (p: Partial<SaglikKaydi> | ((s: SaglikKaydi) => Partial<SaglikKaydi>)) => void

/** Hastalık bilgileri. `vefatla`: balık bundan öldüyse iyileşme sorulmaz. `kisa`: fotoğraf alanı gösterilmez. */
export function SaglikAlanlari({ deger: s, degis, vefatla, kisa }: { deger: SaglikKaydi; degis: Degis; vefatla?: boolean; kisa?: boolean }) {
  const metin = (etiket: string, alan: 'belirtiler' | 'tedavi', bayrak: 'belirtiBilinmiyor' | 'tedaviBilinmiyor') => (
    <Alan etiket={etiket} grup>
      {!s[bayrak] && <span className="grid [&>textarea]:min-h-20"><MetinGir uzun aria-label={etiket} deger={s[alan]} degis={(m) => degis({ [alan]: m })} /></span>}
      <Kutucuk etiket="Bilinmiyor" deger={s[bayrak]} degis={(b) => degis({ [bayrak]: b || undefined, ...(b && { [alan]: undefined }) })} />
    </Alan>
  )
  return (
    <div className="grid gap-5">
      <Alan etiket="Hastalığın adı"><MetinGir deger={s.baslik} degis={(b) => degis({ baslik: b ?? '' })} maxLength={80} placeholder="Örneğin beyaz benek" /></Alan>
      <Alan etiket="Başlangıç tarihi" grup><TarihGir deger={s.baslangic} degis={(baslangic) => degis({ baslangic })} tahminli /></Alan>
      {!vefatla && (
        <div>
          <Kutucuk etiket="Hastalık sürüyor" deger={s.suruyor} degis={(b) => degis({ suruyor: b || undefined, ...(b && { iyilesme: undefined }) })} />
          <Alan etiket="İyileşme tarihi" grup ipucu={s.suruyor ? 'Tarih girince balık yeniden “Sağlıklı” görünür.' : undefined}>
            <TarihGir deger={s.iyilesme} degis={(iyilesme) => degis({ iyilesme, ...(iyilesme && { suruyor: undefined }) })} tahminli />
          </Alan>
        </div>
      )}
      <Alan etiket="Açıklama"><MetinGir uzun deger={s.aciklama} degis={(aciklama) => degis({ aciklama })} /></Alan>
      {metin('Belirtiler', 'belirtiler', 'belirtiBilinmiyor')}
      {metin('Uygulanan tedavi', 'tedavi', 'tedaviBilinmiyor')}
      {!kisa && <Alan etiket="Hastalık fotoğrafları" grup><GaleriGir deger={s.fotolar} degis={(f) => degis((x) => ({ fotolar: bosalt(f(x.fotolar ?? [])) }))} /></Alan>}
    </div>
  )
}

const SEBEP = { bilinmiyor: 'Bilinmiyor', saglik: 'Sağlık sorununa bağla', elle: 'Elle yaz' }

/** Ölüm sebebi: bir sağlık kaydı, serbest metin ya da bilinmiyor. `kayitKoy` kaydı ekler ya da günceller, kaydın kendisi verilmezse siler. */
export function SebepGir({ vefat, degis, kayitlar, kayitKoy }: {
  vefat: Vefat
  degis: (p: Pick<Vefat, 'sebep' | 'saglikId'>) => void
  kayitlar: SaglikKaydi[]
  kayitKoy: (id: string, s?: SaglikKaydi) => void
}) {
  const bagli = kayitlar.find((s) => s.id === vefat.saglikId)
  const [secilen, setSecilen] = useState<keyof typeof SEBEP>()
  const [yeni, setYeni] = useState<string>()
  const tur = secilen ?? (bagli ? 'saglik' : vefat.sebep?.deger ? 'elle' : 'bilinmiyor')
  const tahmini = vefat.sebep?.tahmini
  const birak = (kalan?: string) => {
    if (yeni && yeni !== kalan && !kayitlar.find((s) => s.id === yeni)?.baslik.trim()) kayitKoy(yeni)
    setYeni(undefined)
  }
  const bagla = (s?: SaglikKaydi) => degis(s ? { saglikId: s.id, sebep: { deger: s.baslik, tahmini } } : { saglikId: undefined, sebep: undefined })
  return (
    <Alan etiket="Ölüm sebebi" grup>
      <Secenekler zorunlu secenekler={SEBEP} deger={tur} degis={(t) => {
        if (!t || t === tur) return
        birak()
        setSecilen(t)
        bagla()
      }} />
      {tur === 'elle' && <MetinGir aria-label="Sebep" deger={vefat.sebep?.deger} degis={(s) => degis({ saglikId: undefined, sebep: s ? { deger: s, tahmini } : undefined })} />}
      {tur === 'saglik' && (
        <div className="grid gap-3">
          {kayitlar.length > 0 && (
            <select className="girdi" aria-label="Sağlık kaydı" value={bagli?.id ?? ''} onChange={(e) => { birak(e.target.value); bagla(kayitlar.find((s) => s.id === e.target.value)) }}>
              <option value="">Kayıt seç</option>
              {saglikSirasi(kayitlar).map((s) => <option key={s.id} value={s.id}>{s.baslik || 'Yeni kayıt'}{s.baslangic ? `, ${tarihYaz(s.baslangic)}` : ''}</option>)}
            </select>
          )}
          {bagli && bagli.id === yeni ? (
            <div className="rounded-2xl border border-cizgi p-4">
              <SaglikAlanlari kisa vefatla deger={bagli} degis={(p) => {
                const s = { ...bagli, ...(typeof p === 'function' ? p(bagli) : p) }
                kayitKoy(s.id, s)
                bagla(s)
              }} />
            </div>
          ) : (
            <button type="button" className="dugme dugme-cizgi w-fit" onClick={() => {
              const s = yeniSaglik({ suruyor: true })
              kayitKoy(s.id, s)
              setYeni(s.id)
              bagla(s)
            }}><Plus size={18} /> Yeni sağlık kaydı ekle</button>
          )}
        </div>
      )}
      {vefat.sebep && <Kutucuk etiket="Tahmini" deger={tahmini} degis={(t) => degis({ saglikId: vefat.saglikId, sebep: { ...vefat.sebep!, tahmini: t || undefined } })} />}
    </Alan>
  )
}

/** Bir hastalığın ayrıntıları. Admin aynı pencerede düzenler. */
export function SaglikPenceresi({ kart, kayit, kapat: bitir }: { kart: Kart; kayit: SaglikKaydi; kapat: () => void }) {
  const { v, i } = useVeri()
  const { admin } = useOturum()
  const calistir = useCalistir()
  const buyut = useBuyut()
  const liste = saglikKayitlari(kart)
  const s = liste.find((x) => x.id === kayit.id)
  const [taslak, setTaslak] = useState<SaglikKaydi | undefined>(s ? undefined : kayit)
  const [siliniyor, setSiliniyor] = useState(false)
  const gorulen = useRef(new Set<string>())
  taslak?.fotolar?.forEach((f) => gorulen.current.add(f.fotoId))
  const vefatla = !!s && olumKaydi(kart)?.id === s.id
  // Kaydedilmeden vazgeçilen fotoğraflar yer kaplamasın.
  const temizle = () => void i.fotolariTemizle([...gorulen.current]).catch(console.warn)
  const kapat = () => {
    bitir()
    temizle()
  }
  const yaz = (hastaliklar: SaglikKaydi[], mesaj: string) => calistir(() => i.kartKaydet({ ...kart, hastaliklar }), mesaj)

  if (taslak)
    return (
      <Pencere baslik={s ? 'Sağlık kaydını düzenle' : 'Sağlık kaydı ekle'} kapat={kapat}>
        <SaglikAlanlari vefatla={vefatla} deger={taslak} degis={(p) => setTaslak((t) => t && { ...t, ...(typeof p === 'function' ? p(t) : p) })} />
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" className="dugme dugme-cizgi" onClick={() => { if (!s) return kapat(); setTaslak(undefined); temizle() }}>Vazgeç</button>
          <button type="button" className="dugme dugme-ana" onClick={async () => {
            if (!(await yaz(s ? liste.map((x) => (x.id === s.id ? taslak : x)) : [...liste, taslak], 'Kaydedildi.'))) return
            if (s) setTaslak(undefined)
            else bitir()
          }}>Kaydet</button>
        </div>
      </Pencere>
    )
  if (!s) return null
  return (
    <Pencere baslik={s.baslik} kapat={kapat}>
      <Alanlar>
        <Bilgi ad="Başlangıç tarihi">{tamTarih(s.baslangic)}</Bilgi>
        {vefatla
          ? <Bilgi ad="Sonuç">Vefatla sonuçlandı{kart.vefat?.tarih && `, ${tamTarih(kart.vefat.tarih)}`}</Bilgi>
          : <Bilgi ad="İyileşme tarihi">{s.suruyor && !kart.vefat ? 'Hastalık sürüyor' : tamTarih(s.iyilesme)}</Bilgi>}
        <Bilgi ad="Açıklama" genis>{s.aciklama}</Bilgi>
        <Bilgi ad="Belirtiler" genis>{s.belirtiBilinmiyor ? 'Bilinmiyor' : goster(s.belirtiler)}</Bilgi>
        <Bilgi ad="Uygulanan tedavi" genis>{s.tedaviBilinmiyor ? 'Bilinmiyor' : goster(s.tedavi)}</Bilgi>
      </Alanlar>
      {!!s.fotolar?.length && (
        <ul className="mt-5 flex flex-wrap gap-3">
          {s.fotolar.map((f, n) => (
            <li key={f.fotoId}>
              <button
                type="button"
                className="kucuk-foto w-32"
                aria-label={`${n + 1}. fotoğrafı büyüt`}
                onClick={() => buyut(s.fotolar!.map((x, m) => ({ fotoId: x.fotoId, alt: `${kartAdi(kart, v.turler)}, ${s.baslik}`, dosya: dosyaAdi(`${kartAdi(kart, v.turler)} ${s.baslik}`, x.tarih ?? s.baslangic, s.fotolar!.length > 1 ? String(m + 1) : '') })), n)}
              ><Foto id={f.fotoId} alt="" /></button>
            </li>
          ))}
        </ul>
      )}
      {admin && (
        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          {siliniyor ? (
            <>
              <span className="mr-auto">Bu kayıt silinsin mi?</span>
              <button type="button" className="dugme dugme-cizgi" onClick={() => setSiliniyor(false)}>Vazgeç</button>
              <button type="button" className="dugme dugme-sil" onClick={async () => (await yaz(liste.filter((x) => x.id !== s.id), 'Sağlık kaydı silindi.')) && bitir()}>Evet, sil</button>
            </>
          ) : (
            <>
              <button type="button" className="dugme dugme-sil" onClick={() => setSiliniyor(true)}>Sil</button>
              <button type="button" className="dugme dugme-cizgi" onClick={() => setTaslak(s)}><Pencil size={17} /> Düzenle</button>
            </>
          )}
        </div>
      )}
    </Pencere>
  )
}

export function SaglikBolumu({ kart, ac }: { kart: Kart; ac: (s: SaglikKaydi) => void }) {
  const { admin } = useOturum()
  const suren = !kart.vefat && surenHastalik(kart)
  const liste = saglikSirasi(saglikKayitlari(kart))
  return (
    <Bolum baslik="Sağlık">
      <dl className="grid min-w-0 gap-4">
        <Bilgi ad="Durumu">{suren ? <button type="button" className={BAG} onClick={() => ac(suren)}>Hasta</button> : saglikDurumu(kart)}</Bilgi>
        <Bilgi ad="Sağlık geçmişi">
          {liste.length > 0 && (
            <ul className="mt-1.5 border-b border-cizgi">
              {liste.map((s) => (
                <li key={s.id} className="border-t border-cizgi">
                  <button type="button" className="flex min-h-13 w-full items-center gap-3 py-2 text-left hover:text-vurgu" onClick={() => ac(s)}>
                    <span className="min-w-0 flex-1">{s.baslik}</span>
                    {(s.baslangic ?? s.iyilesme) && <span className="shrink-0 text-right text-base text-yazi2"><Sure sabit tarih={s.baslangic ?? s.iyilesme} /></span>}
                    <ChevronRight size={18} className="shrink-0 text-yazi2" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Bilgi>
        {admin && <div><button type="button" className="dugme dugme-cizgi" onClick={() => ac(yeniSaglik({ suruyor: !kart.vefat || undefined }))}><Plus size={18} /> Sağlık kaydı ekle</button></div>}
      </dl>
    </Bolum>
  )
}
