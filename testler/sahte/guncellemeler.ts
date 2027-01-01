// Testlerde src/ayarlar/guncellemeler.ts'in yerine geçer: istenirse gerçek listenin üstüne iki örnek ekler.
import { GUNCELLEMELER as GERCEK, type Guncelleme } from '../../src/ayarlar/guncellemeler'
export type { Guncelleme }

const ORNEK: Guncelleme[] = [
  { surum: '98.1.1', baslik: 'Küçük düzeltmeler', an: new Date(Date.now() - 36e5).toISOString(), ozet: 'Birkaç küçük sorun giderildi.', duzeltme: ['Süreler artık doğru ilerliyor.'] },
  { surum: '98.1.0', baslik: 'Birden fazla eş', an: '2026-11-22T10:00:00Z', ozet: 'Bir balığın bütün eşleri kartında görünüyor.', yeni: ['Bir balığa birden fazla eş bağlanabiliyor.', 'Duyurular günlere ayrıldı.'], iyilestirme: ['Aile bölümünde boş alanlar gizleniyor.'] },
]
export const GUNCELLEMELER: Guncelleme[] = localStorage.getItem('sahte.yenilik') ? [...ORNEK, ...GERCEK.map((g) => ({ ...g, an: '2026-06-05T10:00:00Z' }))] : GERCEK
