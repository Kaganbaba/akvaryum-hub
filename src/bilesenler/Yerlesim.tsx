import { BookOpen, Fish, House, Leaf, Megaphone, type LucideIcon } from 'lucide-react'
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { Link, type Location } from 'react-router'
import { okunmamislar } from '../alan/okunma'
import { SITE } from '../ayarlar/site'
import { useOturum } from '../giris/Oturum'
import { useVeri } from '../veri/Baglam'
import { AltBilgi } from './AltBilgi'
import { EkleDugmesi } from './EkleDugmesi'
import { Logo } from './Logo'
import { ProfilMenusu } from './ProfilMenusu'
import { YuklemeOnerisi } from './Yukleme'

const MENU: { yol: string; ad: string; Simge: LucideIcon; ton: string }[] = [
  { yol: '/', ad: 'Ana Sayfa', Simge: House, ton: 'buz' },
  { yol: '/baliklar', ad: 'Balıklar', Simge: Fish, ton: 'turkuaz' },
  { yol: '/bitkiler', ad: 'Bitkiler', Simge: Leaf, ton: 'yesil' },
  { yol: '/gunluk', ad: 'Günlük', Simge: BookOpen, ton: 'amber' },
  { yol: '/duyurular', ad: 'Duyurular', Simge: Megaphone, ton: 'mercan' },
]

const YeniSayisi = ({ n }: { n: number }) =>
  n > 0 && <span className="ml-1.5 inline-grid h-5 min-w-5 place-items-center rounded-full bg-(--bildirim) px-1.5 text-xs leading-none font-bold text-white" aria-label={`${n} yeni`}>{n}</span>

export function Yerlesim({ konum, children }: { konum: Location; children: ReactNode }) {
  const kok = `/${konum.pathname.split('/')[1]}`
  const ton = MENU.find((m) => m.yol === kok)?.ton ?? 'notr'
  const { v } = useVeri()
  const { admin, kullanici, uyeGorunumu, uyeGorunumuSec } = useOturum()
  const yeniDuyuru = okunmamislar(v.duyurular, kullanici).length
  const formda = /^\/yonetim\/(ekle|duzenle)\//.test(konum.pathname)
  const icerik = useRef<HTMLElement>(null)
  const ilk = useRef(true)
  const menu = useRef<HTMLUListElement>(null)
  const cizgi = useRef<HTMLLIElement>(null)

  // Seçili sayfanın altındaki tek çizgi; sayfa değişince yenisinin altına kayar.
  useLayoutEffect(() => {
    const yerlestir = () => {
      const a = menu.current!.querySelector<HTMLElement>('[aria-current]')
      const c = cizgi.current!.style
      c.opacity = a ? '1' : '0'
      if (!a) return
      c.width = `${a.offsetWidth - 28}px`
      c.translate = `${a.offsetLeft + 14}px`
    }
    yerlestir()
    const g = new ResizeObserver(yerlestir)
    g.observe(menu.current!)
    return () => g.disconnect()
  }, [kok])

  useLayoutEffect(() => {
    if (ilk.current) {
      ilk.current = false
      return
    }
    window.scrollTo(0, 0)
    icerik.current?.focus({ preventScroll: true })
  }, [konum.pathname.startsWith('/baliklar') ? kok : konum.pathname])

  useLayoutEffect(() => {
    const ad = MENU.find((m) => m.yol === kok)?.ad ?? { '/yonetim': 'Yönetim', '/ayarlar': 'Ayarlar', '/guncellemeler': 'Güncellemeler' }[kok]
    document.title = ad && kok !== '/' ? `${ad} | ${SITE.ad}` : SITE.ad
  }, [kok])

  return (
    <div style={{ '--ton': `var(--t-${ton})` } as CSSProperties} className="flex min-h-dvh flex-col">
      <div key={ton} className="ton" aria-hidden="true" />
      <button
        type="button"
        onClick={() => icerik.current?.focus()}
        className="dugme dugme-ana fixed top-2 left-2 z-50 -translate-y-20 focus:translate-y-0"
      >
        İçeriğe geç
      </button>
      <div className="perde" aria-hidden="true" />
      <div className="ust">
      <header className="kap flex items-center justify-between gap-6 py-3">
        <Link to="/" aria-label={`${SITE.ad}, ana sayfa`} className="flex min-h-11 items-center">
          <Logo />
        </Link>
        <nav aria-label="Ana menü" className="ml-auto hidden lg:block">
          <ul ref={menu} className="relative flex">
            {MENU.map((m) => (
              <li key={m.yol}>
                <Link
                  to={m.yol}
                  aria-current={m.yol === kok ? 'page' : undefined}
                  className="flex min-h-11 items-center px-3.5 text-yazi2 hover:text-yazi aria-[current]:text-yazi"
                >
                  {m.ad}
                  {m.yol === '/duyurular' && <YeniSayisi n={yeniDuyuru} />}
                </Link>
              </li>
            ))}
            <li ref={cizgi} role="presentation" className="menu-cizgisi" />
          </ul>
        </nav>
        <ProfilMenusu kok={kok} />
      </header>
      </div>

      <main ref={icerik} tabIndex={-1} key={kok === '/yonetim' ? konum.pathname : kok} className="flex-1 pb-16 sm:pb-24">
        {children}
      </main>

      <AltBilgi className={admin && !formda ? 'pb-36 lg:pb-28 min-[1400px]:pb-8' : uyeGorunumu ? 'pb-36 lg:pb-20' : 'pb-20 lg:pb-8'} />

      {!formda && <YuklemeOnerisi />}
      {admin && !formda && <EkleDugmesi />}
      {uyeGorunumu && <button type="button" className="gorunum-cubugu" onClick={() => uyeGorunumuSec(false)}>Üye görünümündesin · <span className="font-semibold text-vurgu">Kapat</span></button>}

      <nav
        aria-label="Alt menü"
        className="alt-menu fixed inset-x-0 bottom-0 z-20 border-t border-cizgi bg-yuzey pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto grid max-w-2xl grid-cols-5">
          {MENU.map(({ yol, ad, Simge }) => (
            <li key={yol}>
              <Link
                to={yol}
                aria-current={yol === kok ? 'page' : undefined}
                className="flex min-h-14 flex-col items-center justify-center gap-1 text-[0.72rem] leading-none font-medium whitespace-nowrap text-yazi2 aria-[current]:text-vurgu"
              >
                <span className="relative">
                  <Simge size={21} strokeWidth={1.75} />
                  {yol === '/duyurular' && <span className="absolute -top-2 left-3"><YeniSayisi n={yeniDuyuru} /></span>}
                </span>
                {ad}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
