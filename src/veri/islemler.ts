import { bagliParca, grupAlimlari, grupHatalari, grupHazirla, grupSayisi, parcaCikar, parcaEkle } from '../alan/grup'
import { gunlukTasi } from '../alan/gunluk'
import {
  copKalanGun, ebeveynAlani, etiketSecimi, esAdListesi, esIdleri, esleriDuzenle, etkinVeri, grupOlumMetni, kaliciSilme, kartAdi, kartHatalari, kartHazirla, kayittakiFotolar, kullanilanFotolar, olumMetni, saglikKayitlari, yavrulariDuzenle,
} from '../alan/kurallar'
import { simdiIso as simdi } from '../alan/saat'
import { bagliGruplar, sayimHatasi, sayimHazirla, type SayimKararlari } from '../alan/sayim'
import { bugun, tarihAnahtari } from '../alan/tarih'
import {
  yeniId, yeniKayit, type Degisiklik, type Duyuru, type Grup, type GunlukKaydi, type Kart, type Kayip, type Kayit, type SaglikKaydi, type TabloAdi, type Tablolar, type Vefat, type Veri, type Yer,
} from '../alan/tipler'
import { yerKullaniliyor, yerleriYaz, type Parca } from '../alan/yer'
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

  /** Formda eklenen yerlerden yalnızca kullanılanlar kayıtla birlikte yazılır. */
  const yeniYerYaz = (yerler: Yer[], kullanilan: (string | undefined)[]): Degisiklik[] =>
    yerler.filter((y) => kullanilan.includes(y.id) && !oku().yerler.some((x) => x.id === y.id)).map((koy) => ({ tablo: 'yerler', koy }))

  const olumKaydi = (id: string) => oku().gunluk.find((g) => g.olumKartId === id && !g.silindi)

  /** Otomatik yazılan ölüm metni; önceki sürüm sebep yokken yalnızca ilk cümleyi yazıyordu. */
  const otomatikMi = (metin: string | undefined, kart: Kart, v: Veri) => metin === olumMetni(kart, v.turler) || metin === `${kartAdi(kart, v.turler)} vefat etti.`

  const olumGunlugu = (k: Kart, v: Veri): GunlukKaydi =>
    ({ ...yeniKayit(), tur: 'olum', tarih: k.vefat!.tarih ?? bugun(), metin: olumMetni(k, v.turler), kartIds: [k.id], olumKartId: k.id })

  /** `yavrular` verilirse kartı olan yavruların bağlantıları da ona göre düzenlenir. */
  async function kartKaydet(kart: Kart, yayin: Yayin = {}, yavrular?: string[], yeniYerler: Yer[] = []) {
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
      ...yeniYerYaz(yeniYerler, [yeni.yerId]),
      // Ölmüş olarak eklenen balık katılım diye duyurulmaz, günlüğe yalnızca ölümü düşer.
      ...(!eski && yeni.vefat ? [{ tablo: 'gunluk', koy: olumGunlugu(yeni, v) } as Degisiklik] : yayinlar(yayin)),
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

  const grupOlumKaydi = (grupId: string, kayipId: string) => oku().gunluk.find((g) => g.olumKartId === grupId && g.kayipId === kayipId && !g.silindi)

  const grupDenetle = (g: Grup) => {
    const hatalar = grupHatalari(g, oku().yerler)
    if (hatalar.length) throw new Error(hatalar.join(' '))
    return grupHazirla(g)
  }

  async function grupKaydet(grup: Grup, yayin: Yayin = {}, yeniYerler: Yer[] = []) {
    const v = oku()
    const eski = v.gruplar.find((g) => g.id === grup.id)
    const an = simdi()
    // Kayıplar formda değişmez; form açıkken eklenen kayıp silinmesin diye kayıttaki alınır.
    const yeni = { ...grupDenetle({ ...grup, kayiplar: eski ? eski.kayiplar : grup.kayiplar }), olusturma: eski ? eski.olusturma : an, guncelleme: an }
    // Grubun adı değişince günlükteki otomatik kayıtlar da değişir; elle yazılana dokunulmaz.
    const gunlukler = (eski?.kayiplar ?? []).flatMap((k): Degisiklik[] => {
      const g = grupOlumKaydi(yeni.id, k.id)
      const metin = grupOlumMetni(yeni, k, v.turler)
      return g && g.metin !== metin && g.metin === grupOlumMetni(eski!, k, v.turler) ? [{ tablo: 'gunluk', koy: { ...g, metin } }] : []
    })
    await yaz([{ tablo: 'gruplar', koy: yeni }, ...yeniYerYaz(yeniYerler, (yeni.alimlar ?? []).map((a) => a.yerId)), ...gunlukler, ...yayinlar(yayin)])
    if (eski) await fotolariTemizle(kayittakiFotolar(eski))
  }

  /** Grubun kayıplarının günlükteki ölüm kayıtları. */
  const olumlar = (grupId: string, kayiplar: Kayip[] | undefined, f: (g: GunlukKaydi) => GunlukKaydi, copte = false): Degisiklik[] =>
    (kayiplar ?? []).flatMap((k): Degisiklik[] => {
      const g = oku().gunluk.find((x) => x.olumKartId === grupId && x.kayipId === k.id && !!x.silindi === copte)
      return g ? [{ tablo: 'gunluk', koy: f(g) }] : []
    })

  /**
   * Sayımı ve sorulan kararları tek seferde yazar. Karar verilmeyen hiçbir grubun sayısı değişmez.
   * Değişiklikler sayıma bağlanır ki sayım düzenlenince ya da silinince geri alınabilsin.
   */
  async function sayimKaydet(taslak: GunlukKaydi, kararlar: SayimKararlari = {}) {
    const v = etkinVeri(oku())
    const eski = oku().gunluk.find((g) => g.id === taslak.id)
    const an = simdi()
    const yeni = { ...sayimHazirla(taslak, v), olusturma: eski ? eski.olusturma : an, guncelleme: an }
    const hata = sayimHatasi(yeni)
    if (hata) throw new Error(hata)
    const gruplar = new Map<string, Grup>()
    const grubu = (id: string) => gruplar.get(id) ?? v.gruplar.find((g) => g.id === id)!
    const d: Degisiklik[] = []
    for (const [turId, karar] of Object.entries(kararlar)) {
      for (const g of bagliGruplar(v.gruplar, yeni.id).filter((x) => x.turId === turId)) {
        const p = bagliParca(g, yeni.id)!
        if (karar.bagli === 'geri') {
          gruplar.set(g.id, parcaCikar(g, yeni.id))
          d.push(...olumlar(g.id, p.kayiplar, (x) => ({ ...x, silindi: an })))
        } else if (eski && tarihAnahtari(eski.tarih) !== tarihAnahtari(yeni.tarih)) {
          // Kalanların tarihi sayımın yeni tarihine geçer.
          const tasi = <T extends { sayimId?: string }>(l: T[] | undefined) => l?.map((x) => (x.sayimId === yeni.id ? { ...x, tarih: yeni.tarih } : x))
          gruplar.set(g.id, { ...g, alimlar: tasi(g.alimlar), kayiplar: tasi(g.kayiplar), duzeltmeler: tasi(g.duzeltmeler) })
          d.push(...olumlar(g.id, p.kayiplar, (x) => ({ ...x, tarih: yeni.tarih })))
        }
      }
      if (!karar.islem || karar.islem === 'dokunma') continue
      for (const [id, adet] of Object.entries(karar.dagilim ?? {})) {
        if (!adet) continue
        const g = grubu(id)
        const parca = { id: yeniId(), adet, tarih: yeni.tarih, sayimId: yeni.id }
        if (karar.islem === 'kayip') {
          const y = parcaEkle(g, { kayiplar: [parca] })
          gruplar.set(id, y)
          d.push({ tablo: 'gunluk', koy: { ...yeniKayit(), tur: 'olum', tarih: yeni.tarih, metin: grupOlumMetni(y, parca, v.turler), kartIds: [id], olumKartId: id, kayipId: parca.id } })
        } else if (karar.islem === 'yavru') gruplar.set(id, parcaEkle(g, { alimlar: [{ ...parca, yavru: true }] }))
        else if (grupSayisi(g) === undefined) {
          // Kartta hiç adet yoksa sayılan, ilk alımın adedi olur.
          const [ilk = { id: yeniId() }, ...diger] = grupAlimlari(g)
          gruplar.set(id, { ...g, alimlar: [{ ...ilk, adet }, ...diger] })
        } else gruplar.set(id, parcaEkle(g, { duzeltmeler: [{ ...parca, adet: karar.azaldi ? -adet : adet }] }))
      }
    }
    await yaz([
      { tablo: 'gunluk', koy: yeni },
      ...[...gruplar.values()].map((g): Degisiklik => ({ tablo: 'gruplar', koy: { ...grupDenetle(g), guncelleme: an } })),
      ...d,
    ])
    if (eski) await fotolariTemizle(kayittakiFotolar(eski))
  }

  return {
    kaydet,
    sayimKaydet,

    /** `geri`: sayımla işlenen kayıp, yavru ve düzeltmeler de geri alınır. Sayım çöpten dönerse onlar da döner. */
    async sayimSil(id: string, geri: boolean) {
      const v = oku()
      const g = v.gunluk.find((x) => x.id === id)
      if (!g) return
      const an = simdi()
      const bagli = geri ? bagliGruplar(v.gruplar, id) : []
      const parcalar = bagli.map((x) => bagliParca(x, id)!)
      await yaz([
        { tablo: 'gunluk', koy: { ...g, silindi: an, geriAlinan: parcalar.length ? parcalar : undefined } },
        ...bagli.map((x): Degisiklik => ({ tablo: 'gruplar', koy: { ...grupDenetle(parcaCikar(x, id)), guncelleme: an } })),
        ...parcalar.flatMap((p) => olumlar(p.grupId, p.kayiplar, (x) => ({ ...x, silindi: an }))),
      ])
    },
    kartKaydet,
    grupKaydet,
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
        { tablo: 'gunluk', koy: olumGunlugu(yeni, v) },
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

    /** Gruptan ölenler: sayı azalır, günlüğe kayıt düşer. Kart yerinde kalır. Kaybın kimliğini döndürür. */
    async grupVefat(id: string, kayip: Omit<Kayip, 'id'>) {
      const v = oku()
      const grup = v.gruplar.find((g) => g.id === id)
      if (!grup) throw new Error('Bu grup bulunamadı.')
      if (grupSayisi(grup) === undefined) throw new Error('Önce grubun adedini yazmalısın.')
      const k: Kayip = { ...kayip, id: yeniId() }
      const yeni = { ...grupDenetle({ ...grup, kayiplar: [...(grup.kayiplar ?? []), k] }), guncelleme: simdi() }
      await yaz([
        { tablo: 'gruplar', koy: yeni },
        { tablo: 'gunluk', koy: { ...yeniKayit(), tur: 'olum', tarih: k.tarih ?? bugun(), metin: grupOlumMetni(yeni, k, v.turler), kartIds: [id], olumKartId: id, kayipId: k.id } },
      ])
      return k.id
    },

    /** Kayıp geri alınır: sayı artar, günlükteki kaydı çöp kutusuna gider. */
    async kayipGeriAl(id: string, kayipId: string) {
      const grup = oku().gruplar.find((g) => g.id === id)
      if (!grup?.kayiplar?.some((k) => k.id === kayipId)) return
      const olum = grupOlumKaydi(id, kayipId)
      await yaz([
        { tablo: 'gruplar', koy: { ...grupHazirla({ ...grup, kayiplar: grup.kayiplar.filter((k) => k.id !== kayipId) }), guncelleme: simdi() } },
        ...(olum ? [{ tablo: 'gunluk', koy: { ...olum, silindi: simdi() } } as Degisiklik] : []),
      ])
    },

    /** Günü belirsiz günlük kaydının ay içindeki yerini değiştirir. */
    async gunlukTasi(id: string, hedefId: string, yon: 'ust' | 'alt') {
      const g = gunlukTasi(oku().gunluk.filter((x) => !x.silindi), id, hedefId, yon)
      if (g) await yaz([{ tablo: 'gunluk', koy: { ...g, guncelleme: simdi() } }])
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

    async yerKaydet(y: Yer) {
      const ad = y.ad.trim()
      if (!ad) throw new Error('Yerin adını yazmalısın.')
      await kaydet('yerler', { ...y, ad, not: y.not?.trim() || undefined })
    },

    /** Eski yazıları yerlere bağlar; listedeki her satır ayrı bir yer olur. */
    async yerBagla(liste: { ad: string; parcalar: Parca[] }[]) {
      const an = simdi()
      const yerler = liste.map((l) => ({ yer: { ...yeniKayit(), ad: l.ad } as Yer, parcalar: l.parcalar }))
      await yaz([
        ...yerler.map(({ yer }): Degisiklik => ({ tablo: 'yerler', koy: yer })),
        ...yerleriYaz(oku(), an, (kayitId, alimId, yerId) => (yerId ? undefined : yerler.find((y) => y.parcalar.some((p) => p.kayitId === kayitId && p.alimId === alimId))?.yer.id)),
      ])
    },

    /** Kaynağa bağlı her şey (çöptekiler de) hedefe geçer, kaynak çöp kutusuna gider. */
    async yerBirlestir(kaynakId: string, hedefId: string) {
      const v = oku()
      const bul = (id: string) => v.yerler.find((y) => y.id === id && !y.silindi)
      const [kaynak, hedef] = [bul(kaynakId), bul(hedefId)]
      if (!kaynak || !hedef || kaynak === hedef) throw new Error('Birleştirilecek yer bulunamadı.')
      const an = simdi()
      await yaz([
        ...yerleriYaz(v, an, (_, __, yerId) => (yerId === kaynakId ? hedefId : undefined)),
        ...(kaynak.not ? [{ tablo: 'yerler', koy: { ...hedef, not: [hedef.not, kaynak.not].filter(Boolean).join('\n'), guncelleme: an } } as Degisiklik] : []),
        { tablo: 'yerler', koy: { ...kaynak, silindi: an } },
      ])
    },

    /** Kartı ya da grubun o yerden alımlarını başka yere taşır; hedef yoksa aynı adla yeni yer açılır. */
    async yerTasi(kayitId: string, yerId: string, hedefId?: string) {
      const v = oku()
      const yeni: Yer | undefined = hedefId ? undefined : { ...yeniKayit(), ad: v.yerler.find((y) => y.id === yerId)!.ad }
      await yaz([
        ...(yeni ? [{ tablo: 'yerler', koy: yeni } as Degisiklik] : []),
        ...yerleriYaz(v, simdi(), (id, _, y) => (id === kayitId && y === yerId ? (hedefId ?? yeni!.id) : undefined)),
      ])
    },

    async sil(tablo: TabloAdi, id: string, yayin: Yayin = {}) {
      if (tablo === 'yerler' && yerKullaniliyor(oku(), id)) throw new Error('Bu yere bağlı balık var (çöp kutusu dahil). Önce başka yere taşı ya da yeri birleştir.')
      const k = (oku()[tablo] as Kayit[]).find((x) => x.id === id)
      if (k) await yaz([{ tablo, koy: { ...k, silindi: simdi() } } as Degisiklik, ...yayinlar(yayin)])
    },

    async geriAl(tablo: TabloAdi, id: string) {
      const v = oku()
      const k = (v[tablo] as Kayit[]).find((x) => x.id === id) as (Kayit & Pick<GunlukKaydi, 'geriAlinan'>) | undefined
      if (!k) return
      const ek = (k.geriAlinan ?? []).flatMap((p): Degisiklik[] => {
        const g = v.gruplar.find((x) => x.id === p.grupId && !x.silindi)
        const yeni = g && parcaEkle(g, p)
        // Grup bu arada değiştiyse ve artık uymuyorsa yalnızca sayım geri gelir.
        if (!yeni || grupHatalari(yeni).length) return []
        return [{ tablo: 'gruplar', koy: { ...yeni, guncelleme: simdi() } }, ...olumlar(p.grupId, p.kayiplar, (x) => ({ ...x, silindi: undefined }), true)]
      })
      await yaz([{ tablo, koy: { ...k, silindi: undefined, ...(k.geriAlinan && { geriAlinan: undefined }) } } as Degisiklik, ...ek])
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
