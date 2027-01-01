import type { Okunma } from '../alan/okunma'

export type Rol = 'admin' | 'uye'

export interface Kullanici extends Okunma {
  id: string
  rol: Rol
  ad?: string
  eposta: string
  /** Ana admin mi? Kart kayıt bilgisini yalnızca o görür. */
  ana?: boolean
  /** Profil renginin sırası; eklenirken seçilir ve değişmez. */
  renk?: number
}

export type OturumDurumu =
  | { tur: 'bekle' }
  /** Oturum açık ama sunucuya ulaşılamıyor; bağlantı gelince kendiliğinden sürer. */
  | { tur: 'baglantisiz' }
  | { tur: 'disarida'; mesaj?: string }
  | { tur: 'iceride'; kullanici: Kullanici }

/** İzinli listedeki bir kişi. Kimliği e-postasıdır. */
export interface Kisi {
  eposta: string
  rol: Rol
  /** Ana adminin rolü değişmez, listeden çıkarılamaz. */
  ana?: boolean
  ad?: string
  /** Henüz girmemiş kişide yoktur. */
  uyelik?: string
  sonGiris?: string
  renk?: number
}

/** Giriş ve izinli kişiler. Asıl denetim firestore.rules dosyasındadır, burası yalnızca arayüze bilgi verir. */
export interface GirisKatmani {
  dinle(haber: (d: OturumDurumu) => void): () => void
  /** Tıklamanın hemen içinde çağrılmalı; yoksa tarayıcı Google penceresini engeller. */
  gir(): Promise<void>
  sifreyleGir(eposta: string, sifre: string): Promise<void>
  /** Yeni şifre belirleme bağlantısını e-postayla gönderir. */
  sifreSifirla(eposta: string): Promise<void>
  /** İlk giriş Google iledir; kişi sonradan şifre eklemediyse false. */
  sifreVar(): boolean
  sifreEkle(yeni: string): Promise<void>
  sifreDegistir(eski: string, yeni: string): Promise<void>
  cikis(): Promise<void>
  /** Gördüğü duyuruları ve güncellemeyi kişinin kendi kaydına ekler. */
  okunduYaz(duyurular: string[], surum?: string): Promise<void>
  kisileriDinle(haber: (l: Kisi[]) => void, hata: (h: unknown) => void): () => void
  kisiEkle(eposta: string, renk: number): Promise<void>
  kisiCikar(eposta: string): Promise<void>
  rolDegistir(eposta: string, rol: Rol): Promise<void>
}

export const IZIN_YOK = 'Bu siteye giriş iznin yok.'

export const EN_KISA_SIFRE = 8

export function epostaDuzelt(metin: string) {
  const e = metin.trim().toLowerCase()
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(e)) throw new Error('Geçerli bir e-posta adresi yaz.')
  return e
}
