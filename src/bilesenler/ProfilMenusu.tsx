import { ChevronDown, Download, Eye, LogOut, Settings, SlidersHorizontal, Sparkles, UserPlus, Users } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { kisiAdi } from '../alan/kisi'
import { turkceSirala } from '../alan/kurallar'
import type { Kisi, Rol } from '../giris/katman'
import { useOturum } from '../giris/Oturum'
import { KisiOnayi, KisiResmi, RolAdi, SonGiris, useKisiler, type Onay } from './Kisiler'
import { useYukle } from './Yukleme'

const SATIR = 'flex min-h-12 w-full shrink-0 items-center gap-3 rounded-xl px-4 text-left hover:bg-yuzey2'
const simge = { size: 19, strokeWidth: 1.75, className: 'shrink-0 text-vurgu' }

/** Sağ üstteki profil düğmesi. Esc ve dışarı basmak menüyü kendiliğinden kapatır. */
export function ProfilMenusu({ kok }: { kok: string }) {
  const { kullanici, admin, uyeGorunumuSec, cikis } = useOturum()
  const menu = useRef<HTMLDivElement>(null)
  const git = useNavigate()
  const [acik, setAcik] = useState(false)
  const [liste, setListe] = useState(false)
  const { yuklenebilir, yukle, pencere } = useYukle()
  const kapat = () => menu.current?.hidePopover()
  const secili = (yol: string) => (kok === yol ? 'page' : undefined)
  return (
    <>
      <button type="button" className="simge-dugme shrink-0" aria-label="Profil menüsü" title="Profil" popoverTarget="profil-menusu"><KisiResmi kisi={kullanici} /></button>
      <div
        ref={menu}
        id="profil-menusu"
        popover="auto"
        role="group"
        aria-label="Profil menüsü"
        className={`profil-menusu ${admin ? 'genis' : ''}`}
        onToggle={(e) => {
          if (e.target !== e.currentTarget) return
          setAcik(e.newState === 'open')
          if (e.newState === 'closed') setListe(false)
        }}
      >
        <p className="mb-1 flex items-center gap-3 border-b border-cizgi px-3 pt-1 pb-3 font-semibold"><KisiResmi kisi={kullanici} /><span className="min-w-0 wrap-anywhere">{kisiAdi(kullanici)}</span></p>
        <Link to="/ayarlar" className={SATIR} aria-current={secili('/ayarlar')} onClick={kapat}><Settings {...simge} /> Ayarlar</Link>
        <Link to="/guncellemeler" className={SATIR} aria-current={secili('/guncellemeler')} onClick={kapat}><Sparkles {...simge} /> Güncellemeler</Link>
        {yuklenebilir && <button type="button" className={SATIR} onClick={() => { kapat(); yukle() }}><Download {...simge} /> Uygulamayı yükle</button>}
        {admin && (
          <>
            <button type="button" className={SATIR} aria-expanded={liste} aria-controls="menu-kisileri" onClick={() => setListe(!liste)}>
              <Users {...simge} /> Kullanıcılar
              <ChevronDown size={18} className={`ml-auto text-yazi2 transition-transform duration-250 ${liste ? 'rotate-180' : ''}`} />
            </button>
            <div id="menu-kisileri" className="acilir" data-acik={liste || undefined} inert={!liste}>
              <div><MenuKisileri acik={acik} kapat={kapat} /></div>
            </div>
            <Link to="/yonetim" className={SATIR} aria-current={secili('/yonetim')} onClick={kapat}><SlidersHorizontal {...simge} /> Yönetim</Link>
            <button
              type="button"
              className={SATIR}
              onClick={() => {
                kapat()
                if (kok === '/yonetim') git('/')
                uyeGorunumuSec(true)
              }}
            ><Eye {...simge} /> Üye görünümü</button>
          </>
        )}
        <button type="button" className={SATIR} onClick={cikis}><LogOut {...simge} /> Çıkış yap</button>
      </div>
      {pencere}
    </>
  )
}

function MenuKisileri({ acik, kapat }: { acik: boolean; kapat: () => void }) {
  const { kisiler, hata } = useKisiler(acik)
  const [onay, setOnay] = useState<Onay | null>(null)
  const sirali = [...(kisiler ?? [])].sort((a, b) => (b.sonGiris ?? '').localeCompare(a.sonGiris ?? '') || turkceSirala(kisiAdi(a), kisiAdi(b)))
  return (
    <div className="my-1 border-y border-cizgi py-1">
      {hata ? <p role="alert" className="px-3 py-2 text-tehlike">Liste açılamadı.</p> : !kisiler ? <p role="status" className="px-3 py-2 text-yazi2">Yükleniyor</p> : (
        <ul className="menu-kisileri" tabIndex={0} aria-label="Kişiler">
          {sirali.map((k) => (
            <li key={k.eposta} className="flex items-center gap-2.5 py-1.5 pl-1 sm:pl-3">
              <KisiResmi kisi={k} />
              <span className="min-w-0 flex-1 leading-snug">
                <span className="block truncate font-semibold" title={k.eposta}>{kisiAdi(k)}</span>
                <span className="son-giris block text-[0.8rem] tracking-tight text-yazi2"><SonGiris kisi={k} /></span>
              </span>
              <RolSec kisi={k} sec={(is) => setOnay({ kisi: k, is })} />
            </li>
          ))}
        </ul>
      )}
      <Link to="/yonetim/kullanicilar" className={`${SATIR} px-3! font-semibold text-vurgu`} onClick={kapat}><UserPlus {...simge} /> Kişi ekle ve yönet</Link>
      {/* Menünün içinde durur ki soru açılınca menü kapanmasın. */}
      {onay && <KisiOnayi onay={onay} kapat={() => setOnay(null)} />}
    </div>
  )
}

/** Ana adminin ve kişinin kendi rolü değişmez; yalnızca yazı olarak durur. */
function RolSec({ kisi, sec }: { kisi: Kisi; sec: (r: Rol) => void }) {
  const { kullanici } = useOturum()
  if (kisi.ana || kisi.eposta === kullanici.eposta) return <span className="shrink-0 pr-1.5 text-[0.9rem]"><RolAdi kisi={kisi} /></span>
  return (
    <select className="rol-sec rol" data-rol={kisi.rol} aria-label={`${kisiAdi(kisi)}: rol`} value={kisi.rol} onChange={(e) => sec(e.target.value as Rol)}>
      <option value="admin" className="rol" data-rol="admin">Admin</option>
      <option value="uye" className="rol" data-rol="uye">Üye</option>
    </select>
  )
}
