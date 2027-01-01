import { KeyRound, LogOut, Monitor, Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { goster } from '../alan/kurallar'
import { denBeri } from '../alan/tarih'
import { giris } from '../baglanti'
import { useCalistir } from '../bilesenler/Bildirim'
import { KisiResmi } from '../bilesenler/Kisiler'
import { Pencere } from '../bilesenler/Pencere'
import { EN_KISA_SIFRE } from '../giris/katman'
import { useOturum } from '../giris/Oturum'
import { temaSec, useTema, type TemaSecimi } from '../tasarim/tema'

const SECENEKLER: { id: TemaSecimi; ad: string; Simge: typeof Sun }[] = [
  { id: 'koyu', ad: 'Koyu', Simge: Moon },
  { id: 'acik', ad: 'Açık', Simge: Sun },
  { id: 'cihaz', ad: 'Cihaza göre', Simge: Monitor },
]


const SifreAlani = ({ etiket, ad, yeni }: { etiket: string; ad: string; yeni?: boolean }) => (
  <label className="grid gap-2">
    <span className="font-semibold">{etiket}</span>
    <input name={ad} type="password" className="girdi" required minLength={yeni ? EN_KISA_SIFRE : undefined} autoComplete={yeni ? 'new-password' : 'current-password'} />
  </label>
)

/** Google ile giren kişinin başta şifresi yoktur, buradan ekler. Şifresi olan eskisini yazıp değiştirir. */
function Sifre({ eposta }: { eposta: string }) {
  const calistir = useCalistir()
  const [var_, setVar] = useState(() => giris.sifreVar())
  const [acik, setAcik] = useState(false)
  const [mesgul, setMesgul] = useState(false)
  const ad = var_ ? 'Şifreyi değiştir' : 'Şifre ekle'
  const yap = async (is: () => Promise<void>, tamam: string) => {
    setMesgul(true)
    const s = await calistir(is, tamam)
    setMesgul(false)
    if (s) setAcik(false)
    return s
  }
  return (
    <div>
      <p className="mb-4 text-yazi2">{var_ ? 'Google ile ya da e-posta ve şifrenle girebilirsin.' : 'Google ile giriyorsun. İstersen şifre ekle, e-posta ve şifrenle de gir.'}</p>
      <button type="button" className="dugme dugme-cizgi" onClick={() => setAcik(true)}><KeyRound size={18} /> {ad}</button>
      {acik && (
        <Pencere baslik={ad} kapat={() => setAcik(false)}>
          <form
            className="grid gap-5"
            onSubmit={async (e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              const [eski, yeni, tekrar] = ['eski', 'yeni', 'tekrar'].map((a) => String(f.get(a) ?? ''))
              const tamam = await yap(async () => {
                if (yeni !== tekrar) throw new Error('Yeni şifreler birbirini tutmuyor.')
                await (var_ ? giris.sifreDegistir(eski, yeni) : giris.sifreEkle(yeni))
              }, var_ ? 'Şifren değişti.' : 'Şifren eklendi.')
              if (tamam) setVar(true)
            }}
          >
            <input type="hidden" name="username" autoComplete="username" value={eposta} readOnly />
            {var_ && <SifreAlani etiket="Eski şifre" ad="eski" />}
            <SifreAlani etiket={`Yeni şifre (en az ${EN_KISA_SIFRE} karakter)`} ad="yeni" yeni />
            <SifreAlani etiket="Yeni şifre, tekrar" ad="tekrar" yeni />
            <div className="flex flex-wrap items-center justify-end gap-3">
              {var_ && <button type="button" className="mr-auto min-h-11 font-semibold text-vurgu" disabled={mesgul} onClick={() => yap(() => giris.sifreSifirla(eposta), 'Yeni şifre bağlantısı e-postana gönderildi.')}>Şifremi unuttum</button>}
              <button className="dugme dugme-ana" disabled={mesgul}>Kaydet</button>
            </div>
          </form>
        </Pencere>
      )}
    </div>
  )
}

export function Ayarlar() {
  const tema = useTema()
  const { kullanici: k, cikis } = useOturum()
  const profil = { 'Ad soyad': k.ad, 'E-posta': k.eposta, Üyelik: k.uyelik && `${denBeri(k.uyelik)} üye` }
  return (
    <div className="kap pt-8 sm:pt-14">
      <h1 className="baslik-1 mb-10">Ayarlar</h1>
      <section className="grid gap-x-10 gap-y-4 border-t border-cizgi py-8 md:grid-cols-[14rem_1fr]">
        <div className="flex items-center justify-between gap-4 md:flex-col md:items-start md:justify-start">
          <h2 className="text-2xl">Profil</h2>
          <KisiResmi kisi={k} buyuk />
        </div>
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {Object.entries(profil).map(([a, d]) => (
            <div key={a}>
              <dt className="text-[0.95rem] text-yazi2">{a}</dt>
              <dd className="text-lg">{goster(d)}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="grid gap-x-10 gap-y-4 border-t border-cizgi py-8 md:grid-cols-[14rem_1fr]">
        <h2 id="gorunum" className="text-2xl">Görünüm</h2>
        <div role="radiogroup" aria-labelledby="gorunum" className="flex flex-wrap gap-3">
          {SECENEKLER.map(({ id, ad, Simge }) => (
            <label
              key={id}
              className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border border-cizgi px-4 transition-colors duration-250 hover:border-vurgu has-checked:bg-vurgu/10 has-checked:border-vurgu has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-vurgu"
            >
              <input type="radio" name="tema" className="sr-only" checked={tema === id} onChange={() => temaSec(id)} />
              <Simge size={19} strokeWidth={1.75} /> {ad}
            </label>
          ))}
        </div>
      </section>
      <section className="grid gap-x-10 gap-y-4 border-t border-cizgi py-8 md:grid-cols-[14rem_1fr]">
        <h2 className="text-2xl">Giriş</h2>
        <Sifre eposta={k.eposta} />
      </section>
      <div className="border-t border-cizgi py-8">
        <button type="button" className="dugme dugme-cizgi" onClick={cikis}><LogOut size={18} /> Çıkış yap</button>
      </div>
    </div>
  )
}
