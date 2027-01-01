import type { ReactNode } from 'react'

/** Boş sayfa: su yüzeyi çizgisi, tek cümle ve varsa tek eylem. */
export function BosDurum({ baslik, metin, children }: { baslik: string; metin?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 border-t border-cizgi py-10 sm:py-14">
      <svg viewBox="0 0 120 16" className="mb-2 w-24" fill="none" stroke="var(--ton)" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M2 8q10-8 20 0t20 0 20 0 20 0 20 0 16-3" />
      </svg>
      <p className="font-baslik text-2xl font-medium tracking-tight">{baslik}</p>
      {metin && <p className="max-w-prose text-yazi2">{metin}</p>}
      {children}
    </div>
  )
}

export function KartIskeleti() {
  return (
    <div role="status" aria-label="Yükleniyor">
      <div className="iskelet aspect-[4/3] rounded-xl" />
      <div className="iskelet mt-3 h-5 w-2/3 rounded-xl" />
      <div className="iskelet mt-2 h-4 w-1/3 rounded-xl" />
    </div>
  )
}

export function HataDurumu({ metin, tekrar }: { metin?: string; tekrar: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 border-l-2 border-tehlike py-2 pl-5">
      <p className="font-baslik text-xl font-medium">Kayıtlar açılamadı</p>
      <p className="text-yazi2">{metin} Verilerin silinmedi.</p>
      <button type="button" className="dugme dugme-cizgi" onClick={tekrar}>
        Yeniden yükle
      </button>
    </div>
  )
}
