import {
  deleteUser, EmailAuthProvider, GoogleAuthProvider, linkWithCredential, onAuthStateChanged, reauthenticateWithCredential, reauthenticateWithPopup,
  sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, updatePassword, type User,
} from 'firebase/auth'
import { arrayUnion, collection, deleteField, doc, onSnapshot, runTransaction, serverTimestamp, setDoc, updateDoc, type DocumentData, type Timestamp, type Transaction } from 'firebase/firestore'
import { simdi as suAn } from '../alan/saat'
import { cevir, hataMetni, kimlik, vt } from '../firebase'
import { iosUygulamasi } from '../pwa/kurulum'
import { epostaDuzelt, IZIN_YOK, type GirisKatmani, type Kisi, type OturumDurumu, type Rol } from './katman'

const SAAT = 36e5
const kod = (h: unknown) => (h as { code?: string }).code ?? ''
const iso = (t?: Timestamp | null) => t?.toDate().toISOString()
const kisiBelgesi = (eposta: string) => doc(vt, 'izinliler', eposta)

const GIRIS_HATALARI: Record<string, string> = {
  'auth/popup-blocked': 'Tarayıcın Google penceresini engelledi. Açılır pencerelere izin verip yeniden dene.',
  'auth/unauthorized-domain': 'Bu adres Firebase’de izinli alan adlarına eklenmemiş.',
  'auth/invalid-credential': 'E-posta ya da şifre yanlış.',
  'auth/wrong-password': 'E-posta ya da şifre yanlış.',
  'auth/user-not-found': 'E-posta ya da şifre yanlış.',
  'auth/too-many-requests': 'Çok fazla deneme yapıldı. Biraz bekleyip yeniden dene.',
  'auth/weak-password': 'Bu şifre çok zayıf. Daha uzun bir şifre seç.',
  'auth/user-mismatch': 'Başka bir Google hesabı seçtin. Siteye girdiğin hesabı seç.',
  'auth/network-request-failed': 'Bağlantı kurulamadı. İnternetini denetleyip yeniden dene.',
  'auth/operation-not-supported-in-this-environment': 'Bu tarayıcıda Google ile giriş çalışmıyor. Siteyi Chrome ya da Safari’de aç.',
}
const VAZGECTI = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled']
const girisHatasi = (h: unknown, yedek: string) => new Error(GIRIS_HATALARI[kod(h)] ?? yedek, { cause: h })

/** Google, uygulamaların içindeki tarayıcılarda girişe izin vermez. */
const uygulamaIci = () => /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Line\/|Twitter|; wv\)/.test(navigator.userAgent)

/** iPhone'daki yüklü uygulamada Google penceresi kapansa da yanıt gelmeyebilir; giriş düğmesi sonsuza kadar beklemesin. */
const yanitBekle = <T,>(is: Promise<T>): Promise<T> => {
  if (!iosUygulamasi()) return is
  return new Promise((tamam, red) => {
    let z = 0
    const say = () => {
      clearTimeout(z)
      if (document.visibilityState === 'visible') z = window.setTimeout(() => bitir(() => red(new Error('Google penceresi yanıt vermedi. Yeniden dene ya da e-posta ve şifrenle gir.'))), 60_000)
    }
    const bitir = (yap: () => void) => {
      clearTimeout(z)
      document.removeEventListener('visibilitychange', say)
      yap()
    }
    document.addEventListener('visibilitychange', say)
    say()
    is.then((x) => bitir(() => tamam(x)), (h) => bitir(() => red(h)))
  })
}

/** İnternet yoksa kuyrukta beklemez, hemen hata verir. */
const hemen = (is: (i: Transaction) => Promise<unknown>) => cevir(runTransaction(vt, async (i) => void (await is(i))))

const kisi = (d: DocumentData): Kisi => ({
  eposta: d.eposta, rol: d.rol === 'admin' ? 'admin' : 'uye', ana: d.ana === true, ad: d.ad || undefined, uyelik: d.sonGiris ? iso(d.uyelik) : undefined, sonGiris: iso(d.sonGiris),
  renk: typeof d.renk === 'number' ? d.renk : undefined,
})

export class FirebaseGiris implements GirisKatmani {
  private mesaj?: string

