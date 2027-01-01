import { useEffect, useState } from 'react'
import { tahminYaz } from '../alan/kurallar'
import { saatDegisince, simdi as suAn } from '../alan/saat'
import { anOnceYaz, gunOnceYaz, tarihSaatYaz, tarihYaz, type EsnekTarih } from '../alan/tarih'

/** Açık sayfada sürelerin ilerlemesini sağlar: ilk dakikada saniyede bir, sonra yarım dakikada bir. Sekmeye dönünce hemen yenilenir. */
export function useSimdi(an?: string) {
  const [simdi, setSimdi] = useState(suAn)
  const taze = !!an && simdi - Date.parse(an) < 60_000
  useEffect(() => {
    const yenile = () => setSimdi(suAn())
    const z = setInterval(yenile, taze ? 1000 : 30_000)
    const birak = saatDegisince(yenile)
    document.addEventListener('visibilitychange', yenile)
    return () => {
      clearInterval(z)
      birak()
      document.removeEventListener('visibilitychange', yenile)
    }
  }, [taze])
  return simdi
}

/**
 * "12 gün önce". Günü bilinmeyen tarihte süre yazılmaz, tarihin kendisi görünür: "Aralık 2026".
 *  Üzerine gelince ya da basınca tam tarih görünür.
 * `an` saati bilinen, `tarih` yalnızca günü bilinen zamandır. `sabit`: başka bir düğmenin içindeyken basılmaz.
 */
export function Sure({ an, tarih, sabit }: { an?: string; tarih?: EsnekTarih; sabit?: boolean }) {
  const simdi = useSimdi(an)
  const [tamAcik, setTam] = useState(false)
  if (!an && !tarih) return '-'
  if (!an && !tarih!.gun) return tahminYaz(tarihYaz(tarih), tarih!.tahmini)
  const sure = an ? anOnceYaz(an, simdi) : tahminYaz(gunOnceYaz(tarih!), tarih!.tahmini)
  const tam = an ? tarihSaatYaz(an) : tahminYaz(tarihYaz(tarih), tarih!.tahmini)
  if (sabit) return <span title={tam}>{sure}</span>
  return <button type="button" className="sure" title={tamAcik ? sure : tam} onClick={() => setTam(!tamAcik)}>{tamAcik ? tam : sure}</button>
}
