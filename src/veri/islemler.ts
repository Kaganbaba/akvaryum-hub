import {
  copKalanGun, ebeveynAlani, etiketSecimi, esAdListesi, esIdleri, esleriDuzenle, kaliciSilme, kartAdi, kartHatalari, kartHazirla, kayittakiFotolar, kullanilanFotolar, olumMetni, saglikKayitlari, yavrulariDuzenle,
} from '../alan/kurallar'
import { simdiIso as simdi } from '../alan/saat'
import { bugun } from '../alan/tarih'
import {
  yeniKayit, type Degisiklik, type Duyuru, type GunlukKaydi, type Kart, type Kayit, type SaglikKaydi, type TabloAdi, type Tablolar, type Vefat, type Veri,
} from '../alan/tipler'
import type { Depo } from './depo'

export interface Yayin {
  duyuru?: Pick<Duyuru, 'baslik' | 'metin' | 'kapak' | 'kartId' | 'giristeGoster'>
  gunluk?: Pick<GunlukKaydi, 'tur' | 'tarih' | 'metin' | 'kartIds'>
}

interface Ortam {
  depo: Depo
  oku(): Veri
  /** Yazma başarılı olunca ekrandaki veriyi günceller. */
  yazildi(d: Degisiklik[]): void
  /** Yarım kalan formların kullandığı fotoğraflar silinmez. */
  taslakFotolari?(): Set<string>
  /** Kişinin kendi yayınladığı duyuru ona okunmamış görünmez. */
  duyuruldu?(id: string): void
}