  constructor(private temizle: () => Promise<void>) {}

  dinle(haber: (d: OturumDurumu) => void) {
    let birak = () => {}
    const kimlikBirak = onAuthStateChanged(kimlik, (u) => {
      birak()
      birak = () => {}
      if (u) {
        haber({ tur: 'bekle' })
        birak = this.kaydiniDinle(u, haber)
        return
      }
      const mesaj = this.mesaj
      this.mesaj = undefined
      void this.temizle()
      haber({ tur: 'disarida', mesaj })
    })
    return () => {
      kimlikBirak()
      birak()
    }
  }

  /** Kişinin izin kaydını açık tuttuğu sürece izler: izin kalkarsa oturum hemen kapanır. */
  private kaydiniDinle(u: User, haber: (d: OturumDurumu) => void) {
    const belge = kisiBelgesi((u.email ?? '-').toLowerCase())
    const ad = (u.displayName ?? '').slice(0, 100)
    let bitti = false
    let sonGiris: string | undefined
    let yazildi = 0

    const reddet = async () => {
      if (bitti) return
      bitir()
      haber({ tur: 'bekle' })
      this.mesaj = IZIN_YOK
      await this.temizle()
      // Giriş denemesinin Firebase'de açtığı hesap da kalmasın. Eski oturumlarda silinemez, çıkış yeter.
      await deleteUser(u).catch(() => signOut(kimlik))
    }
    // Dinleme açık kalır; bağlantı gelince kişi kendiliğinden içeri alınır.
    const baglantiYok = () => haber({ tur: 'baglantisiz' })
    const bozuldu = (h: unknown) => {
      if (bitti) return
      if (kod(h) === 'permission-denied') return void reddet()
      console.warn(h)
      if (kod(h) === 'unavailable') return baglantiYok()
      haber({ tur: 'disarida', mesaj: hataMetni(h) ?? 'Bir sorun oldu. Sayfayı yenile.' })
    }

    /** Saatte en fazla bir kez; saati sunucu yazar. Üyelik yalnızca ilk girişte başlar. Kurallar da bunları denetler. */
    const girisiYaz = () => {
      const simdi = suAn()
      if (bitti || document.visibilityState !== 'visible' || simdi - yazildi < SAAT) return
      if (sonGiris && simdi - Date.parse(sonGiris) < SAAT + 6e4) return
      yazildi = simdi
      updateDoc(belge, { ad, sonGiris: serverTimestamp(), ...(!sonGiris && { uyelik: serverTimestamp() }) }).catch(console.warn)
    }

    const kayitBirak = onSnapshot(
      belge,
      { includeMetadataChanges: true },
      (s) => {
        if (bitti) return
        if (!s.exists()) {
          if (s.metadata.fromCache) return baglantiYok()
          // Belge yoksa yalnızca ana admin buraya gelebilir; kurallar başkasının kayıt açmasını reddeder.
          if (yazildi) return
          yazildi = suAn()
          setDoc(belge, { eposta: belge.id, rol: 'admin', ana: true, ad, uyelik: serverTimestamp(), sonGiris: serverTimestamp() }).catch(bozuldu)
          return
        }
        // Kendi yazdığımız kayıt sunucudan onaylanmadan içeri alınmaz.
        if (s.metadata.hasPendingWrites) return
        const k = kisi(s.data())
        sonGiris = k.sonGiris
        haber({ tur: 'iceride', kullanici: { id: u.uid, rol: k.rol, ana: k.ana, ad: k.ad ?? (ad || undefined), eposta: k.eposta, uyelik: k.uyelik, renk: k.renk, okunanDuyurular: s.data().okunanDuyurular, gorulenSurum: s.data().gorulenSurum } })
        girisiYaz()
      },
      bozuldu,
    )
    document.addEventListener('visibilitychange', girisiYaz)
    const bitir = () => {
      bitti = true
      kayitBirak()
      document.removeEventListener('visibilitychange', girisiYaz)
    }
    return bitir
  }

