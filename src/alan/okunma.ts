import type { Guncelleme } from '../ayarlar/guncellemeler'
import type { Duyuru } from './tipler'

/** Kişinin kendi kaydında duran okundu bilgisi. */
export interface Okunma {
  /** Siteye ilk girdiği an. Öncesinden kalanlar ona yeni sayılmaz. */
  uyelik?: string
  okunanDuyurular?: string[]
  gorulenSurum?: string
}

export const okunmamislar = (l: Duyuru[], k: Okunma) =>
  k.uyelik ? l.filter((d) => d.olusturma > k.uyelik! && !k.okunanDuyurular?.includes(d.id)) : []

/** a daha yeniyse artı, b daha yeniyse eksi. */
export function surumFarki(a: string, b: string) {
  const [x, y] = [a, b].map((s) => s.split('.').map(Number))
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
}

/** Kişinin kaçırdığı güncellemeler, yeniden eskiye. Sitenin açılışı yenilik sayılmaz. */
export const kacirilanlar = (l: Guncelleme[], k: Okunma) =>
  k.uyelik ? l.slice(0, -1).filter((g) => (k.gorulenSurum ? surumFarki(g.surum, k.gorulenSurum) > 0 : g.an > k.uyelik!)) : []
