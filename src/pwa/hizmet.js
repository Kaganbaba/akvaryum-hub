// Yalnızca sitenin kendi dosyalarını saklar; kayıtlar ve fotoğraflar buraya hiç girmez.
// Yüzde işaretli yerler derlerken dolar (vite.config.ts). Yeni sürüm, kişi "Yenile"ye basana kadar bekler.
const ON = 'akvaryum-site-'
const DEPO = ON + '%SURUM%'
const DOSYALAR = ['%DOSYALAR%']
const ANA_BETIK = '%ANA_BETIK%'
const KOK = new URL('./', self.location).pathname

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    // GitHub dosyaları 10 dakika önbellekte tutar; eskisi saklanmasın diye doğrudan sunucudan istenir.
    const sayfa = await fetch(KOK, { cache: 'reload' })
    if (!sayfa.ok || !(await sayfa.clone().text()).includes(ANA_BETIK)) throw new Error('Yeni sürüm henüz her yerde hazır değil.')
    const depo = await caches.open(DEPO)
    await depo.addAll(DOSYALAR.map((d) => new Request(d, { cache: 'reload' })))
    await depo.put(KOK, sayfa)
  })())
})

// Aynı adreste başka siteler de olabilir: yalnızca bu sitenin eski dosyaları silinir.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((a) => a.startsWith(ON) && a !== DEPO).map((a) => caches.delete(a)))))
})

self.addEventListener('message', (e) => {
  if (e.data === 'gec') self.skipWaiting()
})

self.addEventListener('fetch', (e) => {
  const { method, url } = e.request
  const adres = new URL(url)
  if (method !== 'GET' || adres.origin !== self.location.origin || !adres.pathname.startsWith(KOK)) return
  const anahtar = [KOK, `${KOK}index.html`].includes(adres.pathname) ? KOK : adres.pathname
  e.respondWith(caches.open(DEPO).then((d) => d.match(anahtar)).then((y) => y ?? fetch(e.request)))
})
