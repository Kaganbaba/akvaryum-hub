import { Plus } from 'lucide-react'
import { useState } from 'react'
import { kartAdi } from '../../alan/kurallar'
import { bekleyenYerler, yerBalikAdlari, yerBaliklari, yerEtiketi, yerSirasi, type Parca } from '../../alan/yer'
import { yeniKayit, type Yer } from '../../alan/tipler'
import { useCalistir } from '../../bilesenler/Bildirim'
import { BosDurum } from '../../bilesenler/Durumlar'
import { Alan, Kutucuk, MetinGir } from '../../bilesenler/form'
import { Pencere } from '../../bilesenler/Pencere'
import { useVeri } from '../../veri/Baglam'
import { Sayfa } from './Sayfa'

export function Yerler() {
  const { v, i } = useVeri()
  const calistir = useCalistir()
  const [acik, setAcik] = useState<Yer>()
  const bekleyen = bekleyenYerler(v)
  const ayni = bekleyen.filter((b) => b.parcalar.length > 1)
  const tek = bekleyen.filter((b) => b.parcalar.length === 1)
  const yerler = yerSirasi(v)
  return (
    <Sayfa baslik="Yerler" sag={<button type="button" className="dugme dugme-ana" onClick={() => setAcik({ ...yeniKayit(), ad: '' })}><Plus size={18} /> Yer ekle</button>}>
      {ayni.map((b) => <AyniMi key={b.parcalar.map((p) => p.kayitId + p.alimId).join()} ad={b.ad} parcalar={b.parcalar} />)}
      {tek.length > 0 && (
        <section className="mb-8 grid gap-3 rounded-2xl bg-yuzey2 p-5">
          <h2 className="text-xl">Henüz yer listesinde olmayanlar</h2>
          <p className="text-yazi2">Bunların her biri tek kayıtta yazıyor. Eklersen kartlarında basılabilir olur.</p>
          <ul>{tek.map((b) => <li key={b.parcalar[0].kayitId + b.parcalar[0].alimId}>{b.ad} <span className="text-yazi2">· {b.parcalar[0].ad}</span></li>)}</ul>
          <button type="button" className="dugme dugme-cizgi w-fit" onClick={() => calistir(() => i.yerBagla(tek), 'Yerler eklendi.')}>Hepsini ayrı yer olarak ekle</button>
        </section>
      )}
      {yerler.length ? (
        <ul className="border-b border-cizgi">
          {yerler.map((y) => (
            <li key={y.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-cizgi py-3">
              <span className="min-w-0 flex-[1_1_9rem]">
                <span className="block text-lg font-semibold">{y.ad}</span>
                <span className="block text-yazi2">{yerBalikAdlari(v, y.id, 12) || 'Henüz balık yok'}</span>
                {y.not && <span className="block text-[0.95rem] whitespace-pre-line text-yazi2">{y.not}</span>}
              </span>
              <span className="flex items-center gap-1">
                <button type="button" className="min-h-11 min-w-11 px-3 font-semibold text-vurgu" aria-label={`${y.ad}: düzenle`} onClick={() => setAcik(y)}>Düzenle</button>
                <button type="button" className="min-h-11 min-w-11 px-3 font-semibold text-tehlike" aria-label={`${y.ad}: sil`} onClick={() => calistir(() => i.sil('yerler', y.id), 'Çöp kutusuna taşındı.', { ad: 'Geri al', yap: () => void calistir(() => i.geriAl('yerler', y.id)) })}>Sil</button>
              </span>
            </li>
          ))}
        </ul>
      ) : !bekleyen.length && <BosDurum baslik="Henüz yer yok" metin="Kart ya da grup eklerken yazdığın yerler burada toplanır." />}
      {acik && <YerDuzenle key={acik.id} ilk={acik} kapat={() => setAcik(undefined)} />}
    </Sayfa>
  )
}

/** Aynı yazılmış eski yerler sorulmadan birleştirilmez. */
function AyniMi({ ad, parcalar }: { ad: string; parcalar: Parca[] }) {
  const { i } = useVeri()
  const calistir = useCalistir()
  const [haric, setHaric] = useState<Parca[]>([])
  const secili = parcalar.filter((p) => !haric.includes(p))
  return (
    <section role="group" aria-label={`${ad}: aynı yer mi?`} className="mb-8 grid gap-3 rounded-2xl bg-yuzey2 p-5">
      <h2 className="text-xl">Bunlar aynı yer mi?</h2>
      <p>“{ad}” {parcalar.length} kayıtta yazıyor. <span className="text-yazi2">Farklı bir yerden alınan varsa işaretini kaldır.</span></p>
      <div className="grid sm:grid-cols-2">
        {parcalar.map((p) => <Kutucuk key={p.kayitId + p.alimId} etiket={p.ad} deger={!haric.includes(p)} degis={(s) => setHaric(s ? haric.filter((x) => x !== p) : [...haric, p])} />)}
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="dugme dugme-ana" disabled={secili.length < 2} onClick={() => calistir(() => i.yerBagla([{ ad, parcalar: secili }]), 'Tek yer olarak eklendi.')}>{haric.length ? 'İşaretliler aynı yer' : 'Evet, aynı yer'}</button>
        <button type="button" className="dugme dugme-cizgi" onClick={() => calistir(() => i.yerBagla(parcalar.map((p) => ({ ad, parcalar: [p] }))), 'Ayrı yerler olarak eklendi.')}>Hayır, hepsi ayrı yer</button>
      </div>
    </section>
  )
}

const AYIR = 'ayir'

function YerDuzenle({ ilk, kapat }: { ilk: Yer; kapat: () => void }) {
  const { v, i } = useVeri()
  const calistir = useCalistir()
  const [y, setY] = useState(ilk)
  const [hedef, setHedef] = useState('')
  const kayitli = v.yerler.some((x) => x.id === ilk.id)
  const digerleri = yerSirasi(v).filter((x) => x.id !== ilk.id)
  const baliklar = yerBaliklari(v, ilk.id)
  const secenekler = digerleri.map((x) => <option key={x.id} value={x.id}>{yerEtiketi(v, x)}</option>)
  const hedefYer = digerleri.find((x) => x.id === hedef)
  return (
    <Pencere baslik={kayitli ? 'Yeri düzenle' : 'Yer ekle'} kapat={kapat}>
      <form className="grid gap-5" onSubmit={async (e) => {
        e.preventDefault()
        if (await calistir(() => i.yerKaydet(y), 'Kaydedildi.')) kapat()
      }}>
        <Alan etiket="Adı" ipucu={kayitli ? 'Bağlı bütün kartlarda değişir.' : 'Adres yazma, mağaza ya da kişi adı yeter.'}><MetinGir deger={y.ad} degis={(ad) => setY({ ...y, ad: ad ?? '' })} maxLength={80} /></Alan>
        <Alan etiket="Kısa not" ipucu="Kartlarda görünmez. Adres yazma."><MetinGir deger={y.not} degis={(not) => setY({ ...y, not })} maxLength={200} /></Alan>
        <button className="dugme dugme-ana justify-self-end">Kaydet</button>
      </form>
      {kayitli && baliklar.length > 0 && (
        <section className="mt-6 border-t border-cizgi pt-5">
          <h3 className="mb-2 text-xl">Buradan alınanlar</h3>
          <ul className="grid gap-3">
            {baliklar.map((o) => {
              if (o.tablo === 'bitkiler') return null
              const ad = kartAdi(o.kayit, v.turler)
              return (
                <li key={o.kayit.id} className="grid items-center gap-x-4 gap-y-1 sm:grid-cols-2">
                  <span>{ad}</span>
                  <select className="girdi" aria-label={`${ad}: başka yere taşı`} value="" onChange={(e) => calistir(() => i.yerTasi(o.kayit.id, ilk.id, e.target.value === AYIR ? undefined : e.target.value), `${ad} taşındı.`)}>
                    <option value="">Başka yere taşı</option>
                    {secenekler}
                    <option value={AYIR}>Aynı adla yeni bir yere ayır</option>
                  </select>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      {kayitli && digerleri.length > 0 && (
        <section className="mt-6 grid gap-3 border-t border-cizgi pt-5">
          <h3 className="text-xl">Başka bir yerle birleştir</h3>
          <select className="girdi" aria-label="Birleştirilecek yer" value={hedef} onChange={(e) => setHedef(e.target.value)}>
            <option value="">Yer seç</option>
            {secenekler}
          </select>
          {hedefYer && (
            <>
              <p className="text-yazi2">Buradaki balıklar “{yerEtiketi(v, hedefYer)}” yerine geçer, bu yer çöp kutusuna gider. Balıklar kendiliğinden geri ayrılmaz.</p>
              <button type="button" className="dugme dugme-cizgi w-fit" onClick={async () => (await calistir(() => i.yerBirlestir(ilk.id, hedefYer.id), 'Yerler birleştirildi.')) && kapat()}>Birleştir</button>
            </>
          )}
        </section>
      )}
    </Pencere>
  )
}
