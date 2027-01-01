import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { degisiklikleriUygula, etkinVeri } from '../alan/kurallar'
import { saatiDenetle, saatiIzle, simdi } from '../alan/saat'
import { yeniKayit, type Degisiklik, type FotoRef, type Veri } from '../alan/tipler'
import { depo } from '../baglanti'
import { useOturum } from '../giris/Oturum'
import { HataDurumu } from '../bilesenler/Durumlar'
import type { Depo, FotoBoyu } from './depo'
import { fotoIsle, type Kirpma } from './fotoIsle'
import { islemlerOlustur, type Islemler } from './islemler'
import { taslakFotolari } from './taslak'

interface VeriBaglami {
  /** Çöp kutusundakiler hariç bütün kayıtlar. */
  v: Veri
  /** Çöp kutusu dahil. */
  ham: Veri
  i: Islemler
  depo: Depo
  fotoEkle(dosya: Blob, kirpma?: Kirpma): Promise<FotoRef>
  yenile(): Promise<void>
}
const Baglam = createContext<VeriBaglami | null>(null)
export const useVeri = () => useContext(Baglam)!

export function VeriSaglayici({ children }: { children: ReactNode }) {
  const { admin, okundu } = useOturum()
  const [ham, setHam] = useState<Veri | null>(null)
  const [hata, setHata] = useState<string>()
  const son = useRef<Veri>(null!)

  const araclar = useMemo(() => {
    const koy = (v: Veri) => {
      son.current = v
      setHam(v)
    }
    const yazildi = (d: Degisiklik[]) => koy(degisiklikleriUygula(son.current, d))
    return {
      i: islemlerOlustur({ depo, oku: () => son.current, yazildi, taslakFotolari, duyuruldu: (id) => okundu([id]) }),
      yenile: async () => koy(await depo.oku()),
      async fotoEkle(dosya: Blob, kirpma?: Kirpma): Promise<FotoRef> {
        const f = await fotoIsle(dosya, kirpma)
        const bilgi = { ...yeniKayit(), genislik: f.genislik, yukseklik: f.yukseklik, boyut: f.buyuk.size + f.kucuk.size }
        await depo.fotoKoy(bilgi, f.buyuk, f.kucuk)
        yazildi([{ tablo: 'fotolar', koy: bilgi }])
        return { fotoId: bilgi.id, tarih: f.cekim }
      },
    }
  }, [okundu])

  useEffect(saatiIzle, [])

  useEffect(() => {
    let kapandi = false
    // Süreler ve silinme günleri ilk çizimden itibaren sunucu saatine göredir.
    saatiDenetle()
      .then(araclar.yenile)
      .then(async () => {
        if (!admin || kapandi) return
        await araclar.i.copuBosalt()
        // Başka cihazda yarım duran bir formun fotoğrafı hemen silinmesin diye bir hafta beklenir.
        const hafta = new Date(simdi() - 7 * 864e5).toISOString()
        await araclar.i.fotolariTemizle(son.current.fotolar.filter((f) => f.olusturma < hafta).map((f) => f.id))
      })
      .catch((h) => {
        console.error(h)
        if (!son.current) setHata(h instanceof Error ? h.message : 'Bir sorun oldu.')
      })
    const birak = depo.degisince(() => void araclar.yenile().catch(console.warn))
    return () => {
      kapandi = true
      birak()
    }
  }, [araclar, admin])

  useEffect(() => adresleriBirak, [])

  const deger = useMemo(() => ham && { v: etkinVeri(ham), ham, depo, ...araclar }, [ham, araclar])
  if (hata)
    return (
      <div className="kap py-20">
        <HataDurumu metin={hata} tekrar={() => location.reload()} />
      </div>
    )
  return deger ? <Baglam value={deger}>{children}</Baglam> : <div className="min-h-dvh" role="status" aria-label="Yükleniyor" />
}

// ---- Fotoğraf adresleri ----
const adresler = new Map<string, string>()

/** Oturum kapanınca açılmış fotoğraflar bellekte de kalmaz. */
function adresleriBirak() {
  adresler.forEach((a) => URL.revokeObjectURL(a))
  adresler.clear()
}

/** `bekle` iken indirme başlamaz; daha önce açılmış fotoğraf yine hemen görünür. */
export function useFotoAdresi(id: string | undefined, boy: FotoBoyu, bekle = false): { adres?: string; yok?: boolean } {
  const anahtar = `${id}/${boy}`
  const [, cizdir] = useState(0)
  const [yok, setYok] = useState<string>()
  useEffect(() => {
    if (!id || bekle || adresler.has(anahtar)) return
    let kapandi = false
    depo.fotoOku(id, boy).then(
      async (b) => {
        if (!b) return void (!kapandi && setYok(anahtar))
        if (!adresler.has(anahtar)) {
          const adres = URL.createObjectURL(b)
          const g = new Image()
          g.src = adres
          await g.decode().catch(() => {}) // Çözülmeden gösterilirse geçişte takılır.
          adresler.set(anahtar, adres)
        }
        if (!kapandi) cizdir((x) => x + 1)
      },
      () => !kapandi && setYok(anahtar),
    )
    return () => {
      kapandi = true
    }
  }, [id, boy, anahtar, bekle])
  // Büyük boy hazır olana kadar önizleme gösterilir.
  return { adres: adresler.get(anahtar) ?? adresler.get(`${id}/kucuk`), yok: yok === anahtar }
}
