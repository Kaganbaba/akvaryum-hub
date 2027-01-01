import {
  Bytes, collection, doc, documentId, getDocFromServer, getDocsFromServer, increment, onSnapshot, query, runTransaction, where,
  type DocumentData, type Transaction,
} from 'firebase/firestore'
import { degisiklikleriUygula } from '../../alan/kurallar'
import { TABLOLAR, baslangicTurleri, bosVeri, type Degisiklik, type FotoBilgisi, type Gorulen, type Kayit, type TabloAdi, type Veri } from '../../alan/tipler'
import { cevir, vt } from '../../firebase'
import type { Depo, FotoBoyu } from '../depo'
import { Onbellek, type TabloKopyasi } from '../onbellek'

const KOLEKSIYON: Record<FotoBoyu, string> = { buyuk: 'buyukler', kucuk: 'onizlemeler' }
const SUNUCUDA = TABLOLAR.filter((t) => t !== 'gorulenler')
const GORULENLER = 'akvaryum.gorulenler'
const TOPLU = 10

type Surumler = Partial<Record<TabloAdi, number>>

/** Boş alanlar (undefined) Firestore'a yazılmaz. */
const sade = <T>(x: T): DocumentData => JSON.parse(JSON.stringify(x))
const blob = (d: DocumentData | undefined) => d && new Blob([(d.veri as Bytes).toUint8Array() as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' })

/**
 * Okuma sayısını küçük tutmak için her tablonun bir sürüm sayacı vardır (durum/surum).
 * Site yalnızca bu tek belgeyi dinler, yalnızca sayacı değişen tabloyu yeniden indirir.
 */
export class FirebaseDepo implements Depo {
  private tablolar = new Map<TabloAdi, TabloKopyasi>()
  private sunucu?: Surumler
  private ilk?: Promise<void>
  private birak = () => {}
  private yazan = 0
  private sira: Promise<unknown> = Promise.resolve()
  private haberciler = new Set<() => void>()
  private fotolar = new Map<string, Promise<Blob | undefined>>()
  private bekleyen?: Map<string, { tamam: (b?: Blob) => void; red: (h: unknown) => void }>

  constructor(private onbellek = new Onbellek()) {}

  private surumBelgesi = () => doc(vt, 'durum', 'surum')

  /** Sürüm sayacını dinlemeye başlar; ilk değer gelince biter. */
  private dinle() {
    return (this.ilk ??= new Promise<void>((tamam, red) => {
      const bozuldu = (h: unknown) => {
        this.birak()
        this.ilk = undefined
        red(h)
      }
      this.birak = onSnapshot(
        this.surumBelgesi(),
        (s) => {
          // İnternet yokken gelen boş yanıt "hiç kayıt yok" demek değildir.
          if (s.metadata.fromCache && !s.exists()) return this.sunucu ? undefined : bozuldu({ code: 'unavailable' })
          this.sunucu = (s.data() as Surumler | undefined) ?? {}
          tamam()
          this.karsilastir()
        },
        bozuldu,
      )
    }))
  }

  private karsilastir() {
    if (this.yazan || !this.sunucu || !this.tablolar.size) return
    if (SUNUCUDA.some((t) => (this.sunucu![t] ?? 0) !== this.tablolar.get(t)?.surum)) this.haberciler.forEach((h) => h())
  }

  oku(): Promise<Veri> {
    const is = this.sira.then(() => cevir(this.esitle()))
    this.sira = is.catch(() => {})
    return is
  }

  private async esitle(): Promise<Veri> {
    await this.dinle()
    if (!Object.keys(this.sunucu!).length) await this.kur()
    const surumler = { ...this.sunucu! }
    const nesil = this.onbellek.nesil
    await Promise.all(
      SUNUCUDA.map(async (t) => {
        const surum = surumler[t] ?? 0
        if (this.tablolar.get(t)?.surum === surum) return
        let kopya: TabloKopyasi | undefined = surum ? await this.onbellek.tabloOku(t) : { surum: 0, liste: [] }
        if (kopya?.surum !== surum) {
          const liste = (await getDocsFromServer(collection(vt, t))).docs.map((d) => d.data() as Kayit)
          kopya = { surum, liste }
          await this.onbellek.tabloKoy(t, kopya, nesil)
          if (t === 'fotolar') await this.onbellek.ayikla(new Set(liste.map((f) => f.id)))
        }
        if (nesil === this.onbellek.nesil) this.tablolar.set(t, kopya)
      }),
    )
    return { ...bosVeri(), ...Object.fromEntries(SUNUCUDA.map((t) => [t, this.tablolar.get(t)?.liste ?? []])), gorulenler: gorulenOku() }
  }

  /** İlk açılış: hazır tür listesini admin yazar. Üye için site boş görünür. */
  private async kur() {
    try {
      await runTransaction(vt, async (i) => {
        if ((await i.get(this.surumBelgesi())).exists()) return
        for (const t of baslangicTurleri()) i.set(doc(vt, 'turler', t.id), sade(t))
        i.set(this.surumBelgesi(), { turler: 1 })
      })
    } catch (h) {
      if ((h as { code?: string }).code !== 'permission-denied') throw h
      return
    }
    this.sunucu = ((await getDocFromServer(this.surumBelgesi())).data() as Surumler | undefined) ?? {}
  }

  /** Yazma ve sürüm artışı tek işlemdir. İnternet yoksa beklemez, hata verir. */
  private async yaz(degisiklikler: Degisiklik[], ek: (i: Transaction) => void = () => {}) {
    const tablolar = [...new Set(degisiklikler.map((d) => d.tablo))]
    const nesil = this.onbellek.nesil
    this.yazan++
    try {
      await cevir(
        runTransaction(vt, async (i) => {
          ek(i)
          for (const d of degisiklikler) {
            if ('sil' in d) i.delete(doc(vt, d.tablo, d.sil))
            else i.set(doc(vt, d.tablo, d.koy.id), sade(d.koy))
          }
          i.set(this.surumBelgesi(), Object.fromEntries(tablolar.map((t) => [t, increment(1)])), { merge: true })
        }),
      )
      // Arada başka bir cihaz da yazdıysa sayaçlar tutmaz ve tablo yeniden indirilir.
      const bellek = Object.fromEntries(TABLOLAR.map((t) => [t, this.tablolar.get(t)?.liste ?? []])) as unknown as Veri
      const yeni = degisiklikleriUygula(bellek, degisiklikler)
      for (const t of tablolar) {
        const eski = this.tablolar.get(t)
        if (!eski || nesil !== this.onbellek.nesil) continue
        const kopya = { surum: eski.surum + 1, liste: yeni[t] as Kayit[] }
        this.tablolar.set(t, kopya)
        await this.onbellek.tabloKoy(t, kopya, nesil)
      }
    } finally {
      this.yazan--
      this.karsilastir()
    }
  }

  async uygula(degisiklikler: Degisiklik[]) {
    const gorulen = degisiklikler.filter((d) => d.tablo === 'gorulenler')
    if (gorulen.length) gorulenYaz(degisiklikleriUygula({ ...bosVeri(), gorulenler: gorulenOku() }, gorulen).gorulenler)
    const kalan = degisiklikler.filter((d) => d.tablo !== 'gorulenler')
    if (kalan.length) await this.yaz(kalan)
  }

  async hepsiniDegistir(veri: Veri) {
    const simdi = await this.oku()
    const d: Degisiklik[] = []
    for (const tablo of SUNUCUDA) {
      if (tablo === 'fotolar') continue
      const yeni = new Set(veri[tablo].map((k) => k.id))
      for (const k of simdi[tablo]) if (!yeni.has(k.id)) d.push({ tablo, sil: k.id } as Degisiklik)
      for (const koy of veri[tablo]) d.push({ tablo, koy } as Degisiklik)
    }
    if (d.length) await this.yaz(d)
    // Eski fotoğraflar en son silinir; yarıda kalırsa yalnızca fazladan yer kaplarlar.
    const kalan = new Set(veri.fotolar.map((f) => f.id))
    for (const f of simdi.fotolar) if (!kalan.has(f.id)) await this.fotoSil(f.id)
  }

  async fotoKoy(bilgi: FotoBilgisi, buyuk: Blob, kucuk: Blob) {
    const dosyalar = await Promise.all(
      ([['buyuk', buyuk], ['kucuk', kucuk]] as const).map(async ([boy, b]) => [boy, Bytes.fromUint8Array(new Uint8Array(await b.arrayBuffer()))] as const),
    )
    await this.yaz([{ tablo: 'fotolar', koy: { ...bilgi, boyut: buyuk.size + kucuk.size } }], (i) => {
      for (const [boy, veri] of dosyalar) i.set(doc(vt, KOLEKSIYON[boy], bilgi.id), { tip: 'image/jpeg', veri })
    })
    await this.onbellek.fotoKoy(bilgi.id, 'buyuk', buyuk)
    await this.onbellek.fotoKoy(bilgi.id, 'kucuk', kucuk)
  }

  async fotoSil(id: string) {
    await this.yaz([{ tablo: 'fotolar', sil: id }], (i) => {
      for (const k of Object.values(KOLEKSIYON)) i.delete(doc(vt, k, id))
    })
  }

  fotoOku(id: string, boy: FotoBoyu) {
    const anahtar = `${id}/${boy}`
    const suren = this.fotolar.get(anahtar)
    if (suren) return suren
    const is = this.fotoGetir(id, boy).finally(() => this.fotolar.delete(anahtar))
    this.fotolar.set(anahtar, is)
    return is
  }

  private async fotoGetir(id: string, boy: FotoBoyu) {
    const nesil = this.onbellek.nesil
    const kopya = await this.onbellek.fotoOku(id, boy)
    if (kopya) return kopya
    const b = boy === 'kucuk' ? await this.onizlemeIste(id) : blob((await cevir(getDocFromServer(doc(vt, KOLEKSIYON.buyuk, id)))).data())
    if (b) await this.onbellek.fotoKoy(id, boy, b, nesil)
    return b
  }

  /** Aynı anda ekrana gelen önizlemeler tek tek değil, onarlı istenir. */
  private onizlemeIste(id: string) {
    return new Promise<Blob | undefined>((tamam, red) => {
      if (!this.bekleyen) {
        this.bekleyen = new Map()
        setTimeout(() => {
          const hepsi = [...this.bekleyen!]
          this.bekleyen = undefined
          for (let n = 0; n < hepsi.length; n += TOPLU) void this.onizlemeleriGetir(hepsi.slice(n, n + TOPLU))
        }, 20)
      }
      this.bekleyen.set(id, { tamam, red })
    })
  }

  private async onizlemeleriGetir(grup: [string, { tamam: (b?: Blob) => void; red: (h: unknown) => void }][]) {
    try {
      const s = await cevir(getDocsFromServer(query(collection(vt, KOLEKSIYON.kucuk), where(documentId(), 'in', grup.map(([id]) => id)))))
      const gelen = new Map(s.docs.map((d) => [d.id, d.data()]))
      for (const [id, { tamam }] of grup) tamam(blob(gelen.get(id)))
    } catch (h) {
      for (const [, { red }] of grup) red(h)
    }
  }

  degisince(haber: () => void) {
    this.haberciler.add(haber)
    return () => void this.haberciler.delete(haber)
  }

  /** Oturum kapanınca: dinlemeyi bırakır, cihazdaki kopyayı siler. */
  async temizle() {
    this.birak()
    this.birak = () => {}
    this.ilk = this.sunucu = undefined
    this.tablolar.clear()
    await this.onbellek.temizle()
  }
}

function gorulenOku(): Gorulen[] {
  try {
    return JSON.parse(localStorage.getItem(GORULENLER) ?? '[]')
  } catch {
    return []
  }
}
function gorulenYaz(l: Gorulen[]) {
  try {
    localStorage.setItem(GORULENLER, JSON.stringify(l))
  } catch {
    // Saklanamazsa duyurular "Yeni" görünmeye devam eder.
  }
}
