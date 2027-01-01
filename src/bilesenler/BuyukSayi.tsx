import { goster } from '../alan/kurallar'

/** Başlığın yanındaki büyük sayı. Kısa çizgi rakamlardan alçakta durduğu için yazının hizasına kaldırılır. */
export const BuyukSayi = ({ sayi, ad }: { sayi: Parameters<typeof goster>[0]; ad: string }) => (
  <p className="flex items-center gap-3 max-sm:w-full">
    <span className={`font-baslik text-6xl leading-none font-medium ${goster(sayi) === '-' ? '-translate-y-1' : ''}`}>{goster(sayi)}</span>
    <span className="text-lg text-yazi2">{ad}</span>
  </p>
)
