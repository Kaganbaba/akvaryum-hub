// Yalnızca testlerde src/baglanti.ts'in yerine geçer. Firebase'e hiç bağlanmaz.
import { epostaDuzelt, IZIN_YOK, type GirisKatmani, type Kisi, type OturumDurumu } from '../../src/giris/katman'
import type { Okunma } from '../../src/alan/okunma'
import { YerelDepo } from './yerelDepo'

export const depo = new YerelDepo()

const gun = (n: number) => new Date(Date.UTC(2026, 5, 16, 20, 39) + n * 864e5).toISOString()
type SahteKisi = Kisi & Okunma
// Testler karşılama penceresine takılmasın diye kişiler bütün sürümleri görmüş sayılır.
const gorulenSurum = '99.0.0'
const ILK: SahteKisi[] = [
  { eposta: 'ana@ornek.test', rol: 'admin', ana: true, ad: 'Deneme Yönetici', uyelik: gun(-30), sonGiris: gun(0), gorulenSurum },
  { eposta: 'cok.uzun.bir.eposta.adresi.deneme@ornek.test', rol: 'uye', ad: 'Deneme Üye', uyelik: gun(-20), sonGiris: gun(-3), gorulenSurum },
  { eposta: 'uye@ornek.test', rol: 'uye', ad: 'Ikinci Üye', uyelik: gun(-10), sonGiris: gun(-1), gorulenSurum },
]
const al = (): SahteKisi[] => JSON.parse(localStorage.getItem('sahte.kisiler') ?? 'null') ?? ILK
const dinleyenler = new Set<() => void>()
const haberVer = () => dinleyenler.forEach((d) => d())
const koy = (l: SahteKisi[]) => {
  localStorage.setItem('sahte.kisiler', JSON.stringify(l))
  haberVer()
}
addEventListener('storage', haberVer)

const ben = () => sessionStorage.getItem('sahte.oturum')!
const sifreler = (): Record<string, string> => JSON.parse(localStorage.getItem('sahte.sifreler') ?? '{}')

let mesaj: string | undefined
/** Gerçeğinde olduğu gibi: ilk girişte üyelik başlar. */
const girildi = (eposta: string) => koy(al().map((k) => (k.eposta === eposta && !k.sonGiris ? { ...k, uyelik: new Date().toISOString(), sonGiris: new Date().toISOString() } : k)))
function durum(): OturumDurumu {
  const eposta = sessionStorage.getItem('sahte.oturum')
  if (!eposta) return { tur: 'disarida', mesaj }
  const k = al().find((x) => x.eposta === eposta)
  if (k) return { tur: 'iceride', kullanici: { id: k.eposta, ...k } }
  sessionStorage.removeItem('sahte.oturum')
  mesaj = IZIN_YOK
  return { tur: 'disarida', mesaj }
}
const dinle = <T>(oku: () => T, haber: (x: T) => void) => {
  const d = () => haber(oku())
  dinleyenler.add(d)
  queueMicrotask(d)
  return () => void dinleyenler.delete(d)
}

export const giris: GirisKatmani = {
  dinle: (haber) => dinle(durum, haber),
  async gir() {
    mesaj = undefined
    sessionStorage.setItem('sahte.oturum', localStorage.getItem('sahte.google') ?? 'ana@ornek.test')
    girildi(ben())
  },
  async sifreyleGir(eposta, sifre) {
    if (sifreler()[eposta] !== sifre) throw new Error('E-posta ya da şifre yanlış.')
    mesaj = undefined
    sessionStorage.setItem('sahte.oturum', eposta)
    haberVer()
  },
  async sifreSifirla(eposta) {
    localStorage.setItem('sahte.posta', eposta)
  },
  sifreVar: () => !!sifreler()[ben()],
  sifreEkle: async (yeni) => localStorage.setItem('sahte.sifreler', JSON.stringify({ ...sifreler(), [ben()]: yeni })),
  async sifreDegistir(eski, yeni) {
    if (sifreler()[ben()] !== eski) throw new Error('Eski şifren yanlış.')
    await this.sifreEkle(yeni)
  },
  async cikis() {
    mesaj = undefined
    sessionStorage.removeItem('sahte.oturum')
    haberVer()
  },
  async okunduYaz(duyurular, surum) {
    koy(al().map((k) => (k.eposta === ben() ? { ...k, okunanDuyurular: [...new Set([...(k.okunanDuyurular ?? []), ...duyurular])], ...(surum && { gorulenSurum: surum }) } : k)))
  },
  kisileriDinle: (haber) => dinle(al, haber),
  async kisiEkle(metin, renk) {
    const eposta = epostaDuzelt(metin)
    if (al().some((k) => k.eposta === eposta)) throw new Error('Bu kişi zaten listede.')
    koy([...al(), { eposta, rol: 'uye', renk }])
  },
  kisiCikar: async (eposta) => koy(al().filter((k) => k.eposta !== eposta)),
  rolDegistir: async (eposta, rol) => koy(al().map((k) => (k.eposta === eposta ? { ...k, rol } : k))),
}
