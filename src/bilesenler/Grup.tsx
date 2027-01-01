import { Plus, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { alimAdi, alimAyrintisi, alimKaybi, alimYaz, duzeltmeSayisi, grupAlimlari, grupBitti, grupSayisi, kayipSayisi, kayipSirasi } from '../alan/grup'
import { goster, kartAdi, sayilir, tahminYaz } from '../alan/kurallar'
import { farkYaz, sayilanAdi } from '../alan/sayim'
import { bugun } from '../alan/tarih'
import { hatAdi, gorunen, turAyari } from '../alan/turAyari'
import { EVRE, yeniId, type Alim, type Grup, type Kayip, type Yer } from '../alan/tipler'
import { useOturum } from '../giris/Oturum'
import { useVeri } from '../veri/Baglam'
import { YerBagi, YerGir } from './Yer'
import { Alan as Bilgi, Alanlar, BAG, Bolum } from './bilgi'
import { useCalistir } from './Bildirim'
import { Alan, Kutucuk, MetinGir, SayiGir, TarihGir } from './form'
import { Pencere } from './Pencere'
import { SayimBagi, SayimGecmisi, SonSayim } from './Sayim'
import { Sure } from './Sure'

// ---- Bilgi kartında ----

export function GrupBilgileri({ grup }: { grup: Grup }) {
  const { v, ham, i } = useVeri()
  const { admin } = useOturum()
  const calistir = useCalistir()
  const [mesgul, setMesgul] = useState(false)
  const tur = v.turler.find((t) => t.id === grup.turId)
  const { alanlar, cesitAdi, yalnizBuyuk: buyuk } = turAyari(tur)
  const g = gorunen(grup, v.turler)
  const alimlar = grupAlimlari(grup)
  const kayiplar = kayipSirasi(grup.kayiplar ?? [])
  return (
    <>
      <Bolum baslik="Grup">
        <Alanlar>
          <Bilgi ad="Türü">{tur?.ad}</Bilgi>
          <Bilgi ad="Adı">{g.ad}</Bilgi>
          <Bilgi ad={buyuk && sayilir(grup, v.turler) ? sayilanAdi(tur) : 'Toplam sayı'}>{goster(grupSayisi(grup))}{buyuk && !sayilir(grup, v.turler) && ' (küçük, sayıya katılmaz)'}</Bilgi>
          {alanlar.includes('cesit') && <Bilgi ad={cesitAdi}>{g.cesit}</Bilgi>}
          {alanlar.includes('evre') && <Bilgi ad="Evresi">{g.evre && EVRE[g.evre]}</Bilgi>}
          {alanlar.includes('renkDesen') && <Bilgi ad="Renk ve desen">{g.renkDesen}</Bilgi>}
          {alanlar.includes('hat') && <Bilgi ad="Hat türü">{hatAdi(v.turler, g)}</Bilgi>}
          {grupBitti(grup) && <Bilgi ad="Durumu">Hepsi vefat etti</Bilgi>}
          <SonSayim grup={grup} />
          {duzeltmeSayisi(grup) !== 0 && <Bilgi ad="Sayım düzeltmesi">{farkYaz(duzeltmeSayisi(grup))}</Bilgi>}
          <Bilgi ad="Not" genis>{g.not}</Bilgi>
        </Alanlar>
      </Bolum>
      <Bolum baslik="Nereden alındı">
        {alimlar.length ? (
          <ul className="border-b border-cizgi text-lg">
            {alimlar.map((a) => <li key={a.id} className="flex flex-wrap items-center gap-x-[0.35em] border-t border-cizgi">
                {a.yerId ? <YerBagi kayit={a} className={`${BAG} min-h-11 min-w-11`} /> : <span className="py-2.5">{alimAdi(a, [])}</span>}
                {alimAyrintisi(a) && <span className="py-2.5">· {alimAyrintisi(a)}</span>}
              </li>)}
          </ul>
        ) : <p className="text-lg">-</p>}
      </Bolum>
      <SayimGecmisi grup={grup} />
      {kayiplar.length > 0 && (
        <Bolum baslik="Kayıplar">
          <div className="min-w-0">
            <p className="mb-3 text-lg">Toplam {kayipSayisi(grup)} kayıp</p>
            <ul className="border-b border-cizgi">
              {kayiplar.map((k) => {
                const alim = alimlar.find((a) => a.id === k.alimId)
                return (
                  <li key={k.id} className="flex flex-wrap items-center justify-between gap-x-4 border-t border-cizgi py-2.5">
                    <div className="min-w-0">
                      <p className="text-lg">{k.adet} adet{k.tarih && <> · <Sure tarih={k.tarih} /></>}</p>
                      <p className="text-yazi2">Sebep: {k.sebep ? tahminYaz(k.sebep.deger, k.sebep.tahmini) : 'Bilinmiyor'}</p>
                      {k.sayimId && <SayimBagi id={k.sayimId} />}
                      {alim && <p className="text-yazi2">{alimYaz(alim, ham.yerler)}</p>}
                    </div>
                    {admin && (
                      <button type="button" className="dugme dugme-cizgi" disabled={mesgul} onClick={async () => {
                        setMesgul(true)
                        await calistir(() => i.kayipGeriAl(grup.id, k.id), 'Kayıp geri alındı.')
                        setMesgul(false)
                      }}><Undo2 size={17} /> Geri al</button>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </Bolum>
      )}
    </>
  )
}

export function GrupVefatPenceresi({ grup, kapat }: { grup: Grup; kapat: () => void }) {
  const { v, ham, i } = useVeri()
  const calistir = useCalistir()
  const [mesgul, setMesgul] = useState(false)
  const toplam = grupSayisi(grup)
  const [k, setK] = useState<Partial<Omit<Kayip, 'id'>>>({ adet: 1, tarih: bugun() })
  const alimlar = grupAlimlari(grup)
  const kaydet = async () => {
    setMesgul(true)
    let id: string | undefined
    const tamam = await calistir(
      async () => {
        id = await i.grupVefat(grup.id, { ...k, adet: k.adet ?? 0, sebep: k.sebep?.deger.trim() ? k.sebep : undefined })
      },
      'Kayıp eklendi.',
      { ad: 'Geri al', yap: () => void calistir(() => i.kayipGeriAl(grup.id, id!), 'Geri alındı.') },
    )
    setMesgul(false)
    if (tamam) kapat()
  }
  return (
    <Pencere baslik="Vefat etti" kapat={kapat}>
      <div className="grid gap-5">
        {toplam === undefined ? <p>Bu grubun adedi yazılmamış. Önce <strong className="font-semibold">Düzenle</strong> ile adedini yaz.</p> : (
          <>
            <p><strong className="font-semibold">{kartAdi(grup, v.turler)}</strong> grubunun sayısı azalacak ve günlüğe bir kayıt eklenecek. Kart yerinde kalır, hepsi ölürse yalnızca Anısına’da durur.</p>
            <Alan etiket="Kaç tanesi öldü" ipucu={`Grupta şu an ${toplam} adet var.`}><SayiGir deger={k.adet} degis={(adet) => setK((x) => ({ ...x, adet }))} /></Alan>
            <Alan etiket="Ölüm tarihi" grup><TarihGir deger={k.tarih} degis={(tarih) => setK((x) => ({ ...x, tarih }))} tahminli /></Alan>
            <div>
              <Alan etiket="Ölüm sebebi" ipucu="Bilmiyorsan boş bırak."><MetinGir deger={k.sebep?.deger} degis={(s) => setK((x) => ({ ...x, sebep: s ? { ...x.sebep, deger: s } : undefined }))} maxLength={200} /></Alan>
              {k.sebep && <Kutucuk etiket="Sebep tahmini" deger={k.sebep.tahmini} degis={(t) => setK((x) => ({ ...x, sebep: x.sebep && { ...x.sebep, tahmini: t || undefined } }))} />}
            </div>
            {alimlar.length > 1 && (
              <Alan etiket="Hangi alımdan">
                <select className="girdi" value={k.alimId ?? ''} onChange={(e) => setK((x) => ({ ...x, alimId: e.target.value || undefined }))}>
                  <option value="">Bilinmiyor</option>
                  {alimlar.map((a) => <option key={a.id} value={a.id} disabled={(a.adet ?? 0) <= alimKaybi(grup, a.id)}>{alimYaz(a, ham.yerler)}</option>)}
                </select>
              </Alan>
            )}
          </>
        )}
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" className="dugme dugme-cizgi" onClick={kapat}>{toplam === undefined ? 'Kapat' : 'Vazgeç'}</button>
          {toplam !== undefined && <button type="button" className="dugme dugme-ana" disabled={mesgul} onClick={kaydet}>Kaydet</button>}
        </div>
      </div>
    </Pencere>
  )
}

// ---- Formda ----

/** Alım satırları; toplam kendiliğinden hesaplanır. */
export function AlimGir({ grup, degis, duzeltmeKaldir, yeniYerler, yeniYer }: { grup: Grup; degis: (l: Alim[]) => void; duzeltmeKaldir: () => void; yeniYerler?: Yer[]; yeniYer: (y: Yer) => void }) {
  const kayitli = grupAlimlari(grup)
  const alimlar = kayitli.length ? kayitli : [{ id: grup.id } as Alim]
  const koy = (id: string, p: Partial<Alim>) => degis(alimlar.map((a) => (a.id === id ? { ...a, ...p } : a)))
  const kayip = kayipSayisi(grup)
  const duzeltme = duzeltmeSayisi(grup)
  return (
    <>
      {alimlar.map((a, n) => (
        <div key={a.id} role="group" aria-label={`${n + 1}. alım`} className="grid gap-4 rounded-2xl border border-cizgi p-4">
          {a.yavru ? <p className="font-semibold">Yavru <span className="font-normal text-yazi2">(sayımda eklendi)</span></p> : <YerGir deger={a} degis={({ yerId, nereden }) => koy(a.id, { yerId, nereden })} yeniYerler={yeniYerler} yeniYer={yeniYer} />}
          <Alan etiket="Adet"><SayiGir deger={a.adet} degis={(adet) => koy(a.id, { adet })} /></Alan>
          <Alan etiket={a.yavru ? 'Tarih' : 'Geliş tarihi'} grup><TarihGir deger={a.tarih} degis={(tarih) => koy(a.id, { tarih })} tahminli /></Alan>
          {alimKaybi(grup, a.id) > 0
            ? <p className="text-[0.95rem] text-yazi2">Bu alımdan {alimKaybi(grup, a.id)} kayıp yazılı, bu yüzden kaldırılamaz.</p>
            : alimlar.length > 1 && <button type="button" className="min-h-11 w-fit font-semibold text-tehlike" onClick={() => degis(alimlar.filter((x) => x.id !== a.id))}>Kaldır</button>}
        </div>
      ))}
      <button type="button" className="dugme dugme-cizgi w-fit" onClick={() => degis([...alimlar, { id: yeniId() }])}><Plus size={18} /> Alım ekle</button>
      {duzeltme !== 0 && (
        <p className="flex flex-wrap items-center gap-x-4">Sayımda yapılan düzeltme: {farkYaz(duzeltme)} <button type="button" className="min-h-11 font-semibold text-tehlike" onClick={duzeltmeKaldir}>Düzeltmeyi kaldır</button></p>
      )}
      <p role="status" className="text-lg">Toplam: <strong className="font-semibold">{goster(grupSayisi(grup))}</strong>{kayip > 0 && <span className="text-yazi2"> ({kayip} kayıp düşüldü)</span>}</p>
    </>
  )
}