  async gir() {
    if (uygulamaIci()) throw new Error(GIRIS_HATALARI['auth/operation-not-supported-in-this-environment'])
    const google = new GoogleAuthProvider()
    google.setCustomParameters({ prompt: 'select_account' })
    try {
      await yanitBekle(signInWithPopup(kimlik, google))
    } catch (h) {
      // Pencereyi kapatmak hata değildir.
      if (VAZGECTI.includes(kod(h))) return
      if (!kod(h) && h instanceof Error) throw h
      throw girisHatasi(h, 'Giriş yapılamadı. Yeniden dene.')
    }
  }

  async sifreyleGir(metin: string, sifre: string) {
    const eposta = epostaDuzelt(metin)
    await signInWithEmailAndPassword(kimlik, eposta, sifre).catch((h) => {
      throw girisHatasi(h, 'Giriş yapılamadı. Yeniden dene.')
    })
  }

  async sifreSifirla(metin: string) {
    const eposta = epostaDuzelt(metin)
    await sendPasswordResetEmail(kimlik, eposta).catch((h) => {
      // Hesap yoksa bunu söylemeyiz; kimin üye olduğu dışarıdan anlaşılmasın.
      if (kod(h) !== 'auth/user-not-found') throw girisHatasi(h, 'E-posta gönderilemedi. Yeniden dene.')
    })
  }

  sifreVar = () => !!kimlik.currentUser?.providerData.some((p) => p.providerId === 'password')

  async sifreEkle(yeni: string) {
    const u = kimlik.currentUser!
    try {
      // Firebase şifre eklemek için yeni bir giriş ister. Pencere tıklamanın hemen içinde açılmalıdır.
      if (Date.now() - Date.parse(u.metadata.lastSignInTime ?? '1970') > 4 * 6e4) {
        const google = new GoogleAuthProvider()
        google.setCustomParameters({ login_hint: u.email! })
        await reauthenticateWithPopup(u, google)
      }
      await linkWithCredential(u, EmailAuthProvider.credential(u.email!, yeni))
    } catch (h) {
      throw VAZGECTI.includes(kod(h)) ? new Error('Google penceresi kapandı. Şifre eklenmedi.') : girisHatasi(h, 'Şifre eklenemedi. Yeniden dene.')
    }
  }

  async sifreDegistir(eski: string, yeni: string) {
    const u = kimlik.currentUser!
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email!, eski)).catch((h) => {
      throw ['auth/invalid-credential', 'auth/wrong-password'].includes(kod(h)) ? new Error('Eski şifren yanlış.') : girisHatasi(h, 'Şifre değiştirilemedi. Yeniden dene.')
    })
    await updatePassword(u, yeni).catch((h) => {
      throw girisHatasi(h, 'Şifre değiştirilemedi. Yeniden dene.')
    })
  }

  cikis = () => signOut(kimlik)

  async okunduYaz(duyurular: string[], surum?: string) {
    await updateDoc(kisiBelgesi(kimlik.currentUser!.email!.toLowerCase()), { ...(duyurular.length && { okunanDuyurular: arrayUnion(...duyurular) }), ...(surum && { gorulenSurum: surum }) })
  }

  kisileriDinle(haber: (l: Kisi[]) => void, hata: (h: unknown) => void) {
    return onSnapshot(collection(vt, 'izinliler'), (s) => {
      haber(s.docs.map((d) => kisi(d.data({ serverTimestamps: 'estimate' }))))
      // Önceden üyelik eklenme günüyle başlıyordu; henüz girmemiş kişilerde kalan o tarih silinir.
      for (const d of s.docs) if (d.data().uyelik && !d.data().sonGiris && !d.metadata.hasPendingWrites) updateDoc(kisiBelgesi(d.id), { uyelik: deleteField() }).catch(console.warn)
    }, hata)
  }

  async kisiEkle(metin: string, renk: number) {
    const eposta = epostaDuzelt(metin)
    await hemen(async (i) => {
      if ((await i.get(kisiBelgesi(eposta))).exists()) throw new Error('Bu kişi zaten listede.')
      i.set(kisiBelgesi(eposta), { eposta, rol: 'uye', renk })
    })
  }
  kisiCikar = (eposta: string) => hemen(async (i) => i.delete(kisiBelgesi(eposta)))
  rolDegistir = (eposta: string, rol: Rol) => hemen(async (i) => i.update(kisiBelgesi(eposta), { rol }))
}