/** Sitenin yaptığı bütün işler. Sayfalar veriyi yalnızca bunlarla değiştirir. */
export function islemlerOlustur({ depo, oku, yazildi, taslakFotolari, duyuruldu }: Ortam) {
  async function yaz(d: Degisiklik[]) {
    await depo.uygula(d)
    const eski = new Set(oku().duyurular.map((x) => x.id))
    yazildi(d)
    for (const x of d) if (x.tablo === 'duyurular' && 'koy' in x && !eski.has(x.koy.id)) duyuruldu?.(x.koy.id)
  }

  function yayinlar({ duyuru, gunluk }: Yayin): Degisiklik[] {
    const d: Degisiklik[] = []
    if (duyuru) d.push({ tablo: 'duyurular', koy: { ...yeniKayit(), ...duyuru } })
    if (gunluk) d.push({ tablo: 'gunluk', koy: { ...yeniKayit(), ...gunluk } })
    return d
  }

  /** Artık hiçbir kayıtta ve taslakta geçmeyen fotoğrafları siler. */
  async function fotolariTemizle(adaylar: string[]) {
    const kullanilan = kullanilanFotolar(oku())
    const taslak = taslakFotolari?.() ?? new Set()
    const silinecek = [...new Set(adaylar)].filter((f) => !kullanilan.has(f) && !taslak.has(f))
    for (const f of silinecek) await depo.fotoSil(f)
    if (silinecek.length) yazildi(silinecek.map((sil) => ({ tablo: 'fotolar', sil })))
  }

  async function kaydet<T extends TabloAdi>(tablo: T, kayit: Tablolar[T], yayin: Yayin = {}) {
    const eski = (oku()[tablo] as Kayit[]).find((k) => k.id === kayit.id)
    // Form bir süre açık kalmış olabilir: kaydın zamanı yazıldığı andır. Düzenlemede ilk zamanı değişmez.
    const an = simdi()
    await yaz([{ tablo, koy: { ...kayit, olusturma: eski ? eski.olusturma : an, guncelleme: an } } as Degisiklik, ...yayinlar(yayin)])
    if (eski) await fotolariTemizle(kayittakiFotolar(eski))
  }

  const olumKaydi = (id: string) => oku().gunluk.find((g) => g.olumKartId === id && !g.silindi)

  /** Otomatik yazılan ölüm metni; önceki sürüm sebep yokken yalnızca ilk cümleyi yazıyordu. */
  const otomatikMi = (metin: string | undefined, kart: Kart, v: Veri) => metin === olumMetni(kart, v.turler) || metin === `${kartAdi(kart, v.turler)} vefat etti.`

  /** `yavrular` verilirse kartı olan yavruların bağlantıları da ona göre düzenlenir. */
  async function kartKaydet(kart: Kart, yayin: Yayin = {}, yavrular?: string[]) {
    const v = oku()
    const eski = v.kartlar.find((k) => k.id === kart.id)
    const an = simdi()
    const secim = etiketSecimi(kart)
    // "Göster"in 7 günü kaydedildiği an başlar.
    const yeniEtiketi = secim && (secim === 'goster' ? { secim, an: kart.yeniEtiketi?.an ?? an } : { secim })
    const yeni = { ...kartHazirla(kart), yeniEtiketi, olusturma: eski ? eski.olusturma : an, guncelleme: an }
    const digerleri = new Map(esleriDuzenle(v.kartlar, yeni).map((k) => [k.id, k]))
    if (yavrular) {
      const guncel = v.kartlar.map((k) => (k.id === yeni.id ? yeni : (digerleri.get(k.id) ?? k)))
      for (const y of yavrulariDuzenle(guncel, yeni, yavrular)) digerleri.set(y.id, y)
    }
    const kartlar = [...v.kartlar.filter((k) => k.id !== yeni.id).map((k) => digerleri.get(k.id) ?? k), yeni]
    const hatalar = new Set([yeni, ...(yavrular ? digerleri.values() : [])].flatMap((k) => kartHatalari(kartlar, k)))
    if (hatalar.size) throw new Error([...hatalar].join(' '))
    const d: Degisiklik[] = [
      { tablo: 'kartlar', koy: yeni },
      ...[...digerleri.values()].map((koy): Degisiklik => ({ tablo: 'kartlar', koy })),
      ...yayinlar(yayin),
    ]
    // Ölüm bilgisi düzeltilirse günlükteki otomatik kayıt da düzelir; elle değiştirilen metne dokunulmaz.
    const olum = olumKaydi(kart.id)
    if (eski?.vefat && yeni.vefat && olum)
      d.push({
        tablo: 'gunluk',
        koy: {
          ...olum,
          tarih: yeni.vefat.tarih ?? olum.tarih,
          metin: otomatikMi(olum.metin, eski, v) ? olumMetni(yeni, v.turler) : olum.metin,
        },
      })
    await yaz(d)
    if (eski) await fotolariTemizle(kayittakiFotolar(eski))
  }

  return {
    kaydet,
    kartKaydet,
    fotolariTemizle,

    /** Kart silinmez, Anısına'ya geçer; eş ve aile bağlantıları kalır, günlüğe ölüm kaydı düşer. */
    async vefatEt(id: string, vefat: Vefat, yeniSaglik?: SaglikKaydi) {
      const v = oku()
      const kart = v.kartlar.find((k) => k.id === id)
      if (!kart || kart.vefat) return
      const yeni: Kart = { ...kartHazirla({ ...kart, hastaliklar: [...saglikKayitlari(kart), ...(yeniSaglik ? [yeniSaglik] : [])], vefat }), guncelleme: simdi() }
      const hatalar = kartHatalari(v.kartlar, yeni)
      if (hatalar.length) throw new Error(hatalar.join(' '))
      await yaz([
        { tablo: 'kartlar', koy: yeni },
        {
          tablo: 'gunluk',
          koy: { ...yeniKayit(), tur: 'olum', tarih: vefat.tarih ?? bugun(), metin: olumMetni(yeni, v.turler), kartIds: [id], olumKartId: id },
        },
      ])
    },

    /** Yanlışlıkla basıldıysa: kart yaşayanlara döner, otomatik ölüm kaydı çöp kutusuna gider. */
    async vefatiGeriAl(id: string) {
      const kart = oku().kartlar.find((k) => k.id === id)
      if (!kart?.vefat) return
      const olum = olumKaydi(id)
      await yaz([
        { tablo: 'kartlar', koy: { ...kart, vefat: undefined, guncelleme: simdi() } },
        ...(olum ? [{ tablo: 'gunluk', koy: { ...olum, silindi: simdi() } } as Degisiklik] : []),
      ])
    },

    /** Yalnızca adı yazılı akrabaya görselsiz kart açar ve bağlantıyı o karta çevirir. */
    async akrabayaKartAc(kartId: string, alan: 'esAdlari' | 'anneAd' | 'babaAd' | 'yavruAdlari', disId: string) {
      const v = oku()
      const kart = v.kartlar.find((k) => k.id === kartId)
      const dis = kart && (alan === 'esAdlari' ? esAdListesi(kart) : [kart[alan] ?? []].flat()).find((y) => y.id === disId)
      if (!kart || !dis) return
      const yeni: Kart = { ...yeniKayit(), turId: kart.turId, ad: dis.ad, not: dis.not, vefat: dis.vefat ? {} : undefined }
      const k: Kart = { ...kart, guncelleme: simdi() }
      if (alan === 'yavruAdlari') {
        const ebeveyn = ebeveynAlani(kart)
        if (!ebeveyn) throw new Error(`Yavruya kart açmak için önce ${kartAdi(kart, v.turler)} kartında cinsiyeti seç.`)
        yeni[ebeveyn] = { deger: kart.id, tahmini: dis.tahmini }
        const kalan = kart.yavruAdlari!.filter((y) => y.id !== disId)
        k.yavruAdlari = kalan.length ? kalan : undefined
      } else if (alan === 'esAdlari') {
        const kalan = esAdListesi(kart).filter((y) => y.id !== disId)
        Object.assign(k, { esIds: [...esIdleri(kart), yeni.id], esAdlari: kalan.length ? kalan : undefined, esId: undefined, esAd: undefined })
        yeni.esIds = [k.id]
      } else {
        k[alan] = undefined
        k[alan === 'anneAd' ? 'anneId' : 'babaId'] = { deger: yeni.id, tahmini: dis.tahmini }
        yeni.cinsiyet = { deger: alan === 'anneAd' ? 'disi' : 'erkek' }
      }
      await yaz([{ tablo: 'kartlar', koy: yeni }, { tablo: 'kartlar', koy: k }])
    },

    async sil(tablo: TabloAdi, id: string, yayin: Yayin = {}) {
      const k = (oku()[tablo] as Kayit[]).find((x) => x.id === id)
      if (k) await yaz([{ tablo, koy: { ...k, silindi: simdi() } } as Degisiklik, ...yayinlar(yayin)])
    },

    async geriAl(tablo: TabloAdi, id: string) {
      const k = (oku()[tablo] as Kayit[]).find((x) => x.id === id)
      if (k) await yaz([{ tablo, koy: { ...k, silindi: undefined } } as Degisiklik])
    },

    async kaliciSil(tablo: TabloAdi, id: string) {
      const v = oku()
      const k = (v[tablo] as Kayit[]).find((x) => x.id === id)
      if (!k?.silindi) return
      await yaz(kaliciSilme(v, tablo, id))
      await fotolariTemizle(kayittakiFotolar(k))
    },

    /** 30 günü dolan silinmiş kayıtları temizler. */
    async copuBosalt() {
      for (const [tablo, liste] of Object.entries(oku()) as [TabloAdi, Kayit[]][])
        for (const k of liste) if (k.silindi && copKalanGun(k.silindi) <= 0) await this.kaliciSil(tablo, k.id)
    },
  }
}

export type Islemler = ReturnType<typeof islemlerOlustur>
