import { Search } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, useParams } from 'react-router'
import { grupBitti, grupGelisi, kayipSayisi } from '../alan/grup'
import { goster, kucuk, turkceSirala, turSayisi } from '../alan/kurallar'
import { ekleYolu, ogeAdi, type Oge } from '../alan/ogeler'
import { siraAnahtari } from '../alan/tarih'
import { gorunen, turAyari } from '../alan/turAyari'
import type { Grup, Kart } from '../alan/tipler'
import { Belir } from '../bilesenler/Belir'
import { KartIzgarasi } from '../bilesenler/CanliKarti'
import { BosDurum } from '../bilesenler/Durumlar'
import { Secenekler } from '../bilesenler/form'
import { useOturum } from '../giris/Oturum'
import { listeyiBelirt } from '../tasarim/gecis'
import { useVeri } from '../veri/Baglam'

const SIRALAMA = { yeni: 'En yeni gelen', eski: 'En eski gelen', ad: 'Ada göre' }
const EVRELER = [['yetiskin', 'Yetişkinler'], ['genc', 'Gençler'], ['yavru', 'Yavrular']] as const
const SUZGEC = { hepsi: 'Hepsi', erkek: 'Erkek', disi: 'Dişi', yavru: 'Yavru' }

export function Baliklar() {
  const { v } = useVeri()
  const { admin } = useOturum()
  const { turId } = useParams()
  const [ara, setAra] = useState('')
  const [sira, setSira] = useState<keyof typeof SIRALAMA>('yeni')
  const [suzgec, setSuzgec] = useState<keyof typeof SUZGEC>('hepsi')
  const liste = useRef<HTMLDivElement>(null)
  const cizilen = useRef(turId)
  useLayoutEffect(() => {
    if (cizilen.current === turId) return
    cizilen.current = turId
    listeyiBelirt(liste.current!)
  }, [turId])
  const turler = [...v.turler].sort((a, b) => a.sira - b.sira)
  const kelimeler = kucuk(ara).split(/\s+/).filter(Boolean)
  const araniyor = kelimeler.length > 0
  // Sayfa lepisteslerle açılır. Arama bütün türlere bakar, o sırada hiçbir tür seçili değildir.
  const tur = araniyor ? undefined : (turler.find((t) => t.id === turId) ?? turler.find((t) => t.id === 'lepistes') ?? turler[0])
  const lepistes = tur?.id === 'lepistes'

  const hepsi: Oge[] = [
    ...v.kartlar.map((kayit): Oge => ({ tablo: 'kartlar', kayit })),
    ...v.gruplar.map((kayit): Oge => ({ tablo: 'gruplar', kayit })),
  ]
  const turAdi = (id: string) => turler.find((t) => t.id === id)?.ad ?? ''
  const { alanlar } = turAyari(tur)
  const suzgecler = Object.fromEntries(Object.entries(SUZGEC).filter(([k]) => k === 'hepsi' || alanlar.includes(k === 'yavru' ? 'evre' : 'cinsiyet'))) as typeof SUZGEC
  const secilen = suzgec in suzgecler ? suzgec : 'hepsi'
  const gelis = (o: Oge) => siraAnahtari(o.tablo === 'gruplar' ? grupGelisi(o.kayit) : o.tablo === 'kartlar' ? o.kayit.gelisTarihi : undefined) || (o.kayit.olusturma ?? '').slice(0, 10)
  const uyan = hepsi
    .filter((o) => {
      if (o.tablo === 'bitkiler' || (tur && o.kayit.turId !== tur.id)) return false
      if (lepistes && secilen !== 'hepsi') {
        if (secilen === 'yavru' ? o.kayit.evre !== 'yavru' : o.tablo !== 'kartlar' || o.kayit.cinsiyet?.deger !== secilen) return false
      }
      const { cesit, renkDesen } = gorunen<Kart | Grup>(o.kayit, v.turler)
      const metin = kucuk([ogeAdi(o, v), turAdi(o.kayit.turId), cesit, renkDesen].join(' '))
      return kelimeler.every((k) => metin.includes(k))
    })
    .sort((a, b) =>
      sira === 'ad' ? turkceSirala(ogeAdi(a, v), ogeAdi(b, v))
        : (sira === 'yeni' ? -1 : 1) * (gelis(a).localeCompare(gelis(b)) || (a.kayit.olusturma ?? '').localeCompare(b.kayit.olusturma ?? '')))
  const yasayan = uyan.filter((o) => (o.tablo === 'gruplar' ? !grupBitti(o.kayit) : o.tablo === 'kartlar' && !o.kayit.vefat))
  // Kaybı olan grup, yaşayanları sürse de Anısına'da tek kartla durur.
  const anisina = uyan.filter((o) => (o.tablo === 'gruplar' ? kayipSayisi(o.kayit) > 0 : o.tablo === 'kartlar' && !!o.kayit.vefat))
  const turuyle = (id: string) => yasayan.filter((o) => o.tablo !== 'bitkiler' && o.kayit.turId === id)
  const suzuluyor = araniyor || (lepistes && secilen !== 'hepsi')

  return (
    <>
      <div className="kap pt-8 sm:pt-14">
        <h1 className="baslik-1">Balıklar</h1>

        <nav aria-label="Türler" className="mt-8">
          <ul className="flex flex-wrap gap-2">
            {turler.map((t) => (
              <li key={t.id}>
                <Link to={`/baliklar/${t.id}`} className="secenek" aria-current={tur === t ? 'page' : undefined} onClick={() => setAra('')}>
                  {t.cogul} <span className="opacity-75">{goster(turSayisi(v, t.id))}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {hepsi.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <label className="relative min-w-0 flex-[1_1_14rem]">
              <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-yazi2" />
              <input type="search" className="girdi pl-10.5!" placeholder="Bütün türlerde ara" aria-label="Kartlarda ara" value={ara} onChange={(e) => setAra(e.target.value)} />
            </label>
            <select className="girdi w-auto" aria-label="Sıralama" value={sira} onChange={(e) => setSira(e.target.value as typeof sira)}>
              {Object.entries(SIRALAMA).map(([k, ad]) => <option key={k} value={k}>{ad}</option>)}
            </select>
          </div>
        )}

        <div ref={liste} className="mt-10 flow-root min-h-dvh">
          {/* Süzgeç listenin içindedir: tür değişince üstteki satırlar yerinden oynamaz. */}
          {lepistes && hepsi.length > 0 && Object.keys(suzgecler).length > 1 && <div role="group" aria-label="Cinsiyet ve evre" className="-mt-5 mb-8"><Secenekler zorunlu secenekler={suzgecler} deger={secilen} degis={(s) => setSuzgec(s ?? 'hepsi')} /></div>}
          {yasayan.length ? (
            <div className="grid gap-16">
              {(tur ? [tur] : turler).map((t) => {
                const l = turuyle(t.id)
                if (!l.length) return null
                return (
                  <section key={t.id} aria-label={t.cogul}>
                    <h2 className="baslik-2 mb-7">{t.cogul}</h2>
                    {t.id === 'lepistes' && turAyari(t).alanlar.includes('evre') ? <EvreGruplari ogeler={l} /> : <KartIzgarasi ogeler={l} />}
                  </section>
                )
              })}
            </div>
          ) : suzuluyor ? (
            <BosDurum baslik="Aramana uyan kart yok">
              <button type="button" className="dugme dugme-cizgi mt-2" onClick={() => { setAra(''); setSuzgec('hepsi') }}>Aramayı temizle</button>
            </BosDurum>
          ) : (
            <BosDurum baslik={tur && hepsi.length ? `${tur.cogul} için henüz kart yok` : 'Akvaryum henüz boş'} metin={admin ? undefined : 'Eklenen canlılar burada görünür.'}>
              {admin && (
                <span className="mt-2 flex flex-wrap gap-3">
                  <Link to={`${ekleYolu('kartlar')}${tur ? `?tur=${tur.id}` : ''}`} className="dugme dugme-ana">{hepsi.length ? 'Kart ekle' : 'İlk balığını ekle'}</Link>
                  <Link to={`${ekleYolu('gruplar')}${tur ? `?tur=${tur.id}` : ''}`} className="dugme dugme-cizgi">Grup ekle</Link>
                </span>
              )}
            </BosDurum>
          )}
        </div>
      </div>

      <div className="anisina-bolum mt-24 pt-16 pb-8" style={{ '--ton': 'var(--t-gumus)' } as CSSProperties}>
        <Belir className="kap">
          <h2 className="baslik-2">Anısına</h2>
          <p className="mt-2 mb-10 max-w-prose text-yazi2">Bir zamanlar bu suda yaşayanlar.</p>
          {anisina.length ? <KartIzgarasi ogeler={anisina} anisina /> : <BosDurum baslik="Burada kimse yok" />}
        </Belir>
      </div>
    </>
  )
}

/** Lepistesler evrelerine göre ayrılır; evresi yazılmamış olan yetişkin sayılır. Boş başlık görünmez. */
function EvreGruplari({ ogeler }: { ogeler: Oge[] }) {
  return (
    <div className="grid gap-12">
      {EVRELER.map(([evre, ad]) => {
        const l = ogeler.filter((o) => o.tablo !== 'bitkiler' && (o.kayit.evre ?? 'yetiskin') === evre)
        return l.length > 0 && (
          <div key={evre}>
            <h3 className="mb-5 text-xl text-yazi2">{ad}</h3>
            <KartIzgarasi ogeler={l} />
          </div>
        )
      })}
    </div>
  )
}
