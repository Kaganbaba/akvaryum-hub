import { useLayoutEffect, useRef, useState } from 'react'
import { matchPath, useLocation, useNavigate, type Location, type NavigateFunction } from 'react-router'
import { oynat } from '../tasarim/gecis'

/** Bilgi kartı, arkasındaki sayfanın üstünde açılır. Kaç kart ileri gidildiği de tutulur ki X hepsini kapatsın. */
export interface KartDurumu {
  arka?: Location
  derinlik?: number
}

export const kartIdBul = (konum: Location) => matchPath('/kart/:id', konum.pathname)?.params.id
const kokYol = (konum: Location) => konum.pathname.split('/')[1]

// Kartlar adresi kendileri dinlemez; dinleselerdi her geçişte bütün liste baştan çizilirdi.
let git: NavigateFunction
let simdiki: Location

/**
 * Ekranda gösterilen adres. Yeni sayfa ve kart hemen çizilir, yalnızca saydamlıkla belirir.
 * Kapanan kart kısa bir solmadan sonra kalkar; X, Esc ve tarayıcının geri tuşu aynı yoldan geçer.
 */
export function useGecisliKonum() {
  const konum = useLocation()
  git = useNavigate()
  simdiki = konum
  const cizilen = useRef(konum)
  const [solan, setSolan] = useState<Location>()
  const kapaniyor = !!kartIdBul(cizilen.current) && !kartIdBul(konum) && solan !== konum
  const gosterilen = kapaniyor ? cizilen.current : konum

  useLayoutEffect(() => {
    if (!kapaniyor) return
    const pencere = document.querySelector('.pencere')
    const solma = pencere ? [undefined, '::backdrop'].map((p) => oynat(pencere, [{ opacity: 1 }, { opacity: 0 }], 150, p, 'forwards')) : []
    let gecerli = true
    void Promise.allSettled(solma.map((x) => x?.finished)).then(() => gecerli && setSolan(konum))
    // Solarken yeni bir kart açılırsa solma bırakılır.
    return () => {
      gecerli = false
      if (kartIdBul(simdiki)) solma.forEach((x) => x?.cancel())
    }
  }, [kapaniyor, konum])

  useLayoutEffect(() => {
    const onceki = cizilen.current
    cizilen.current = gosterilen
    if (onceki.pathname === gosterilen.pathname) return
    if (kartIdBul(gosterilen)) {
      const pencere = document.querySelector('.pencere')
      if (!pencere) return
      if (kartIdBul(onceki)) return void oynat(pencere.firstElementChild!, [{ opacity: 0 }, { opacity: 1 }], 150)
      oynat(pencere, [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], 200)
      oynat(pencere, [{ opacity: 0 }, { opacity: 1 }], 200, '::backdrop')
    } else if (!kartIdBul(onceki) && kokYol(onceki) !== kokYol(gosterilen)) {
      // Sayfanın kendisi yerine üstündeki düz perde solar: telefonda çok daha az iş.
      const perde = document.querySelector('.perde')
      if (perde) oynat(perde, [{ opacity: 1, visibility: 'visible' }, { opacity: 0, visibility: 'visible' }], 180)
    }
  }, [gosterilen])

  return gosterilen
}

export function kartAc(id: string) {
  const durum = simdiki.state as KartDurumu | null
  const acikKart = kartIdBul(simdiki)
  const state: KartDurumu = {
    arka: acikKart ? durum?.arka : simdiki,
    derinlik: (acikKart ? (durum?.derinlik ?? 0) : 0) + 1,
  }
  void git(`/kart/${id}`, { state })
}

export function kartKapat() {
  const durum = simdiki.state as KartDurumu | null
  if (durum?.arka && durum.derinlik) void git(-durum.derinlik)
  else void git('/baliklar', { replace: true })
}
