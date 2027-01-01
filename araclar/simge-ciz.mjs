// Uygulama simgelerini logodaki balıktan çizer: node araclar/simge-ciz.mjs
import { chromium } from 'playwright'

const BALIK = 'M25 11C20 12 17 15 14 17C10 14 6 13.500 2.500 17C6 20.500 10 20 14 17C17 19 20 22 25 23C23 19 23 15 25 11Z'
/** `oran`: balığın simgeye göre eni. Maskeli simgede kesilecek kenarlar için daha küçüktür. */
const ciz = (boy, oran, kose = 0) => {
  const olcek = (100 * oran) / 24.7
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${boy}" height="${boy}" viewBox="0 0 100 100">
    <defs>
      <radialGradient id="z" cx="50%" cy="46%" r="72%"><stop offset="0" stop-color="#16303f"/><stop offset=".55" stop-color="#0b141c"/><stop offset="1" stop-color="#07090c"/></radialGradient>
      <linearGradient id="b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dff3ff"/><stop offset="1" stop-color="#6fc3f2"/></linearGradient>
      <filter id="i" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="1.1"/></filter>
    </defs>
    <rect width="100" height="100" rx="${kose}" fill="url(#z)"/>
    <g transform="translate(50 50) scale(${olcek}) translate(-13.750 -17)" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="${BALIK}" stroke="#4fb4ee" opacity=".55" filter="url(#i)"/>
      <path d="${BALIK}" stroke="url(#b)"/>
    </g></svg>`
}
const t = await chromium.launch({ channel: 'chrome' })
const s = await t.newPage()
for (const [ad, boy, oran, kose] of [['uygulama-192', 192, 0.64, 22], ['uygulama-512', 512, 0.64, 22], ['uygulama-maske-512', 512, 0.54], ['apple-180', 180, 0.64]]) {
  await s.setViewportSize({ width: boy, height: boy })
  await s.setContent(`<body style="margin:0;background:transparent">${ciz(boy, oran, kose)}`)
  await s.locator('svg').screenshot({ path: `public/simge/${ad}.png`, omitBackground: true })
}
await t.close()
