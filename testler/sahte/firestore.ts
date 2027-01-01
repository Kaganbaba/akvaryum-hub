// firebase/firestore paketinin bellekte çalışan küçük taklidi. Okumaları sayar; canlı projeye bağlanmaz.
type Veri = Record<string, unknown>
interface Ref { yol: string; kimlikler?: string[] }

export const sunucu = {
  belgeler: new Map<string, Veri>(),
  okuma: 0,
  yazma: [] as string[],
  cevrimdisi: false,
  /** Testin koyduğu kural; false dönerse istek reddedilir. */
  izin: (_islem: 'oku' | 'yaz', _yol: string): boolean => true,
  sifirla() {
    this.belgeler.clear()
    dinleyenler.clear()
    this.okuma = 0
    this.yazma = []
    this.cevrimdisi = false
    this.izin = () => true
  },
  /** Başka bir cihazın ya da konsolun yaptığı değişiklik. */
  disaridan(yaz: Record<string, Veri | null>) {
    for (const [yol, v] of Object.entries(yaz)) v ? this.belgeler.set(yol, v) : this.belgeler.delete(yol)
    dinleyenler.forEach((d) => d())
  },
}
const dinleyenler = new Set<() => void>()
const hata = (code: string) => Object.assign(new Error(code), { code })
const denetle = (islem: 'oku' | 'yaz', yol: string) => {
  if (sunucu.cevrimdisi) throw hata('unavailable')
  if (!sunucu.izin(islem, yol)) throw hata('permission-denied')
}

export class Timestamp {
  constructor(public ms: number) {}
  toDate = () => new Date(this.ms)
}
export class Bytes {
  constructor(private b: Uint8Array) {}
  static fromUint8Array = (b: Uint8Array) => new Bytes(b)
  toUint8Array = () => this.b
}
const BIRLES = Symbol(), ARTIR = Symbol(), ZAMAN = Symbol(), SIL = Symbol()
export const deleteField = () => ({ [SIL]: true })
export const arrayUnion = (...l: unknown[]) => ({ [BIRLES]: l })
export const increment = (n: number) => ({ [ARTIR]: n })
export const serverTimestamp = () => ({ [ZAMAN]: true })
export const getFirestore = () => ({})
export const doc = (_: unknown, ...p: string[]): Ref & { id: string } => ({ yol: p.join('/'), id: p.at(-1)! })
export const collection = (_: unknown, yol: string): Ref => ({ yol })
export const documentId = () => '__name__'
export const where = (_a: string, _b: string, kimlikler: string[]) => kimlikler
export const query = (r: Ref, kimlikler: string[]): Ref => ({ ...r, kimlikler })

const belge = (yol: string, fromCache = false) => {
  const v = sunucu.belgeler.get(yol)
  return { id: yol.split('/').at(-1)!, exists: () => !!v, data: () => v && { ...v }, metadata: { fromCache, hasPendingWrites: false } }
}
const liste = (r: Ref) =>
  [...sunucu.belgeler.keys()].filter((y) => y.startsWith(r.yol + '/') && (!r.kimlikler || r.kimlikler.includes(y.split('/')[1]))).map((y) => belge(y))

export async function getDocFromServer(r: Ref) {
  denetle('oku', r.yol)
  sunucu.okuma++
  return belge(r.yol)
}
export async function getDocsFromServer(r: Ref) {
  denetle('oku', r.yol)
  const docs = liste(r)
  sunucu.okuma += Math.max(1, docs.length)
  return { docs }
}
export function onSnapshot(r: Ref, ...p: unknown[]) {
  const [haber, bozuldu] = (typeof p[0] === 'function' ? p : p.slice(1)) as [(s: unknown) => void, (h: unknown) => void]
  const tek = r.yol.includes('/')
  let son: string | undefined
  const bildir = () => {
    if (!dinleyenler.has(bildir)) return
    if (sunucu.cevrimdisi) return tek && son === undefined ? haber({ ...belge('yok/yok', true) }) : undefined
    try {
      denetle('oku', r.yol)
    } catch (h) {
      dinleyenler.delete(bildir)
      return bozuldu(h)
    }
    const yeni = JSON.stringify(tek ? (sunucu.belgeler.get(r.yol) ?? null) : liste(r).map((d) => d.data()))
    if (yeni === son) return
    son = yeni
    sunucu.okuma++
    haber(tek ? belge(r.yol) : { docs: liste(r) })
  }
  dinleyenler.add(bildir)
  queueMicrotask(bildir)
  return () => void dinleyenler.delete(bildir)
}

function isle(yol: string, yeni: Veri | null, birlestir: boolean) {
  sunucu.yazma.push(yol)
  if (!yeni) return void sunucu.belgeler.delete(yol)
  const eski = sunucu.belgeler.get(yol) ?? {}
  const coz = (a: string, d: unknown) => {
    const x = d as Record<symbol, unknown> | null
    if (d === undefined) throw hata('invalid-argument')
    if (x && typeof x === 'object' && ARTIR in x) return ((eski[a] as number) ?? 0) + (x[ARTIR] as number)
    if (x && typeof x === 'object' && BIRLES in x) return [...new Set([...((eski[a] as unknown[]) ?? []), ...(x[BIRLES] as unknown[])])]
    if (x && typeof x === 'object' && ZAMAN in x) return new Timestamp(Date.now())
    return d
  }
  const silinecek = (d: unknown) => !!d && typeof d === 'object' && SIL in d
  const son = { ...(birlestir ? eski : {}), ...yeni }
  sunucu.belgeler.set(yol, Object.fromEntries(Object.entries(son).filter(([, d]) => !silinecek(d)).map(([a, d]) => [a, a in yeni ? coz(a, d) : d])))
}
type Yazi = [string, Veri | null, boolean]
function gonder(l: Yazi[]) {
  for (const [yol] of l) denetle('yaz', yol)
  for (const y of l) isle(...y)
  dinleyenler.forEach((d) => d())
}
export const setDoc = async (r: Ref, v: Veri) => gonder([[r.yol, v, false]])
export const updateDoc = async (r: Ref, v: Veri) => gonder([[r.yol, v, true]])
export async function runTransaction(_: unknown, is: (i: unknown) => Promise<unknown>) {
  const l: Yazi[] = []
  await is({
    get: getDocFromServer,
    set: (r: Ref, v: Veri, a?: { merge?: boolean }) => l.push([r.yol, v, !!a?.merge]),
    update: (r: Ref, v: Veri) => l.push([r.yol, v, true]),
    delete: (r: Ref) => l.push([r.yol, null, false]),
  })
  gonder(l)
}
