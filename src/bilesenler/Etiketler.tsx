import { Feather } from 'lucide-react'
import { yeniMi } from '../alan/kurallar'
import { gorunen, hatAdi } from '../alan/turAyari'
import type { Kart } from '../alan/tipler'
import { useVeri } from '../veri/Baglam'
import { useSimdi } from './Sure'

const Pirilti = ({ n }: { n: number }) => (
  <svg viewBox="0 0 12 12" className="pirilti" data-n={n} aria-hidden="true"><path fill="currentColor" d="M6 0Q6.500 5.500 12 6 6.500 6.500 6 12 5.500 6.500 0 6 5.500 5.500 6 0Z" /></svg>
)

const Yeni = () => <span className="yeni-etiketi">Yeni<Pirilti n={1} /><Pirilti n={2} /><Pirilti n={3} /></span>

/** Öne çıkanların dolgun yıldızından farklı, ince ışınlı bir yıldız. */
export const OzelTur = ({ kart }: { kart: Kart }) => <span className="ozel-tur"><i aria-hidden="true" /><span>{hatAdi(useVeri().v.turler, kart)}</span></span>

/** Kart görselinin köşesindeki yazılar. */
export function KartEtiketleri({ kart }: { kart: Kart }) {
  const yeni = yeniMi(kart, useSimdi())
  const ozel = gorunen(kart, useVeri().v.turler).hat === 'ozel'
  return (yeni || ozel) && <span className="etiketler">{yeni && <Yeni />}{ozel && <OzelTur kart={kart} />}</span>
}

/** Ölen balığın adının yanındaki küçük simge. */
export const Anma = () => <Feather size={14} strokeWidth={1.6} className="ml-1.5 inline-block align-[-0.1em]" role="img" aria-label="vefat etti" />
