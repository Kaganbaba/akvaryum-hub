import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

/** Yönetim alt sayfalarının ortak çerçevesi. */
export function Sayfa({ baslik, sag, children }: { baslik: string; sag?: ReactNode; children: ReactNode }) {
  return (
    <div className="kap pt-6 sm:pt-10">
      <Link to="/yonetim" className="mb-4 -ml-2 inline-flex min-h-11 items-center gap-2 px-2 text-yazi2 hover:text-yazi"><ArrowLeft size={18} /> Yönetim</Link>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h1 className="baslik-1">{baslik}</h1>
        {sag}
      </div>
      {children}
    </div>
  )
}
