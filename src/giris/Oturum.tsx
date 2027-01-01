import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { giris } from '../baglanti'
import { useCevrimdisi } from '../bilesenler/Yukleme'
import { BaglantiYok, GirisEkrani } from './Ekranlar'
import type { Kullanici, OturumDurumu } from './katman'

const GORUNUM = 'akvaryum.uye-gorunumu'

interface Oturum {
  kullanici: Kullanici
  /** Yönetim düğmeleri görünsün mü? Üye görünümünde admin için de false olur. */
  admin: boolean
  /** Ana admin kendi görünümünde mi? Üye görünümünde false olur. */
  ana: boolean
  /** Admin siteyi üye gözüyle mi görüyor? Yalnızca görünümdür, yetkiyi değiştirmez. */
  uyeGorunumu: boolean
  uyeGorunumuSec(acik: boolean): void
  cikis(): void
  /** Duyuruları ve güncellemeyi okundu sayar; kişinin kendi kaydına da yazılır. */
  okundu(duyurular: string[], surum?: string): void
}
const Baglam = createContext<Oturum | null>(null)
export const useOturum = () => useContext(Baglam)!

/** Giriş yapmamış ya da izinli listede olmayan kişi içeriğe hiç ulaşmaz. */
export function OturumSaglayici({ children }: { children: ReactNode }) {
  const [durum, setDurum] = useState<OturumDurumu>({ tur: 'bekle' })
  const [gorunum, setGorunum] = useState(() => localStorage.getItem(GORUNUM) === '1')

  useEffect(() => giris.dinle(setDurum), [])
  const uyeGorunumuSec = (acik: boolean) => {
    if (acik) localStorage.setItem(GORUNUM, '1')
    else localStorage.removeItem(GORUNUM)
    setGorunum(acik)
  }
  // Sunucunun onayı gelene kadar işaretler ekranda hemen kalksın.
  const kayit = durum.tur === 'iceride' ? durum.kullanici : undefined
  const [anlik, setAnlik] = useState<{ duyurular: string[]; surum?: string }>({ duyurular: [] })
  const kisi = kayit?.id
  useEffect(() => setAnlik({ duyurular: [] }), [kisi])
  const okundu = useCallback((duyurular: string[], surum?: string) => {
    if (!duyurular.length && !surum) return
    setAnlik((x) => ({ duyurular: [...x.duyurular, ...duyurular], surum: surum ?? x.surum }))
    giris.okunduYaz(duyurular, surum).catch(console.warn)
  }, [])
  const kullanici = useMemo(
    () => kayit && { ...kayit, okunanDuyurular: [...(kayit.okunanDuyurular ?? []), ...anlik.duyurular], gorulenSurum: anlik.surum ?? kayit.gorulenSurum },
    [kayit, anlik],
  )
  const disarida = durum.tur === 'disarida'
  useEffect(() => {
    if (disarida) uyeGorunumuSec(false)
  }, [disarida])

  const cevrimdisi = useCevrimdisi(durum.tur !== 'iceride')
  if (durum.tur === 'baglantisiz' || cevrimdisi) return <BaglantiYok />
  if (durum.tur === 'bekle') return <div className="min-h-dvh" role="status" aria-label="Yükleniyor" />
  if (durum.tur === 'disarida') return <GirisEkrani key={durum.mesaj} mesaj={durum.mesaj} />
  if (!kullanici) return null
  const gercekAdmin = kullanici.rol === 'admin'
  const cikis = () => {
    location.hash = '#/'
    void giris.cikis()
  }
  return (
    <Baglam value={{ kullanici, admin: gercekAdmin && !gorunum, ana: !!kullanici.ana && !gorunum, uyeGorunumu: gercekAdmin && gorunum, uyeGorunumuSec, cikis, okundu }}>
      {children}
    </Baglam>
  )
}
