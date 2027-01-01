import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { bosVeri, yeniKayit, type Kart } from '../src/alan/tipler'
import type { OturumDurumu } from '../src/giris/katman'
import { sunucu, Timestamp } from './sahte/firestore'

vi.mock('firebase/app', () => ({ initializeApp: () => ({}) }))
vi.mock('firebase/firestore', () => import('./sahte/firestore'))
const auth = vi.hoisted(() => ({ kisi: null as null | { uid: string; email: string; displayName: string }, haber: (_: unknown) => {}, silinen: 0, cikis: 0, cagri: [] as string[], hata: '' }))
vi.mock('firebase/auth', () => {
  const kapat = async () => { auth.cikis++; auth.kisi = null; auth.haber(null) }
  const is = (ad: string) => async (..._: unknown[]) => {
    auth.cagri.push(ad)
    if (auth.hata) throw Object.assign(new Error(), { code: auth.hata })
  }
  return {
    getAuth: () => ({ get currentUser() { return auth.kisi } }),
    EmailAuthProvider: { credential: () => ({}) },
    linkWithCredential: is('ekle'), reauthenticateWithPopup: is('google'), reauthenticateWithCredential: is('eski'), updatePassword: is('yeni'),
    sendPasswordResetEmail: is('posta'), signInWithEmailAndPassword: is('gir'),
    GoogleAuthProvider: class { setCustomParameters() {} },
    onAuthStateChanged: (_: unknown, h: (u: unknown) => void) => { auth.haber = h; queueMicrotask(() => h(auth.kisi)); return () => {} },
    signInWithPopup: async () => {},
    signOut: kapat,
    deleteUser: async () => { auth.silinen++; await kapat() },
  }
})
const kutu = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (a: string) => kutu.get(a) ?? null, setItem: (a: string, d: string) => void kutu.set(a, d), removeItem: (a: string) => void kutu.delete(a) })
vi.stubGlobal('document', { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} })

const { FirebaseDepo } = await import('../src/veri/firebase/firebaseDepo')
const { FirebaseGiris } = await import('../src/giris/firebaseGiris')
const { Onbellek } = await import('../src/veri/onbellek')

const bekle = (ms = 30) => new Promise((t) => setTimeout(t, ms))
const kart = (id: string, ek: Partial<Kart> = {}): Kart => ({ ...yeniKayit(), id, turId: 'lepistes', ...ek })
const resim = (m: string) => new Blob([m], { type: 'image/jpeg' })
let n = 0
beforeEach(() => {
  sunucu.sifirla()
  kutu.clear()
  n++
})

