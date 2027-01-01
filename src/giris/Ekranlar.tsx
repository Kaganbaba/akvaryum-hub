import { ArrowLeft, KeyRound, RefreshCw, WifiOff } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { giris } from '../baglanti'
import { ElYazisi } from '../bilesenler/ElYazisi'
import { iosUygulamasi } from '../pwa/kurulum'
import balik from '../varlik/lepistes-erkek.webp'

/** Giriş ekranının sahnesi. Burada özel hiçbir içerik bulunmaz. */
function GirisSahnesi({ children }: { children: ReactNode }) {
  return (
    <main className="giris-sahne">
      <img src={balik} alt="" width="1200" height="900" fetchPriority="high" />
      <div className="giris-ic">
        <h1><ElYazisi /></h1>
        {children}
      </div>
    </main>
  )
}

/** İnternet yokken beyaz sayfa yerine açılır. Bağlantı gelince site kendiliğinden devam eder. */
export const BaglantiYok = () => (
  <GirisSahnesi>
    <div role="status" className="grid max-w-sm justify-items-start gap-3">
      <h2 className="flex items-center gap-3 text-3xl"><WifiOff size={28} strokeWidth={1.75} className="shrink-0 text-vurgu" aria-hidden="true" /> Bağlantı yok</h2>
      <p className="text-lg text-yazi2">İnternetin gelince site kendiliğinden açılır.</p>
      <button type="button" className="dugme dugme-cizgi mt-2" onClick={() => location.reload()}><RefreshCw size={18} /> Yeniden dene</button>
    </div>
  </GirisSahnesi>
)

const GoogleSimgesi = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
    <path d="M21.35 11.1H12.18v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z" />
  </svg>
)

export function GirisEkrani({ mesaj }: { mesaj?: string }) {
  const [adim, setAdim] = useState<'secim' | 'sifre' | 'unuttum' | 'gonderildi'>('secim')
  const [eposta, setEposta] = useState('')
  const [hata, setHata] = useState<string>()
  const [mesgul, setMesgul] = useState(false)
  const yap = async (is: () => Promise<void>) => {
    setHata('')
    setMesgul(true)
    try {
      await is()
      return true
    } catch (h) {
      setHata((h as Error).message)
      return false
    } finally {
      setMesgul(false)
    }
  }
  const gec = (a: typeof adim) => { setHata(''); setAdim(a) }
  const gonder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const sifre = String(new FormData(e.currentTarget).get('sifre'))
    if (adim === 'sifre') void yap(() => giris.sifreyleGir(eposta, sifre))
    else if (await yap(() => giris.sifreSifirla(eposta))) setAdim('gonderildi')
  }
  const uyari = <p role="alert" className="max-w-sm text-lg text-tehlike empty:hidden">{hata ?? mesaj}</p>

  if (adim === 'secim')
    return (
      <GirisSahnesi>
        <div className="grid justify-items-start gap-4">
          {uyari}
          <button type="button" className="dugme dugme-ana" disabled={mesgul} onClick={() => yap(() => giris.gir())}><GoogleSimgesi /> Google ile giriş yap</button>
          <button type="button" className="dugme dugme-cizgi" onClick={() => gec('sifre')}><KeyRound size={18} /> E-posta ve şifreyle gir</button>
          {iosUygulamasi() && <p className="max-w-sm text-yazi2">Google penceresi takılırsa e-posta ve şifrenle gir. Şifren yoksa siteyi Safari’de açıp Ayarlar’dan ekle.</p>}
        </div>
      </GirisSahnesi>
    )
  if (adim === 'gonderildi')
    return (
      <GirisSahnesi>
        <div role="status" className="grid max-w-sm justify-items-start gap-4">
          <p className="text-lg">Yeni şifre bağlantısı <strong className="font-semibold wrap-anywhere">{eposta}</strong> adresine gönderildi. Birkaç dakikada gelmezse gereksiz (spam) klasörüne bak.</p>
          <p className="text-yazi2">Siteye daha önce hiç girmediysen posta gelmez, önce Google ile gir.</p>
          <button type="button" className="dugme dugme-cizgi" onClick={() => gec('sifre')}><ArrowLeft size={18} /> Girişe dön</button>
        </div>
      </GirisSahnesi>
    )
  return (
    <GirisSahnesi>
      <form key={adim} className="grid max-w-sm gap-4" onSubmit={gonder}>
        {adim === 'unuttum' && <p className="text-yazi2">E-postana yeni şifre belirleyeceğin bir bağlantı gelecek.</p>}
        <label className="grid gap-1.5">
          E-posta
          <input name="eposta" type="email" className="girdi" autoComplete="username" autoFocus required value={eposta} onChange={(e) => setEposta(e.target.value)} />
        </label>
        {adim === 'sifre' && (
          <label className="grid gap-1.5">
            Şifre
            <input name="sifre" type="password" className="girdi" autoComplete="current-password" required />
          </label>
        )}
        {uyari}
        <div className="flex gap-3">
          <button type="button" className="dugme dugme-cizgi" onClick={() => gec(adim === 'sifre' ? 'secim' : 'sifre')}><ArrowLeft size={18} /> Geri</button>
          <button className="dugme dugme-ana flex-1" disabled={mesgul}>{adim === 'sifre' ? 'Giriş yap' : 'Bağlantı gönder'}</button>
        </div>
        {adim === 'sifre' && <button type="button" className="min-h-11 w-fit font-semibold text-vurgu" onClick={() => gec('unuttum')}>Şifremi unuttum</button>}
      </form>
    </GirisSahnesi>
  )
}
