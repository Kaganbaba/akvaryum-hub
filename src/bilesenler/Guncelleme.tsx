import type { Guncelleme } from '../ayarlar/guncellemeler'

export const SurumEtiketi = ({ surum }: { surum: string }) => <span className="surum-etiketi">{surum}</span>

const BASLIKLAR = { yeni: 'Yeni', iyilestirme: 'İyileştirme', duzeltme: 'Düzeltme' } as const

/** Güncellemenin madde madde içeriği. */
export const GuncellemeMaddeleri = ({ g }: { g: Guncelleme }) => (
  <div className="grid gap-5">
    {(Object.keys(BASLIKLAR) as (keyof typeof BASLIKLAR)[]).map((t) => !!g[t]?.length && (
      <div key={t}>
        <p className="font-semibold">{BASLIKLAR[t]}</p>
        <ul className="mt-1.5 grid list-disc gap-1.5 pl-5 marker:text-vurgu">
          {g[t].map((m) => <li key={m} className="max-w-prose pl-1">{m}</li>)}
        </ul>
      </div>
    ))}
  </div>
)
