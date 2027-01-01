import type { GunlukKaydi, GunlukYeri } from './tipler'

/** Yalnızca yılı bilinen kayıt yılın sonuncu bölümünde, kendi başlığı altında durur. */
export const gunlukAyi = (g: GunlukKaydi) => `${g.tarih.yil}-${String(g.tarih.ay ?? 0).padStart(2, '0')}`

/** Günü belli kaydın yeri tarihidir. Belirsiz olan elle yerleştirilmediyse ayın 1'i sayılır. */
function yeri(g: GunlukKaydi): GunlukYeri {
  const ay = gunlukAyi(g)
  if (!g.tarih.gun && g.yer?.ay === ay) return g.yer
  return { ay, gun: g.tarih.gun ?? 1, an: g.olusturma ?? '', n: 0 }
}

/** Yeniden eskiye, herkeste aynı sıra. */
export const gunlukSirasi = (l: GunlukKaydi[]) =>
  l.map((g) => ({ g, y: yeri(g) }))
    .sort(({ g: a, y: x }, { g: b, y }) =>
      y.ay.localeCompare(x.ay) || y.gun - x.gun || y.an.localeCompare(x.an) || x.n - y.n || a.id.localeCompare(b.id))
    .map(({ g }) => g)

/** Günü belirsiz kaydı aynı ayda hedefin hemen üstüne ya da altına koyar. Yalnızca taşınan kayıt değişir. */
export function gunlukTasi(l: GunlukKaydi[], id: string, hedefId: string, yon: 'ust' | 'alt'): GunlukKaydi | undefined {
  const g = l.find((x) => x.id === id)
  const hedef = l.find((x) => x.id === hedefId)
  if (!g || !hedef || g === hedef || g.tarih.gun || gunlukAyi(g) !== gunlukAyi(hedef)) return
  const ay = gunlukAyi(g)
  const digerleri = gunlukSirasi(l.filter((x) => x !== g && gunlukAyi(x) === ay))
  const sira = digerleri.indexOf(hedef) + (yon === 'alt' ? 1 : 0)
  const ust = digerleri[sira - 1] && yeri(digerleri[sira - 1])
  const alt = digerleri[sira] && yeri(digerleri[sira])
  // En üste konan, ayın son gününden de sonra sayılır.
  const { gun, an, n } = ust ?? { gun: 32, an: '', n: (alt?.gun === 32 ? alt.n : 1) - 2 }
  const arada = alt && alt.gun === gun && alt.an === an
  return { ...g, yer: { ay, gun, an, n: arada ? (n + alt.n) / 2 : n + 1 } }
}
