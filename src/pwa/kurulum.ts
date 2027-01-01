import { useSyncExternalStore } from 'react'
import { SITE } from '../ayarlar/site'

/** Chrome, Edge ve Samsung tarayıcısının verdiği yükleme penceresi. */
interface YuklemeOlayi extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const KAPANDI = 'akvaryum.yukleme-onerisi'

const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
/** Site şu anda yüklü uygulama olarak mı açık? */
export const uygulamada = () => matchMedia('(display-mode: standalone)').matches || !!(navigator as { standalone?: boolean }).standalone
export const iosUygulamasi = () => IOS && uygulamada()
export const telefonda = () => matchMedia('(pointer: coarse) and (max-width: 1023px)').matches

let olay: YuklemeOlayi | null = null
let yuklendi = false
let kapandi = localStorage.getItem(KAPANDI) === '1'
const dinleyenler = new Set<() => void>()
const haberVer = () => dinleyenler.forEach((d) => d())

export const oneriyiKapat = () => {
  kapandi = true
  localStorage.setItem(KAPANDI, '1')
  haberVer()
}

/** Olay sayfa açılırken bir kez gelir; kaçırılmasın diye site çizilmeden dinlenir. */
export function kurulumuIzle() {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    olay = e as YuklemeOlayi
    haberVer()
  })
  addEventListener('appinstalled', () => {
    olay = null
    yuklendi = true
    oneriyiKapat()
  })
  if (IOS && !uygulamada()) void acilisResmi()
}

/** 'pencere': tarayıcının kendi penceresi. 'adimlar': iPhone'da elle eklenir. Yüklüyse ya da yüklenemiyorsa boştur. */
const yol = () => (yuklendi || uygulamada() ? undefined : olay ? 'pencere' : IOS ? 'adimlar' : undefined)

const dinle = (d: () => void) => {
  dinleyenler.add(d)
  return () => void dinleyenler.delete(d)
}
export const useYukleme = () => useSyncExternalStore(dinle, yol)
export const useOneriKapali = () => useSyncExternalStore(dinle, () => kapandi)

export async function yuklemePenceresi() {
  const e = olay
  olay = null // Her olay bir kez kullanılır; vazgeçilirse tarayıcı yenisini gönderir.
  haberVer()
  await e?.prompt()
}

/** iPhone açılışta beyaz ekran göstermesin: bu ekranın boyunda koyu, simgeli bir açılış resmi verilir. */
async function acilisResmi() {
  const simge = new Image()
  simge.src = './simge/uygulama-512.png'
  await simge.decode()
  const t = document.createElement('canvas')
  t.width = Math.min(screen.width, screen.height) * devicePixelRatio
  t.height = Math.max(screen.width, screen.height) * devicePixelRatio
  const c = t.getContext('2d')!
  c.fillStyle = '#07090c'
  c.fillRect(0, 0, t.width, t.height)
  const en = 128 * devicePixelRatio
  c.drawImage(simge, (t.width - en) / 2, (t.height - en) / 2, en, en)
  document.head.append(Object.assign(document.createElement('link'), { rel: 'apple-touch-startup-image', href: t.toDataURL(), title: SITE.ad }))
}