describe('Firestore deposu', () => {
  const ac = (ad = 'a') => new FirebaseDepo(new Onbellek(`onbellek-${n}-${ad}`))

  it('ilk açılışta yalnızca hazır türler yazılır; üye bunu yapamaz ama hata da görmez', async () => {
    sunucu.izin = (i) => i === 'oku'
    expect(await ac('uye').oku()).toEqual(bosVeri())
    sunucu.izin = () => true
    const v = await ac().oku()
    expect(v.turler).toHaveLength(6)
    expect(Object.values({ ...v, turler: [] }).flat()).toEqual([])
  })
  it('ikinci açılışta yalnızca sayaç okunur, değişen tablo yeniden iner', async () => {
    const d = ac()
    await d.oku()
    await d.uygula(['a', 'b', 'c'].map((id) => ({ tablo: 'kartlar' as const, koy: kart(id) })))
    await bekle()
    sunucu.okuma = 0
    const tekrar = ac()
    expect((await tekrar.oku()).kartlar).toHaveLength(3)
    expect(sunucu.okuma).toBe(1)
    const haber = vi.fn()
    tekrar.degisince(haber)
    const baskaCihaz = ac('baska')
    await baskaCihaz.oku()
    await baskaCihaz.uygula([{ tablo: 'kartlar', koy: kart('d') }])
    await bekle()
    expect(haber).toHaveBeenCalled()
    sunucu.okuma = 0
    expect((await tekrar.oku()).kartlar).toHaveLength(4)
    expect(sunucu.okuma).toBe(4) // yalnızca kartlar; türler yeniden okunmaz
  })
  it('kendi yazdığını yeniden okumaz, arada başkası yazdıysa okur', async () => {
    const d = ac()
    await d.oku()
    await bekle()
    const haber = vi.fn()
    d.degisince(haber)
    sunucu.okuma = 0
    await d.uygula([{ tablo: 'kartlar', koy: kart('a', { ad: undefined }) }])
    await bekle()
    expect(haber).not.toHaveBeenCalled()
    expect(sunucu.okuma).toBe(1)
    sunucu.disaridan({ 'kartlar/x': { ...kart('x') }, 'durum/surum': { turler: 1, kartlar: 2 } })
    expect(haber).toHaveBeenCalled()
    expect((await d.oku()).kartlar.map((k) => k.id).sort()).toEqual(['a', 'x'])
  })
  it('fotoğraf boyları ayrı belgelerdedir; önizlemeler onarlı, büyük boy tek ve bir kez iner', async () => {
    const d = ac()
    await d.oku()
    for (let i = 0; i < 12; i++) await d.fotoKoy({ ...yeniKayit(), id: `f${i}`, genislik: 4, yukseklik: 3 }, resim('büyük'), resim('kck'))
    expect(sunucu.belgeler.get('fotolar/f1')).toMatchObject({ boyut: 10 })
    const baska = ac('baska')
    await baska.oku()
    const oku = vi.fn(sunucu.izin)
    sunucu.izin = oku
    const l = await Promise.all(Array.from({ length: 12 }, (_, i) => baska.fotoOku(`f${i}`, 'kucuk')))
    expect(await l[11]!.text()).toBe('kck')
    expect(oku.mock.calls.map((c) => c[1])).toEqual(['onizlemeler', 'onizlemeler'])
    oku.mockClear()
    await Promise.all([baska.fotoOku('f1', 'buyuk'), baska.fotoOku('f1', 'buyuk')])
    await baska.fotoOku('f1', 'buyuk')
    expect(oku.mock.calls.map((c) => c[1])).toEqual(['buyukler/f1'])
    expect(await baska.fotoOku('yok', 'kucuk')).toBeUndefined()
  })
  it('geri yükleme kayıtları tek seferde değiştirir, artık kullanılmayan fotoğrafı siler', async () => {
    const d = ac()
    await d.oku()
    await d.uygula([{ tablo: 'kartlar', koy: kart('eski') }])
    for (const id of ['eskiF', 'yeniF']) await d.fotoKoy({ ...yeniKayit(), id, genislik: 1, yukseklik: 1 }, resim('b'), resim('k'))
    const f = (await d.oku()).fotolar.find((x) => x.id === 'yeniF')!
    await d.hepsiniDegistir({ ...bosVeri(), kartlar: [kart('yeni')], fotolar: [f] })
    const v = await ac('temiz').oku()
    expect([v.kartlar.map((k) => k.id), v.turler, v.fotolar.map((x) => x.id)]).toEqual([['yeni'], [], ['yeniF']])
    expect(['buyukler/eskiF', 'onizlemeler/eskiF'].some((y) => sunucu.belgeler.has(y))).toBe(false)
  })
  it('bağlantı, yetki ve kota hataları anlaşılır; kaydedilmeyen ekranda kalmaz', async () => {
    const d = ac()
    await d.oku()
    sunucu.cevrimdisi = true
    await expect(d.uygula([{ tablo: 'kartlar', koy: kart('a') }])).rejects.toThrow('İnternetini')
    await expect(ac('kapali').oku()).rejects.toThrow('İnternetini')
    sunucu.cevrimdisi = false
    sunucu.izin = (i) => i === 'oku'
    await expect(d.uygula([{ tablo: 'kartlar', koy: kart('a') }])).rejects.toThrow('yetkin yok')
    sunucu.izin = () => { throw Object.assign(new Error(), { code: 'resource-exhausted' }) }
    await expect(d.uygula([{ tablo: 'kartlar', koy: kart('a') }])).rejects.toThrow('sınırı doldu')
    sunucu.izin = () => true
    expect((await d.oku()).kartlar).toEqual([])
  })
  it('temizlenince cihazda kopya kalmaz', async () => {
    const d = ac()
    await d.oku()
    await d.temizle()
    expect(await new Onbellek(`onbellek-${n}-a`).tabloOku('turler')).toBeUndefined()
  })
})

