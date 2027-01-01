import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { giris } from '../baglanti'
import { GirisEkrani } from './Ekranlar'
import type { Kullanici, OturumDurumu } from './katman'

const GORUNUM = 'akvaryum.uye-gorunumu'

interface Oturum {
  kullanici: Kullanici
  /** Yönetim düğmeleri görünsün mü? Üye görünümünde admin için de false olur. */
  admin: boolean
  /** Admin siteyi üye gözüyle mi görüyor? Yalnızca görünümdür, yetkiyi değiştirmez. */
  uyeGorunumu: boolean
  uyeGorunumuSec(acik: boolean): void
  cikis(): void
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
  const disarida = durum.tur === 'disarida'
  useEffect(() => {
    if (disarida) uyeGorunumuSec(false)
  }, [disarida])

  if (durum.tur === 'bekle') return <div className="min-h-dvh" role="status" aria-label="Yükleniyor" />
  if (durum.tur === 'disarida') return <GirisEkrani key={durum.mesaj} mesaj={durum.mesaj} />
  const { kullanici } = durum
  const gercekAdmin = kullanici.rol === 'admin'
  const cikis = () => {
    location.hash = '#/'
    void giris.cikis()
  }
  return (
    <Baglam value={{ kullanici, admin: gercekAdmin && !gorunum, uyeGorunumu: gercekAdmin && gorunum, uyeGorunumuSec, cikis }}>
      {children}
    </Baglam>
  )
}
