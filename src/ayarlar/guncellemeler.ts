/**
 * Sitenin yenilikleri, en yeni en üstte. Her yayında buraya bir kayıt eklenir:
 * büyük yenilikte 2.0.0, yeni özellikte 1.1.0, küçük düzeltmede 1.0.1.
 * Depo herkese açıktır: isim, e-posta ya da güvenlik ayrıntısı yazılmaz.
 */
export interface Guncelleme {
  surum: string
  baslik: string
  /** Yayınlandığı an. */
  an: string
  ozet: string
  yeni?: string[]
  iyilestirme?: string[]
  duzeltme?: string[]
}

export const GUNCELLEMELER: Guncelleme[] = [
  {
    surum: '1.4.0',
    baslik: 'Günlükte artık sayım var',
    an: '2027-01-01T21:33:51Z',
    ozet: 'Karides, neon ve salyangozların sayısı zamanla nasıl değişiyor, gör.',
    yeni: [
      'Günlüğe sayım eklendi: renk ya da çeşide göre kaç tane olduğu ve önceki sayımla farkı yazıyor.',
      'Grup kartlarında son sayım ve sayım geçmişi görünüyor.',
    ],
    iyilestirme: ['Salyangozlarda yalnızca büyükler sayılıyor.'],
  },
  {
    surum: '1.3.0',
    baslik: 'Balıkların nereden geldiği artık tek dokunuşta',
    an: '2027-01-01T21:14:09Z',
    ozet: 'Aynı yerden alınan balıkları bir arada gör, gruplardaki değişimi izle.',
    yeni: [
      'Kartta alındığı yerin adına basınca oradan gelen bütün balıklar görünüyor.',
      'Grup kartlarında alımlar ve kayıplar ayrı ayrı yazıyor.',
    ],
    iyilestirme: [
      'Balıklar sayfası lepisteslerle açılıyor, arama bütün türlere bakıyor.',
      'Kartlarda yalnızca o türe uygun bilgiler görünüyor.',
      'Ana sayfadaki duyurular ve olaylar kısaldı, hepsi "Tümünü gör" ile açılıyor.',
    ],
    duzeltme: ['Günü bilinmeyen olaylarda yalnızca ay ve yıl yazıyor.', 'Uzun isimler satır ortasında bölünmüyor.'],
  },
  {
    surum: '1.2.0',
    baslik: 'Site artık uygulama gibi yüklenebiliyor',
    an: '2027-01-01T18:44:01Z',
    ozet: 'Telefonuna ya da bilgisayarına ekle, tek dokunuşla aç.',
    yeni: [
      'Profil menüsündeki "Uygulamayı yükle" ile site ana ekrana ekleniyor.',
      'Akvaryumda doğan balıkların yaşı kapakta yazıyor.',
    ],
    iyilestirme: ['İnternet yokken boş sayfa yerine "Bağlantı yok" ekranı açılıyor.', 'Yeni sürüm çıkınca haber veriliyor.'],
    duzeltme: ['"Yeni" etiketi artık yalnızca gerçekten yeni balıklarda görünüyor.'],
  },
  {
    surum: '1.1.0',
    baslik: 'Yenilikler artık karşına çıkıyor',
    an: '2027-01-01T18:10:58Z',
    ozet: 'Kaçırdığın duyuruları ve yenilikleri siteye girince görürsün.',
    yeni: [
      'Önemli duyurular ve yenilikler girişte bir kez karşına çıkıyor.',
      'Okumadığın duyuruların sayısı menüde kırmızı görünüyor.',
      'Sitedeki yenilikler Güncellemeler sayfasında toplandı.',
      'Bir balığın birden fazla eşi görünebiliyor.',
    ],
    iyilestirme: ['Site artık herkeste koyu renkte açılıyor.', 'Duyurular günlere göre ayrılıyor.'],
    duzeltme: ['Duyuruların ne kadar önce yayınlandığı artık doğru görünüyor.'],
  },
  {
    surum: '1.0.0',
    baslik: 'Sitemiz kuruldu',
    an: '2027-01-01T17:20:20Z',
    ozet: 'Akvaryumumuzun artık bir sitesi var.',
    yeni: ['Balıklar, bitkiler, günlük ve duyurular tek bir yerde.'],
  },
]