describe('giriş', () => {
  const ANA = 'ana@ornek.test'
  const saatOnce = (s: number) => new Timestamp(Date.now() - s * 36e5)
  /** firestore.rules'taki okuma kuralının özü: listede olmayan kendi kaydını da okuyamaz. */
  const kural = () => (sunucu.izin = (_, yol) => auth.kisi?.email === ANA || sunucu.belgeler.has(yol))
  async function gir(email: string) {
    Object.assign(auth, { kisi: { uid: 'u', email, displayName: 'Ad Soyad' }, silinen: 0, cikis: 0 })
    const temizle = vi.fn(async () => {})
    const durumlar: OturumDurumu[] = []
    const birak = new FirebaseGiris(temizle).dinle((d) => durumlar.push(d))
    await bekle()
    return { durumlar, son: () => durumlar.at(-1)!, temizle, birak }
  }
  beforeEach(kural)

  it('ana admin ilk girişte kendiliğinden admin olur', async () => {
    const o = await gir(ANA)
    expect(o.son()).toMatchObject({ tur: 'iceride', kullanici: { rol: 'admin', ad: 'Ad Soyad' } })
    expect(sunucu.belgeler.get(`izinliler/${ANA}`)).toMatchObject({ rol: 'admin', ana: true })
    expect(sunucu.yazma).toHaveLength(1)
    o.birak()
  })
  it('listede olmayan kişi içeri giremez, hesabı silinir, hiçbir şey yazılmaz', async () => {
    const o = await gir('yabanci@ornek.test')
    expect(o.son()).toEqual({ tur: 'disarida', mesaj: 'Bu siteye giriş iznin yok.' })
    expect(o.durumlar.some((d) => d.tur === 'iceride')).toBe(false)
    expect([auth.silinen, auth.cikis, sunucu.yazma]).toEqual([1, 1, []])
  })
  it('son giriş saatte en fazla bir kez yazılır; üye başka alan yazmaz', async () => {
    const yol = 'izinliler/uye@ornek.test'
    sunucu.belgeler.set(yol, { eposta: 'uye@ornek.test', rol: 'uye', uyelik: saatOnce(99), sonGiris: saatOnce(0.5) })
    ;(await gir('Uye@ornek.test')).birak()
    expect(sunucu.yazma).toEqual([])
    sunucu.belgeler.set(yol, { ...sunucu.belgeler.get(yol), sonGiris: saatOnce(2) })
    const o = await gir('uye@ornek.test')
    expect(sunucu.yazma).toEqual([yol])
    expect(sunucu.belgeler.get(yol)).toMatchObject({ rol: 'uye', ad: 'Ad Soyad' })
    o.birak()
  })
  it('okundu bilgisi yalnızca kişinin kendi kaydına eklenir ve hemen geri gelir', async () => {
    const yol = 'izinliler/uye@ornek.test'
    const ilk = { eposta: 'uye@ornek.test', rol: 'uye', uyelik: saatOnce(99), sonGiris: saatOnce(0), okunanDuyurular: ['a'] }
    sunucu.belgeler.set(yol, ilk)
    const o = await gir('Uye@ornek.test')
    const g = new FirebaseGiris(async () => {})
    await g.okunduYaz(['a', 'b'], '1.2.0')
    await g.okunduYaz(['c'])
    expect(sunucu.yazma).toEqual([yol, yol])
    expect(sunucu.belgeler.get(yol)).toEqual({ ...ilk, okunanDuyurular: ['a', 'b', 'c'], gorulenSurum: '1.2.0' })
    expect(o.son()).toMatchObject({ kullanici: { rol: 'uye', okunanDuyurular: ['a', 'b', 'c'], gorulenSurum: '1.2.0' } })
    o.birak()
  })
  it('üyelik ilk girişte sunucu saatiyle başlar, sonra değişmez', async () => {
    const yol = 'izinliler/uye@ornek.test'
    sunucu.belgeler.set(yol, { eposta: 'uye@ornek.test', rol: 'uye', renk: 3, uyelik: saatOnce(99) })
    const o = await gir('uye@ornek.test')
    const ilk = sunucu.belgeler.get(yol)!
    expect(Date.now() - (ilk.uyelik as Timestamp).ms).toBeLessThan(5000)
    expect(o.durumlar.find((d) => d.tur === 'iceride')).toMatchObject({ kullanici: { uyelik: undefined } })
    expect(o.son()).toMatchObject({ kullanici: { uyelik: (ilk.uyelik as Timestamp).toDate().toISOString() } })
    o.birak()
    sunucu.belgeler.set(yol, { ...ilk, sonGiris: saatOnce(2) })
    ;(await gir('uye@ornek.test')).birak()
    expect(sunucu.belgeler.get(yol)!.uyelik).toBe(ilk.uyelik)
    expect((sunucu.belgeler.get(yol)!.sonGiris as Timestamp).ms).toBeGreaterThan(saatOnce(1).ms)
  })
  it('davet edilene üyelik tarihi yazılmaz; eskiden kalan yanlış tarih yalnızca girmemişte silinir', async () => {
    const o = await gir(ANA)
    const g = new FirebaseGiris(async () => {})
    await g.kisiEkle('Yeni@ornek.test', 4)
    expect(sunucu.belgeler.get('izinliler/yeni@ornek.test')).toEqual({ eposta: 'yeni@ornek.test', rol: 'uye', renk: 4 })
    const giren = { eposta: 'b@ornek.test', rol: 'uye', uyelik: saatOnce(9), sonGiris: saatOnce(3) }
    sunucu.disaridan({ 'izinliler/a@ornek.test': { eposta: 'a@ornek.test', rol: 'uye', uyelik: saatOnce(5) }, 'izinliler/b@ornek.test': giren })
    sunucu.yazma = []
    const haber = vi.fn()
    const birak = g.kisileriDinle(haber, () => {})
    await bekle()
    expect(sunucu.yazma).toEqual(['izinliler/a@ornek.test'])
    expect(sunucu.belgeler.get('izinliler/a@ornek.test')).toEqual({ eposta: 'a@ornek.test', rol: 'uye' })
    expect(sunucu.belgeler.get('izinliler/b@ornek.test')).toEqual(giren)
    expect(haber.mock.calls[0][0].find((k: { eposta: string }) => k.eposta === 'a@ornek.test').uyelik).toBeUndefined()
    birak()
    o.birak()
  })
  it('çıkarılan kişinin açık sayfası hemen kapanır, rol değişikliği hemen görünür', async () => {
    const yol = 'izinliler/uye@ornek.test'
    const kayit = { eposta: 'uye@ornek.test', rol: 'uye', uyelik: saatOnce(99), sonGiris: saatOnce(0) }
    sunucu.belgeler.set(yol, kayit)
    const o = await gir('uye@ornek.test')
    sunucu.disaridan({ [yol]: { ...kayit, rol: 'admin' } })
    expect(o.son()).toMatchObject({ tur: 'iceride', kullanici: { rol: 'admin' } })
    sunucu.disaridan({ [yol]: null })
    await bekle()
    expect(o.son()).toEqual({ tur: 'disarida', mesaj: 'Bu siteye giriş iznin yok.' })
    expect(o.temizle).toHaveBeenCalled()
  })
  it('şifre: eskisi doğrulanmadan değişmez, oturum eskiyse önce Google sorulur', async () => {
    const g = new FirebaseGiris(async () => {})
    const kisi = (dakika: number) => Object.assign(auth, { cagri: [], hata: '', kisi: { uid: 'u', email: 'uye@ornek.test', displayName: '', providerData: [{ providerId: 'google.com' }], metadata: { lastSignInTime: new Date(Date.now() - dakika * 6e4).toUTCString() } } })
    kisi(1)
    expect(g.sifreVar()).toBe(false)
    await g.sifreEkle('x')
    expect(auth.cagri).toEqual(['ekle'])
    kisi(60)
    await g.sifreEkle('x')
    expect(auth.cagri).toEqual(['google', 'ekle'])
    kisi(60)
    await g.sifreDegistir('a', 'b')
    expect(auth.cagri).toEqual(['eski', 'yeni'])
    auth.cagri = []
    auth.hata = 'auth/invalid-credential'
    await expect(g.sifreDegistir('a', 'b')).rejects.toThrow('Eski şifren yanlış')
    expect(auth.cagri).toEqual(['eski'])
    await expect(g.sifreyleGir('uye@ornek.test', 'x')).rejects.toThrow('E-posta ya da şifre yanlış')
    auth.hata = 'auth/user-not-found'
    await expect(g.sifreSifirla('yok@ornek.test')).resolves.toBeUndefined()
    auth.hata = ''
  })
  it('bağlantı hatası izin hatası sanılmaz', async () => {
    sunucu.cevrimdisi = true
    const o = await gir('uye@ornek.test')
    expect(o.son()).toMatchObject({ tur: 'disarida', mesaj: expect.stringContaining('Bağlantı') })
    expect([auth.silinen, auth.cikis]).toEqual([0, 0])
    o.birak()
  })
})
