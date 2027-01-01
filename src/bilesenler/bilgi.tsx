import type { ReactNode } from 'react'

export function Bolum({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t border-cizgi py-7 md:grid-cols-[12rem_1fr]">
      <h3 className="text-xl">{baslik}</h3>
      {children}
    </section>
  )
}

/** `yanYana`: dar ekranda da iki sütun kalır. */
export const Alanlar = ({ yanYana, children }: { yanYana?: boolean; children: ReactNode }) => <dl className={`grid min-w-0 gap-x-8 gap-y-4 ${yanYana ? 'grid-cols-2' : 'sm:grid-cols-2'}`}>{children}</dl>

export const Alan = ({ ad, genis, children }: { ad: string; genis?: boolean; children?: ReactNode }) => (
  <div className={`min-w-0 ${genis ? 'sm:col-span-2' : ''}`}>
    <dt className="text-[0.95rem] text-yazi2">{ad}</dt>
    <dd className="text-lg leading-snug whitespace-pre-line">{children || '-'}</dd>
  </div>
)

export const BAG = 'inline-block py-1 text-left font-semibold text-vurgu underline decoration-vurgu/40 underline-offset-4 hover:decoration-vurgu'
/** Ölen akrabanın adı gri yazılır. */
export const BAG_ANMA = BAG.replace('text-vurgu', 'text-yazi2').replaceAll('decoration-vurgu', 'decoration-yazi2')
