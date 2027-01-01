import { BookOpen, Fish, Leaf, Megaphone, Plus, Users } from 'lucide-react'
import { useRef } from 'react'
import { Link } from 'react-router'
import { ekleYolu, type FormluTablo } from '../alan/ogeler'

export const EKLENEBILIR: { tablo: FormluTablo; ad: string; Simge: typeof Plus }[] = [
  { tablo: 'kartlar', ad: 'Kart ekle', Simge: Fish },
  { tablo: 'gruplar', ad: 'Grup ekle', Simge: Users },
  { tablo: 'bitkiler', ad: 'Bitki ekle', Simge: Leaf },
  { tablo: 'gunluk', ad: 'Günlük ekle', Simge: BookOpen },
  { tablo: 'duyurular', ad: 'Duyuru yaz', Simge: Megaphone },
]

/** Her sayfada duran + düğmesi (yalnızca admin). */
export function EkleDugmesi() {
  const menu = useRef<HTMLElement>(null)
  return (
    <>
      <button type="button" className="ekle-dugmesi" aria-label="Yeni ekle" popoverTarget="ekle-menusu"><Plus size={26} /></button>
      <nav ref={menu} id="ekle-menusu" popover="auto" className="ekle-menusu" aria-label="Yeni ekle">
        {EKLENEBILIR.map(({ tablo, ad, Simge }) => (
          <Link key={tablo} to={ekleYolu(tablo)} className="flex min-h-12 items-center gap-3 rounded-xl px-4 hover:bg-yuzey2" onClick={() => menu.current?.hidePopover()}>
            <Simge size={19} strokeWidth={1.75} className="text-vurgu" /> {ad}
          </Link>
        ))}
      </nav>
    </>
  )
}
