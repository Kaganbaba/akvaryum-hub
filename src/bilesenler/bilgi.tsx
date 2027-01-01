import type { ReactNode } from 'react'

export function Bolum({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t border-cizgi py-7 md:grid-cols-[12rem_1fr]">
      <h3 className="text-xl">{baslik}</h3>
      {children}
    </section>
  )
}

/** İki sütun; sığmayan bilgi bölünmek yerine sağa uzar. `yanYana`: dar ekranda da iki sütun kalır. */
export const Alanlar = ({ yanYana, children }: { yanYana?: boolean; children: ReactNode }) => <dl className={`alanlar ${yanYana ? 'yan-yana' : ''}`}>{children}</dl>

export const Alan = ({ ad, genis, children }: { ad: string; genis?: boolean; children?: ReactNode }) => (
  <div className={genis ? 'genis' : undefined}>
    <dt className="text-[0.95rem] text-yazi2">{ad}</dt>
    <dd className="text-lg leading-snug whitespace-pre-line">{children || '-'}</dd>
  </div>
)

export const BAG = 'inline-block py-1 text-left font-semibold text-vurgu underline decoration-vurgu/40 underline-offset-4 hover:decoration-vurgu'
/** Ölen akrabanın adı gri yazılır. */
export const BAG_ANMA = BAG.replace('text-vurgu', 'text-yazi2').replaceAll('decoration-vurgu', 'decoration-yazi2')
