import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { kucuk } from '../../alan/kurallar'
import { sayilanAdi, sayimTurleri } from '../../alan/sayim'
import { turAyari } from '../../alan/turAyari'
import { yeniId, type SayimSecenegi, type Tur } from '../../alan/tipler'
import { useCalistir } from '../../bilesenler/Bildirim'
import { BosDurum } from '../../bilesenler/Durumlar'
import { FormBolumu, MetinGir } from '../../bilesenler/form'
import { useVeri } from '../../veri/Baglam'
import { Sayfa } from './Sayfa'

export function GunlukAyarlari() {
  const turler = sayimTurleri(useVeri().v.turler)
  return (
    <Sayfa baslik="Günlük ayarları">
      <p className="mb-8 max-w-prose text-yazi2">Sayımı satırlara bölerken çıkacak renk ya da çeşitler. Sildiğin satır eski sayımlarda durur. Hangi türlerde sayım yapılacağı <Link to="/yonetim/turler" className="inline-flex min-h-11 items-center font-semibold text-vurgu underline underline-offset-4">Türler</Link>’de seçilir.</p>
      {turler.length ? turler.map((t) => <Satirlar key={t.id} tur={t} />) : <BosDurum baslik="Sayımı açık tür yok" />}
    </Sayfa>
  )
}

function Satirlar({ tur }: { tur: Tur }) {
  const { i } = useVeri()
  const calistir = useCalistir()
  const kayitli = turAyari(tur).sayimSatirlari
  const [taslak, setTaslak] = useState<SayimSecenegi[]>()
  const l = taslak ?? kayitli
  const koy = (id: string, p: Partial<SayimSecenegi>) => setTaslak(l.map((x) => (x.id === id ? { ...x, ...p } : x)))
  const kaydet = async () => {
    const tamam = await calistir(async () => {
      const sayimSatirlari = l.map((x) => ({ ...x, ad: x.ad.trim() })).filter((x) => x.ad)
      if (new Set(sayimSatirlari.map((x) => kucuk(x.ad))).size < sayimSatirlari.length) throw new Error('Aynı satır iki kez yazılmış.')
      await i.kaydet('turler', { ...tur, sayimSatirlari })
    }, 'Kaydedildi.')
    if (tamam) setTaslak(undefined)
  }
  return (
    <FormBolumu baslik={sayilanAdi(tur)}>
      <div role="group" aria-label={`${tur.ad} satırları`} className="grid gap-3">
        {!l.length && <p className="text-yazi2">Henüz satır yok, tek sayı yazılır.</p>}
        {l.map((x, n) => (
          <div key={x.id} className="flex items-center gap-2">
            <input type="color" className="renk-gir" aria-label={`${x.ad || `${n + 1}. satır`}: renk`} value={x.renk ?? '#9aa5b1'} onChange={(e) => koy(x.id, { renk: e.target.value })} />
            <MetinGir aria-label={`${n + 1}. satır`} deger={x.ad} degis={(ad) => koy(x.id, { ad: ad ?? '' })} maxLength={30} />
            <button type="button" className="simge-dugme shrink-0" aria-label={`${x.ad || `${n + 1}. satır`}: sil`} onClick={() => setTaslak(l.filter((y) => y.id !== x.id))}><X size={18} /></button>
          </div>
        ))}
        <div className="flex flex-wrap gap-3">
          <button type="button" className="dugme dugme-cizgi" onClick={() => setTaslak([...l, { id: yeniId(), ad: '', renk: '#9aa5b1' }])}><Plus size={18} /> Satır ekle</button>
          <button type="button" className="dugme dugme-ana" disabled={!taslak} onClick={kaydet}>Kaydet</button>
        </div>
      </div>
    </FormBolumu>
  )
}
